// 1. Standard Firebase and Tooling Imports
import { onCall, HttpsError, onRequest } from "firebase-functions/v2/https";
import { onObjectFinalized } from "firebase-functions/v2/storage";
import admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { BigQuery } from "@google-cloud/bigquery";
import { VertexAI, Part } from "@google-cloud/vertexai";
import json5 from "json5";

// IMPORTANT: Load environment variables FIRST
import dotenv from "dotenv";
dotenv.config();

// Express Imports for the Chat Agent
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";

// --- NEW IMPORTS FOR TASK QUEUE ---
import { CloudTasksClient } from "@google-cloud/tasks";

// --- INITIALIZATION ---
admin.initializeApp();
const db = admin.firestore();
const bigquery = new BigQuery();
const tasksClient = new CloudTasksClient();

// =================================================================================
// --- CONFIGURATION ---
// =================================================================================

// Public values (safe to have defaults)
const PROJECT_ID = process.env.PROJECT_ID || "sunlit-setup-470516-q3";
const LOCATION = process.env.LOCATION || "asia-south1";
const VERTEXAI_LOCATION = process.env.VERTEXAI_LOCATION || "us-central1";
const VECTOR_SEARCH_LOCATION = process.env.VECTOR_SEARCH_LOCATION || "asia-south1";
const BIGQUERY_DATASET = process.env.BIGQUERY_DATASET || "deal_analysis";
const BIGQUERY_TABLE = process.env.BIGQUERY_TABLE || "analyses-b";
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "text-embedding-005";

// Step 1: Read from environment (these are string | undefined)
const _PROJECT_NUMBER = process.env.PROJECT_NUMBER;
const _VECTOR_SEARCH_INDEX_ID = process.env.VECTOR_SEARCH_INDEX_ID;
const _VECTOR_SEARCH_API_ENDPOINT = process.env.VECTOR_SEARCH_API_ENDPOINT;
const _VECTOR_SEARCH_INDEX_ENDPOINT_ID = process.env.VECTOR_SEARCH_INDEX_ENDPOINT_ID;
const _VECTOR_SEARCH_DEPLOYED_INDEX_ID = process.env.VECTOR_SEARCH_DEPLOYED_INDEX_ID;
const _PYTHON_OCR_ENDPOINT = process.env.PYTHON_OCR_ENDPOINT;
const _TASK_QUEUE_NAME = process.env.TASK_QUEUE_NAME;

// Step 2: Validate all required values exist
if (!_PROJECT_NUMBER || !_VECTOR_SEARCH_INDEX_ID || !_VECTOR_SEARCH_API_ENDPOINT || 
    !_VECTOR_SEARCH_INDEX_ENDPOINT_ID || !_VECTOR_SEARCH_DEPLOYED_INDEX_ID || 
    !_PYTHON_OCR_ENDPOINT || !_TASK_QUEUE_NAME) {
  throw new Error(
    "❌ Missing required environment variables! Check your .env file.\n" +
    "Required: PROJECT_NUMBER, VECTOR_SEARCH_INDEX_ID, VECTOR_SEARCH_API_ENDPOINT, " +
    "VECTOR_SEARCH_INDEX_ENDPOINT_ID, VECTOR_SEARCH_DEPLOYED_INDEX_ID, " +
    "PYTHON_OCR_ENDPOINT, TASK_QUEUE_NAME"
  );
}

// Step 3: Assign as definite strings (TypeScript now knows they're not undefined)
const PROJECT_NUMBER: string = _PROJECT_NUMBER;
const VECTOR_SEARCH_INDEX_ID: string = _VECTOR_SEARCH_INDEX_ID;
const VECTOR_SEARCH_API_ENDPOINT: string = _VECTOR_SEARCH_API_ENDPOINT;
const VECTOR_SEARCH_INDEX_ENDPOINT_ID: string = _VECTOR_SEARCH_INDEX_ENDPOINT_ID;
const VECTOR_SEARCH_DEPLOYED_INDEX_ID: string = _VECTOR_SEARCH_DEPLOYED_INDEX_ID;
const PYTHON_OCR_ENDPOINT: string = _PYTHON_OCR_ENDPOINT;
const TASK_QUEUE_NAME: string = _TASK_QUEUE_NAME;

// Configuration values (safe to have defaults)
const MAX_FIRESTORE_TEXT_SIZE = parseInt(process.env.MAX_FIRESTORE_TEXT_SIZE || "900000");
const RAG_THRESHOLD_DOCS = parseInt(process.env.RAG_THRESHOLD_DOCS || "100");
const RAG_THRESHOLD_TOTAL_SIZE = parseInt(process.env.RAG_THRESHOLD_TOTAL_SIZE || "20000000");
const MAX_CHUNK_SIZE = parseInt(process.env.MAX_CHUNK_SIZE || "3000");
const CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP || "200");
const MIN_CHUNK_SIZE = parseInt(process.env.MIN_CHUNK_SIZE || "500");
const FORCE_DIRECT_MODE = process.env.FORCE_DIRECT_MODE === "true";

// Task Queue Path (now uses validated string)
const TASK_QUEUE_PATH = tasksClient.queuePath(
  PROJECT_ID,
  LOCATION,
  TASK_QUEUE_NAME
);

// =================================================================================
// --- END OF CONFIGURATION ---
// =================================================================================

// --- EMULATOR SETTINGS ---
if (process.env.FUNCTIONS_EMULATOR === "true") {
  logger.info("Emulator detected! Connecting to local Firestore instance.");
  db.settings({ host: "localhost:8080", ssl: false });
}

// --- GLOBAL ADAPTIVE BACKOFF TRACKER ---
let globalBackoffDelay = 1000; // start at 1 second
const MAX_BACKOFF = 10000;     // cap at 10 seconds
const MIN_BACKOFF = 500;       // don't go below 0.5s
let consecutiveErrors = 0;
let consecutiveSuccesses = 0;

async function adaptiveBackoff(err?: Error) {
  if (err && (err.message.includes("429") || err.message.includes("503") || err.message.includes("RESOURCE_EXHAUSTED"))) {
    consecutiveErrors++;
    consecutiveSuccesses = 0;
    globalBackoffDelay = Math.min(MAX_BACKOFF, globalBackoffDelay * 1.8);
    logger.warn(`Global backoff increased to ${globalBackoffDelay}ms after ${consecutiveErrors} error(s).`);
  } else if (!err) {
    consecutiveSuccesses++;
    if (consecutiveSuccesses >= 3) {
      globalBackoffDelay = Math.max(MIN_BACKOFF, globalBackoffDelay / 2);
      consecutiveSuccesses = 0;
      logger.info(`Global backoff reduced to ${globalBackoffDelay}ms after stable success.`);
    }
  }
  await delay(globalBackoffDelay);
}

// --- UTILITY FUNCTIONS ---
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  _baseDelay = 1000,
  operation = "operation"
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const result = await fn();
      await adaptiveBackoff(); // success — maybe reduce delay
      return result;
    } catch (err) {
      lastError = err as Error;
      if (lastError.message.includes("429") || lastError.message.includes("503")) {
        if (attempt < maxRetries - 1) {
          logger.warn(`${operation} failed (attempt ${attempt + 1}/${maxRetries}).`);
          await adaptiveBackoff(lastError); // throttle globally
        }
      } else {
        throw lastError;
      }
    }
  }

  throw new HttpsError(
    "unavailable",
    `${operation} failed after ${maxRetries} attempts: ${lastError?.message}`
  );
}

function smartChunk(
  text: string, 
  maxChunkSize = MAX_CHUNK_SIZE, 
  overlap = CHUNK_OVERLAP
): string[] {
  // Split by sentences
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const chunks: string[] = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;

    // Check if adding this sentence would exceed max size
    if ((currentChunk + " " + trimmedSentence).length > maxChunkSize && currentChunk) {
      // Only push if chunk meets minimum size
      if (currentChunk.length >= MIN_CHUNK_SIZE) {
        chunks.push(currentChunk.trim());
        
        // Create overlap from last N characters (not words)
        const overlapText = currentChunk.slice(-overlap);
        currentChunk = overlapText + " " + trimmedSentence;
      } else {
        // Chunk too small, keep accumulating
        currentChunk += " " + trimmedSentence;
      }
    } else {
      currentChunk += (currentChunk ? " " : "") + trimmedSentence;
    }
  }
  
  // Add final chunk if it meets minimum size
  if (currentChunk.trim().length >= MIN_CHUNK_SIZE) {
    chunks.push(currentChunk.trim());
  } else if (chunks.length > 0 && currentChunk.trim()) {
    // Merge small final chunk with previous chunk
    chunks[chunks.length - 1] += " " + currentChunk.trim();
  }
  
  logger.info(`[CHUNKING] Created ${chunks.length} chunks from ${text.length} characters`);
  logger.info(`[CHUNKING] Avg chunk size: ${Math.round(chunks.reduce((sum, c) => sum + c.length, 0) / chunks.length)} chars`);
  
  return chunks;
}

// --- ALTERNATIVE: SMART SAMPLING FOR LARGE DOCUMENTS ---
async function createOptimizedChunks(
  dealId: string,
  processedDocsSnapshot: FirebaseFirestore.QuerySnapshot
): Promise<{ id: string; text: string; source: string; }[]> {
  
  const textChunks: { id: string; text: string; source: string; }[] = [];
  const MAX_CHUNKS_PER_DOC = 200;  // Limit chunks per document
  const MAX_TOTAL_CHUNKS = 500;    // Global limit

  for (const doc of processedDocsSnapshot.docs) {
    const fullText = await getFullProcessedText(dealId, doc);
    const data = doc.data();
    const fileName = data.fileName;
    
    logger.info(`[CHUNKING] Processing: ${fileName} (${fullText.length} chars)`);
    
    // Get initial chunks
    const initialChunks = smartChunk(fullText);
    
    logger.info(`[CHUNKING] Initial chunks: ${initialChunks.length}`);
    
    // If too many chunks, use intelligent sampling
    let finalChunks = initialChunks;
    
    if (initialChunks.length > MAX_CHUNKS_PER_DOC) {
      logger.warn(`[CHUNKING] Too many chunks (${initialChunks.length}), applying sampling...`);
      
      // Strategy: Keep beginning, end, and sample middle
      const beginChunks = initialChunks.slice(0, 50);  // First 50
      const endChunks = initialChunks.slice(-50);       // Last 50
      const middleCount = MAX_CHUNKS_PER_DOC - 100;     // Remaining
      
      // Sample middle chunks evenly
      const middleChunks = [];
      const step = Math.floor(initialChunks.length / middleCount);
      for (let i = 50; i < initialChunks.length - 50; i += step) {
        middleChunks.push(initialChunks[i]);
      }
      
      finalChunks = [...beginChunks, ...middleChunks, ...endChunks];
      logger.info(`[CHUNKING] Sampled down to ${finalChunks.length} chunks`);
    }
    
    // Add to collection
    finalChunks.forEach((chunk, idx) => {
      textChunks.push({ 
        id: `${dealId}-${doc.id}-${idx}`, 
        text: chunk, 
        source: fileName 
      });
    });
    
    logger.info(`[CHUNKING] ✓ Added ${finalChunks.length} chunks from ${fileName}`);
    
    // Stop if we've hit global limit
    if (textChunks.length >= MAX_TOTAL_CHUNKS) {
      logger.warn(`[CHUNKING] Hit global limit of ${MAX_TOTAL_CHUNKS} chunks, stopping`);
      break;
    }
  }
  
  logger.info(`[CHUNKING] ========== Total chunks: ${textChunks.length} ==========`);
  
  return textChunks;
}

// --- MODIFICATION: This function now handles batches of texts in a single API call ---
async function generateEmbedding(texts: string[]): Promise<number[][]> {
  return retryWithBackoff(async () => {
    const credential = admin.credential.applicationDefault();
    const accessToken = await credential.getAccessToken();
    
    const endpoint = `https://${VERTEXAI_LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${VERTEXAI_LOCATION}/publishers/google/models/${EMBEDDING_MODEL}:predict`;
    
    // Create an instance for each text content in the batch
    const instances = texts.map(text => ({ content: text }));

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken.access_token}`,
        "Content-Type": "application/json",
      },
      // The body now contains all instances for the batch
      body: JSON.stringify({ instances })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Embedding API error: ${response.status} - ${errorText}`);
    }
    
    const result = await response.json();
    if (result.predictions && Array.isArray(result.predictions)) {
      // Map over the predictions to extract the embedding values for each text
      return result.predictions.map((pred: any) => pred.embeddings?.values);
    }
    
    throw new Error("Invalid embedding response structure");
  }, 3, 1000, "Embedding generation");
}

// --- MODIFICATION: This function now calls the new batch-aware embedding function ---
async function batchGenerateEmbeddings(texts: string[], batchSize = 10): Promise<number[][]> { // batchSize can be adjusted, increased for savings
  const results: number[][] = [];  
  let delayBetweenBatches = 500; // start with 0.5s pause
  const slowdownFactor = 2;        // exponential backoff multiplier
  let successStreak = 0;         // helps ramp back up if stable

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(texts.length / batchSize);

    logger.info(`Generating embeddings for batch ${batchNumber}/${totalBatches} (delay ${delayBetweenBatches}ms)`);

    try {
      const embeddings = await generateEmbedding(batch);
      results.push(...embeddings);

      // Success → slightly speed up again (but not too much)
      successStreak++;
      if (successStreak >= 3 && delayBetweenBatches > 300) {
        delayBetweenBatches = Math.max(300, delayBetweenBatches / slowdownFactor);
        successStreak = 0;
        logger.info(`Steady success — reducing delay to ${delayBetweenBatches}ms`);
      }
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        // Slow down dynamically if throttled
        delayBetweenBatches = Math.min(5000, delayBetweenBatches * slowdownFactor);
        logger.warn(
          `Batch ${batchNumber} throttled — increasing delay to ${delayBetweenBatches}ms before continuing`
        );
        await delay(delayBetweenBatches);
        i -= batchSize; // retry this batch
        continue;
      } else {
        throw err; // non-quota error → bubble up
      }
    }

    if (i + batchSize < texts.length) await delay(delayBetweenBatches);
  }

  return results;
}

// =================================================================================
// --- HELPER: REMOVE OLD EMBEDDINGS (Improved Logging & Limit) ---
// =================================================================================
async function removeOldEmbeddings(dealId: string, indexServiceClient: any) {
  try {
    // Reduced limit for faster cleanup during prototyping
    const MAX_EXPECTED_OLD_CHUNKS_PER_DOC = 300; // Reduced from 500

    const oldProcessedDocsSnapshot = await db
      .collection("deals")
      .doc(dealId)
      .collection("processed_documents")
      .select() // Only need IDs
      .get();

    if (oldProcessedDocsSnapshot.empty) {
      logger.info(`[RAG CLEANUP] No previous processed documents found for deal ${dealId}, skipping cleanup.`);
      return;
    }

    const datapointIdsToRemove: string[] = [];
    oldProcessedDocsSnapshot.docs.forEach(doc => {
      for (let i = 0; i < MAX_EXPECTED_OLD_CHUNKS_PER_DOC; i++) {
        datapointIdsToRemove.push(`${dealId}-${doc.id}-${i}`);
      }
    });

    if (datapointIdsToRemove.length === 0) {
      logger.info(`[RAG CLEANUP] No potential old datapoint IDs generated for deal ${dealId}.`);
      return;
    }

    logger.info(`[RAG CLEANUP] Attempting to remove up to ${datapointIdsToRemove.length} potential old datapoints for deal ${dealId}...`);

    const indexResourceName = `projects/${PROJECT_NUMBER}/locations/${VECTOR_SEARCH_LOCATION}/indexes/${VECTOR_SEARCH_INDEX_ID}`;
    const BATCH_SIZE = 100; // Max IDs per removeDatapoints call is 100
    let successfulBatches = 0;
    let failedBatches = 0; // Track expected failures (IDs not found)

    for (let i = 0; i < datapointIdsToRemove.length; i += BATCH_SIZE) {
      const batch = datapointIdsToRemove.slice(i, i + BATCH_SIZE);
      try {
        await indexServiceClient.removeDatapoints({
          index: indexResourceName,
          datapointIds: batch
        });
        successfulBatches++;
        // Optional: Add slight delay between batches if needed, but removeDatapoints is usually fast enough
        // if (i + BATCH_SIZE < datapointIdsToRemove.length) await delay(100); 
      } catch (_removeError: any) {
        failedBatches++;
        // Log only occasionally to avoid spamming logs with expected "not found" errors
        if (failedBatches % 10 === 1) { // Log every 10th failure batch
          logger.debug(`[RAG CLEANUP] Batch removal warning (batch starting ${i}, ${failedBatches} total failed batches so far). This is often expected for non-existent IDs.`);
        }
      }
    }

    logger.info(`[RAG CLEANUP] ✓ Cleanup attempt complete for deal ${dealId}. Batches: ${successfulBatches} succeeded, ${failedBatches} failed (mostly expected).`);

  } catch (error) {
    // Log unexpected errors during the cleanup process but don't stop the main RAG flow.
    logger.error("[RAG CLEANUP] ❌ Unexpected error during cleanup (non-fatal):", error);
  }
}

// Add this robust JSON extraction and validation function
function safeJsonParse(rawText: string, maxRetries = 2): any {
  // Attempt 1: Direct parse
  try {
    return JSON.parse(rawText);
  } catch (_e) {
    logger.warn("[JSON] Direct parse failed, attempting cleanup...");
  }

  // Attempt 2: Extract JSON substring more carefully
  let jsonStr = rawText;
  const startIdx = rawText.indexOf("{");
  const lastIdx = rawText.lastIndexOf("}");
  
  if (startIdx === -1 || lastIdx === -1 || startIdx >= lastIdx) {
    throw new Error(`[JSON] No valid JSON boundaries found. Raw: ${rawText.substring(0, 200)}`);
  }
  
  jsonStr = rawText.substring(startIdx, lastIdx + 1);
  logger.info(`[JSON] Extracted substring (${jsonStr.length} chars)`);

  // Attempt 3: Try to fix common JSON issues
  try {
    // Fix unescaped quotes in values (naive approach)
    // This regex finds quotes inside quoted strings and escapes them
    jsonStr = jsonStr.replace(/": "([^"]*)"([^"]*)",/g, (match, p1, p2) => {
      const fixed = p1.replace(/"/g, "\\\"") + p2;
      return `": "${fixed}",`;
    });
    
    // Fix trailing commas in objects/arrays
    jsonStr = jsonStr.replace(/,(\s*[}\]])/g, "$1");
    
    return JSON.parse(jsonStr);
  } catch (_e) {
    logger.warn("[JSON] Cleanup attempt failed");
  }

  // Attempt 4: Try JSON5 parsing (more lenient)
  try {
    // Import JSON5 if available, otherwise fall back
    //const json5 = require('json5'); Use imported json5 module
    logger.info("[JSON] Attempting JSON5 parse...");
    return json5.parse(jsonStr);
  } catch (_e) {
    logger.warn("[JSON] JSON5 also failed");
  }

  throw new Error(
    `[JSON] Failed to parse after ${maxRetries} attempts. ` +
    `Position error at ~5057. Raw response: ${rawText.substring(5050, 5100)}`
  );
}

// --- RBAC HELPER ---
const ensureHasRole = async (uid: string, requiredRole: string) => {
  const user = await admin.auth().getUser(uid);
  const userRole = user.customClaims?.role as string | undefined;
  if (userRole !== "admin" && userRole !== requiredRole) {
    throw new HttpsError("permission-denied", `You must have the '${requiredRole}' or 'admin' role to perform this action.`);
  }
};

// --- ADMIN ONBOARDING FUNCTION ---
export const makeAdmin = onCall({ region: "asia-south1", cors: true, memory: "512MiB" }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
  }
  const targetUid = request.data.uid;
  if (!targetUid) {
    throw new HttpsError("invalid-argument", "The function must be called with a 'uid' argument.");
  }
  try {
    await admin.auth().setCustomUserClaims(targetUid, { role: "admin" });
    return { message: `Success! User ${targetUid} has been made an admin.` };
  } catch (error) {
    logger.error("Error setting custom claims:", error);
    throw new HttpsError("internal", "Failed to set custom claims on the user.");
  }
});

// --- RBAC & BENCHMARKING FUNCTIONS ---
export const setUserRole = onCall({ region: LOCATION, cors: true, memory: "512MiB" }, async (request) => {
  if (!request.auth) { throw new HttpsError("unauthenticated", "You must be logged in."); }
  await ensureHasRole(request.auth.uid, "admin");
  const { targetUid, newRole } = request.data;
  if (!targetUid || !newRole) {
    throw new HttpsError("invalid-argument", "A 'targetUid' and 'newRole' must be provided.");
  }
  try {
    await admin.auth().setCustomUserClaims(targetUid, { role: newRole });
    return { success: true, message: `User role has been updated to ${newRole}.` };
  } catch (error) {
    logger.error("Error setting user role:", error);
    throw new HttpsError("internal", "Failed to set user role.");
  }
});

export const addBenchmarkData = onCall({ region: LOCATION, cors: true, memory: "512MiB" }, async (request) => {
  if (!request.auth) { throw new HttpsError("unauthenticated", "You must be logged in."); }
  await ensureHasRole(request.auth.uid, "benchmarking_admin");
  const { industry, stage, arr } = request.data;
  if (!industry || !stage || arr === undefined) {
    throw new HttpsError("invalid-argument", "Industry, stage, and ARR are required.");
  }
  try {
    const benchmarkDoc = { ...request.data, addedBy: request.auth.uid, createdAt: FieldValue.serverTimestamp() };
    await db.collection("benchmarks").add(benchmarkDoc);
    return { success: true, message: "Benchmark data added successfully." };
  } catch (error) {
    logger.error("Error adding benchmark data:", error);
    throw new HttpsError("internal", "Failed to add benchmark data.");
  }
});

// --- STANDARD APPLICATION FUNCTIONS ---
export const createDeal = onCall({ region: LOCATION, cors: true, memory: "512MiB" }, async (request) => {
  if (!request.auth) { throw new HttpsError("unauthenticated", "You must be logged in."); }
  // Destructure the new optional fields from the request data
  const { dealName, contactName, contactEmail } = request.data;
  if (!dealName) { throw new HttpsError("invalid-argument", "A 'dealName' must be provided."); }
  try {
    const dealData = { 
      ownerId: request.auth.uid, 
      dealName, 
      status: "1_AwaitingUpload", 
      createdAt: FieldValue.serverTimestamp(),
      documentsCount: 0,
      processedCount: 0,
      // Add the new fields. They will be undefined if not provided, which is fine.
      contactName: contactName || null,
      contactEmail: contactEmail || null,
      tags: [], // Initialize tags as an empty array
    };
    const dealRef = await db.collection("deals").add(dealData);
    logger.info(`[CREATE] Deal created: ${dealRef.id}`);
    return { dealId: dealRef.id, message: "Deal created successfully." };
  } catch (error) {
    logger.error("Error creating deal:", error);
    throw new HttpsError("internal", "Firestore write failed while creating deal.");
  }
});

// =================================================================================
// --- STAGE 1: FILE UPLOAD (DECOUPLED) ---
// =================================================================================

export const processUploadedFile = onObjectFinalized({ region: LOCATION, memory: "512MiB" }, async (event) => {
  const file = event.data;
  const filePath = file.name;
  const fileName = filePath?.split("/").pop();
  
  logger.info("[UPLOAD] ========== File upload event ==========");
  logger.info(`[UPLOAD] File: ${fileName}, Path: ${filePath}`);
  
  if (!filePath || !fileName) { 
    logger.warn("[UPLOAD] Invalid file path or name, skipping");
    return; 
  }
  
  const pathParts = filePath.split("/");
  logger.info(`[UPLOAD] Path structure: ${JSON.stringify(pathParts)}`);
  
  if (pathParts.length !== 4 || pathParts[0] !== "uploads") { 
    logger.warn("[UPLOAD] Invalid path structure, expected: uploads/userId/dealId/fileName");
    return; 
  }
  
  const userId = pathParts[1];
  const dealId = pathParts[2];
  
  try {
    logger.info(`[UPLOAD] Recording document for deal ${dealId}...`);
    
    const fileSize = Number(file.size) || 0;
    const contentType = file.contentType || "application/octet-stream";
    
    await db.collection("deals").doc(dealId).collection("documents").add({ 
      fileName, 
      storagePath: filePath, 
      uploadedAt: FieldValue.serverTimestamp(),
      fileSize: fileSize,
      contentType: contentType,
      status: "uploaded",
      userId: userId
    });
    
    const dealRef = db.collection("deals").doc(dealId);
    await dealRef.update({
      documentsCount: FieldValue.increment(1),
      lastUploadAt: FieldValue.serverTimestamp()
    });
    
    logger.info("[UPLOAD] ✓ Document recorded successfully");
    logger.info(`[UPLOAD] File size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`);
    logger.info(`[UPLOAD] Content type: ${contentType}`);
    logger.info("[UPLOAD] ========== Upload processing complete ==========");
    
  } catch (error) {
    logger.error("[UPLOAD] ❌ Failed to record document:", {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      dealId,
      fileName
    });
  }
});

// =================================================================================
// --- STAGE 2: DOCUMENT PROCESSING (PYTHON-BASED OCR) ---
// =================================================================================

/**
 * This is the new helper function containing your core processing logic.
 * It is NOT a cloud function itself. It's called by the wrapper and the queue.
 */

async function runDocumentProcessingLogic(dealId: string) {
  logger.info("[PROCESS] ========== Starting document processing ==========");
  logger.info(`[PROCESS] Deal ID: ${dealId}`);

  try {
    await db.collection("deals").doc(dealId).update({ 
      status: "2_Processing",
      processingStartedAt: FieldValue.serverTimestamp()
    });

    const documentsSnapshot = await db
      .collection("deals")
      .doc(dealId)
      .collection("documents")
      .where("status", "==", "uploaded")
      .get();

    if (documentsSnapshot.empty) {
      throw new HttpsError("failed-precondition", "No documents to process.");
    }

    logger.info(`[PROCESS] Found ${documentsSnapshot.size} documents to process`);

    const processingPromises = documentsSnapshot.docs.map(async (doc) => {
      const docData = doc.data();
      const { storagePath, fileName } = docData;

      logger.info(`[PROCESS] Processing: ${fileName}`);

      try {
        const processedContent = await processDocumentWithPython(storagePath, fileName, dealId);
        
        // Calculate actual byte size (not just character count)
        const textLength = processedContent.text.length;
        const textSizeBytes = Buffer.byteLength(processedContent.text, "utf8");
        
        logger.info(`[PROCESS] Document "${fileName}": ${textLength} chars = ${textSizeBytes} bytes`);
        
        // Check if text exceeds Firestore limit (leave safety margin)
        const exceedsLimit = textSizeBytes > MAX_FIRESTORE_TEXT_SIZE;
        
        let extractedTextValue: string;
        let gcsTextPath: string | null = null;
        
        if (exceedsLimit) {
          logger.warn(`[PROCESS] ⚠️ TEXT TOO LARGE: ${textSizeBytes} bytes (limit: ${MAX_FIRESTORE_TEXT_SIZE})`);
          logger.info("[PROCESS] Storing full text in Cloud Storage...");
          
          // Store full text in GCS
          gcsTextPath = await storeLargeTextInGCS(
            dealId, 
            doc.id, 
            processedContent.text, 
            fileName
          );
          
          // Store truncated preview (500KB to be safe)
          const truncateLength = Math.min(500000, processedContent.text.length);
          extractedTextValue = processedContent.text.substring(0, truncateLength) + 
            `\n\n[...TEXT TRUNCATED - ${textLength} total characters - FULL TEXT IN GCS: ${gcsTextPath}]`;
          
          logger.info(`[PROCESS] ✓ Stored in GCS: ${gcsTextPath}`);
          logger.info(`[PROCESS] Truncated preview: ${extractedTextValue.length} chars`);
        } else {
          extractedTextValue = processedContent.text;
          logger.info("[PROCESS] ✓ Size OK, storing directly in Firestore");
        }

        // Prepare document
        const docToSave = {
          originalDocId: doc.id,
          fileName: fileName,
          storagePath: storagePath,
          extractedText: extractedTextValue,
          extractedImages: processedContent.images || [],
          metadata: processedContent.metadata || {},
          processedAt: FieldValue.serverTimestamp(),
          status: "processed",
          textLength: textLength,
          textSizeBytes: textSizeBytes,
          isLargeDocument: exceedsLimit,
          gcsTextPath: gcsTextPath
        };

        // Safety check: Verify total document size before writing to Firestore
        const docSizeEstimate = Buffer.byteLength(JSON.stringify(docToSave), "utf8");
        logger.info(`[PROCESS] Total Firestore document size: ${docSizeEstimate} bytes`);

        if (docSizeEstimate > 1000000) {
          logger.error("[PROCESS] ❌ CRITICAL: Document still too large after truncation!");
          
          // Emergency: Store in GCS and only keep minimal metadata
          if (!gcsTextPath) {
            gcsTextPath = await storeLargeTextInGCS(dealId, doc.id, processedContent.text, fileName);
          }
          
          // Ultra-minimal Firestore document (The truncated version is too large, truncate more aggressively)
          extractedTextValue = `[DOCUMENT TOO LARGE - ${textLength} chars stored in GCS: ${gcsTextPath}]`;
          docToSave.extractedText = extractedTextValue;
          docToSave.extractedImages = []; // Remove images to save space
          docToSave.metadata = { fileName, type: "large_document" };
          docToSave.isLargeDocument = true;
          docToSave.gcsTextPath = gcsTextPath;
          
          logger.warn("[PROCESS] Emergency truncation applied");
        }

        // Write to Firestore
        await db
          .collection("deals")
          .doc(dealId)
          .collection("processed_documents")
          .doc(doc.id)
          .set(docToSave);

        await doc.ref.update({ 
          status: "processed",
          processedAt: FieldValue.serverTimestamp()
        });

        await db.collection("deals").doc(dealId).update({
          processedCount: FieldValue.increment(1)
        });

        logger.info(`[PROCESS] ✓ SUCCESS: ${fileName} - ${exceedsLimit ? "GCS" : "Firestore"}`);

      } catch (error) {
        logger.error(`[PROCESS] ❌ FAILED: ${fileName}:`, {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined
        });
        
        try {
          await doc.ref.update({ 
            status: "processing_failed",
            error: error instanceof Error ? error.message : String(error),
            failedAt: FieldValue.serverTimestamp()
          });
        } catch (updateError) {
          logger.error("[PROCESS] Could not update status:", updateError);
        }
      }
    });

    await Promise.all(processingPromises);

    await db.collection("deals").doc(dealId).update({ 
      status: "3_ProcessingComplete",
      processingCompletedAt: FieldValue.serverTimestamp()
    });

    logger.info("[PROCESS] ========== Processing complete ==========");

  } catch (error) {
    logger.error("[PROCESS] ❌ Processing failed:", error);
    
    await db.collection("deals").doc(dealId).update({ 
      status: "Error_Processing_Failed",
      lastError: error instanceof Error ? error.message : String(error),
      errorTimestamp: FieldValue.serverTimestamp()
    });

    // Re-throw the error so the caller (and the queue) knows it failed
    if (error instanceof HttpsError) {
      throw error;
    } else {
      throw new HttpsError("internal", "Document processing failed", {
        details: error instanceof Error ? error.message : String(error)
      });
    }
  }
}

/**
 * Your OLD 'startDocumentProcessing' function is now a simple wrapper.
 * This is called by the frontend for a SINGLE deal.
 */

export const startDocumentProcessing = onCall({ 
  region: LOCATION, 
  cors: true, 
  memory: "1GiB",
  timeoutSeconds: 540 
}, async (request) => {
  if (!request.auth) { 
    throw new HttpsError("unauthenticated", "Authentication required."); 
  }
  
  const { dealId } = request.data;
  if (!dealId) { 
    throw new HttpsError("invalid-argument", "dealId is required."); 
  }

  // It just calls the main logic.
  // The 'runDocumentProcessingLogic' will throw an HttpsError on failure.
  await runDocumentProcessingLogic(dealId);

  return {
    success: true,
    message: "Document processing started",
  };
});

async function storeLargeTextInGCS(
  dealId: string,
  docId: string,
  text: string,
  fileName: string
): Promise<string> {
  const gcsPath = `processed_text/${dealId}/${docId}_${fileName}.txt`;
  const bucket = admin.storage().bucket();
  const file = bucket.file(gcsPath);
  
  await file.save(text, {
    contentType: "text/plain",
    metadata: {
      dealId: dealId,
      originalFileName: fileName,
      processedAt: new Date().toISOString()
    }
  });
  
  logger.info(`[STORAGE] Large text stored in GCS: ${gcsPath}`);
  return gcsPath;
}

async function getFullProcessedText(
  dealId: string,
  processedDocSnapshot: FirebaseFirestore.DocumentSnapshot
): Promise<string> {
  const data = processedDocSnapshot.data();
  
  if (!data) return "";
  
  // If document is stored in GCS, fetch from there
  if (data.isLargeDocument && data.gcsTextPath) {
    try {
      logger.info(`[GCS] Fetching large document from: ${data.gcsTextPath}`);
      const [fileBuffer] = await admin.storage().bucket().file(data.gcsTextPath).download();
      return fileBuffer.toString("utf-8");
    } catch (error) {
      logger.error("[GCS] Failed to fetch from GCS, using truncated text:", error);
      return data.extractedText || "";
    }
  }
  
  return data.extractedText || "";
}

async function processDocumentWithPython(
  storagePath: string,
  fileName: string,
  dealId: string
): Promise<{ text: string; images?: string[]; metadata?: Record<string, unknown> }> {
  
  logger.info(`[PYTHON-OCR] Processing ${fileName}...`);

  try {
    const options = {
      version: "v4" as const,
      action: "read" as const,
      expires: Date.now() + 15 * 60 * 1000,
    };
    const [signedUrl] = await admin.storage().bucket().file(storagePath).getSignedUrl(options);
    logger.info(`[PYTHON-OCR] Generated signed URL for ${fileName}`);

    if (fileName.endsWith(".pdf") || fileName.endsWith(".pptx")) {
      logger.info("[PYTHON-OCR] Calling Python OCR endpoint with signed URL...");
      
      const response = await retryWithBackoff(async () => {
        const res = await fetch(PYTHON_OCR_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ signedUrl: signedUrl, fileName, dealId })
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(`Python OCR failed: ${res.status} - ${errorText}`);
        }
        return res;
      }, 3, 2000, "Python OCR call");

      const result = await response.json();
      logger.info(`[PYTHON-OCR] ✓ Extracted ${result.text.length} characters`);
      
      return result;
    }

    const { parse } = await import("csv-parse/sync");
    const XLSX = await import("xlsx");
    
    const [fileBuffer] = await admin.storage().bucket().file(storagePath).download();
    
    let extractedText = "";
    const metadata: Record<string, unknown> = {
      fileSize: fileBuffer.length,
      fileName: fileName
    };

    if (fileName.endsWith(".csv")) {
      logger.info("[PYTHON-OCR] Processing CSV...");
      const parsed = parse(fileBuffer);
      extractedText = parsed.map((row: string[]) => row.join(", ")).join("\n");
      metadata.type = "csv";
      metadata.rows = parsed.length;
      
    } else if (fileName.endsWith(".xlsx") || fileName.endsWith(".xls")) {
      logger.info("[PYTHON-OCR] Processing Excel...");
      const workbook = XLSX.read(fileBuffer, { type: "buffer" });
      const sheets: string[] = [];
      
      for (const sheetName of workbook.SheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        const csv = XLSX.utils.sheet_to_csv(worksheet);
        sheets.push(`--- Sheet: ${sheetName} ---\n${csv}`);
      }
      
      extractedText = sheets.join("\n\n");
      metadata.type = "excel";
      metadata.sheets = workbook.SheetNames;
      
    } else {
      logger.info("[PYTHON-OCR] Processing as text file...");
      extractedText = fileBuffer.toString("utf-8");
      metadata.type = "text";
    }

    logger.info(`[PYTHON-OCR] ✓ Extracted ${extractedText.length} characters`);

    return {
      text: extractedText,
      metadata: metadata
    };

  } catch (error) {
    logger.error("[PYTHON-OCR] ❌ Failed to process document:", {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      fileName,
      storagePath
    });
    throw error;
  }
}

// =================================================================================
// --- STAGE 3: ANALYSIS (FULLY DECOUPLED) ---
// =================================================================================

export const startComprehensiveAnalysis = onCall({ 
  region: LOCATION, 
  timeoutSeconds: 540, 
  cors: true, 
  memory: "4GiB", 
  cpu: 2
}, async (request) => {
  if (!request.auth) { 
    throw new HttpsError("unauthenticated", "Authentication required."); 
  }
  
  const { dealId, forceRAG } = request.data;
  if (!dealId) { 
    throw new HttpsError("invalid-argument", "dealId is required."); 
  }

  logger.info("[ANALYSIS] ========== Starting analysis ==========");
  logger.info(`[ANALYSIS] Deal ID: ${dealId}, Force RAG: ${forceRAG}`);

  try {
    const dealDoc = await db.collection("deals").doc(dealId).get();
    if (!dealDoc.exists) {
      throw new HttpsError("not-found", "Deal not found");
    }

    const dealData = dealDoc.data();
    const dealStatus = dealData?.status;

    if (dealStatus !== "3_ProcessingComplete" && dealStatus !== "5_Analyzed") {
      logger.warn(`[ANALYSIS] Deal status is '${dealStatus}', not ready for analysis`);
      throw new HttpsError("failed-precondition", 
        `Documents must be processed first. Current status: ${dealStatus}`
      );
    }

    await db.collection("deals").doc(dealId).update({
      status: "4_Analyzing",
      analysisStartedAt: FieldValue.serverTimestamp()
    });

    const result = await runHybridAnalysisLogic(dealId, request.auth.uid, forceRAG);

    logger.info("[ANALYSIS] ========== Analysis complete ==========");
    return result;

  } catch (error) {
    logger.error("[ANALYSIS] ❌ Analysis failed:", error);
    
    await db.collection("deals").doc(dealId).update({ 
      status: "Error_Analysis_Failed",
      lastError: error instanceof Error ? error.message : String(error),
      errorTimestamp: FieldValue.serverTimestamp()
    });

    throw new HttpsError("internal", "Analysis failed", {
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

async function runHybridAnalysisLogic(dealId: string, uid: string, forceRAG = false) {
  logger.info("[HYBRID] Starting hybrid analysis...");

  const dealDoc = await db.collection("deals").doc(dealId).get();
  if (!dealDoc.exists) throw new Error("Deal not found");
  
  const dealName = dealDoc.data()?.dealName || "Unknown Deal";

  const processedDocsSnapshot = await db
    .collection("deals")
    .doc(dealId)
    .collection("processed_documents")
    .where("status", "==", "processed")
    .get();

  if (processedDocsSnapshot.empty) {
    throw new Error("No processed documents found");
  }

  let totalSize = 0;
  for (const doc of processedDocsSnapshot.docs) {
    const data = doc.data();
    totalSize += data.textLength || 0;
  }

  const docCount = processedDocsSnapshot.size;

  // Check if DIRECT mode is forced via environment variable
  if (FORCE_DIRECT_MODE) {
    logger.info("[HYBRID] 🔧 FORCE_DIRECT_MODE enabled - Using DIRECT analysis");
    return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
  }
  const useRAG = forceRAG || docCount > RAG_THRESHOLD_DOCS || totalSize > RAG_THRESHOLD_TOTAL_SIZE;

  // logger.info(`[HYBRID] Using ${useRAG ? "RAG" : "DIRECT"} approach (${docCount} documents)`);
  logger.info(`[HYBRID] Docs: ${docCount}, Size: ${totalSize} bytes → Using ${useRAG ? "RAG" : "DIRECT"}`);
  logger.info(`[HYBRID] 💰 Estimated embedding cost saved: ${useRAG ? "0" : "~0.05-0.50 USD"}`);

  if (useRAG) {
    return await runRAGAnalysis(dealId, uid, dealName, processedDocsSnapshot);
  } else {
    return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
  }
}

function buildAnalysisPrompt(textContent: string, benchmarkData: any[]): string {
  return `
Act as a world-class venture capital analyst. Your task is to perform a comprehensive due diligence analysis of a startup based on the provided documents and benchmark data.

You are reviewing an entire deal dossier. The provided documents represent all information on a single startup. Synthesize ALL provided information into a single, cohesive, and up-to-date analysis.

**CRITICAL INSTRUCTION:** If newer documents contradict older ones, prioritize the latest information but MUST note the discrepancy in the "consistency_notes" section.

Perform the following steps:

1. **Metric Extraction & Calculation**:
   - Identify and extract key financial and traction metrics
   - Understand concepts, not just keywords (e.g., "Lifetime Value" = LTV)
   - Extract metrics in abbreviated or non-abbreviated forms (e.g., "Annual Recurring Revenue" = ARR)
   - If a primary metric isn't stated, calculate it from components (e.g., LTV = ARPU / Churn Rate)
   - For each metric, provide the "value" and exact "source_quote" from the document
   - If calculated, explain in the "notes"
   - If not found, set value to null and explain why in "notes"
   - **IMPORTANT**: "gross_margin" must be a decimal between 0.0 and 1.0 (e.g., 75% = 0.75)

2. **SWOT Analysis**:
   - Generate concise Strengths, Weaknesses, Opportunities, and Threats
   - Each should be a short, actionable bullet point

3. **Risk Assessment**:
   - Analyze for common red flags: inflated market size (TAM/SAM/SOM), unrealistic growth projections, high churn, weak unit economics (LTV:CAC), missing key metrics
   - List identified risks as clear, concise strings

4. **Benchmarking & Market Context**:
   - **MUST compare startup's key metrics (especially ARR) against peers**
   - In "benchmarking_summary", state if startup performs below, at, or above median for its industry/stage
   - Include specific comparisons to benchmark data (e.g., "ARR is 20% above median")
   - In "benchmarking_details", provide:
     * performance_vs_peers: Array of specific metric comparisons
     * areas_for_improvement: Identified gaps vs peers
     * strategic_recommendations: Actionable advice based on benchmarking
   - If benchmark data insufficient, note in "consistency_notes"

5. **Investment Memo Synthesis**:
   - executive_summary: Brief, neutral, 2-3 sentence summary of opportunity
   - growth_potential: 2-3 sentence summary of growth potential and strategy
   - investment_recommendation: One of: "Strong Candidate", "Proceed with Caution", "Further Diligence Required", "Pass"

6. **Historical Trend Analysis**:
   - If documents contain year-over-year data, extract key metrics (ARR, CAC, LTV) for last 2-3 years
   - Structure in "historical_metrics" array with year and values

7. **Valuation Projection**:
   - Based on current traction, market size, and growth potential, provide data-driven valuation projection for next 12-18 months
   - Include "projection_text" (one sentence), "confidence" (High/Medium/Low), and "reasoning"

8. **Cross-Document Consistency Check**:
   - Identify and highlight discrepancies or inconsistencies in key metrics or claims across documents
   - Provide explanations or hypotheses in "consistency_notes"

**RESPONSE FORMAT**: Respond ONLY with a valid JSON object. No text or markdown outside JSON.

--- [BENCHMARK DATA FOR CONTEXT] ---
${JSON.stringify(benchmarkData)}

--- [PROCESSED TEXT DOCUMENTS] ---
${textContent}

**JSON SCHEMA**:
{
  "metrics": {
    "arr": { "value": number | null, "source_quote": "string | null", "notes": "string | null" },
    "mrr": { "value": number | null, "source_quote": "string | null", "notes": "string | null" },
    "cac": { "value": number | null, "source_quote": "string | null", "notes": "string | null" },
    "ltv": { "value": number | null, "source_quote": "string | null", "notes": "string | null" },
    "ltv_cac_ratio": { "value": number | null, "source_quote": "string | null", "notes": "string | null" },
    "gross_margin": { "value": number | null, "source_quote": "string | null", "notes": "string | null" }
  },
  "swot_analysis": {
    "strengths": ["string"],
    "weaknesses": ["string"],
    "opportunities": ["string"],
    "threats": ["string"]
  },
  "risk_flags": ["string"],
  "benchmarking_summary": "string",
  "benchmarking_details": {
    "performance_vs_peers": ["string"],
    "areas_for_improvement": ["string"],
    "strategic_recommendations": ["string"]
  },
  "investment_memo": {
    "executive_summary": "string",
    "growth_potential": "string",
    "investment_recommendation": "string"
  },
  "historical_metrics": [
    { "year": "YYYY", "arr": null, "cac": null, "ltv_cac_ratio": null }
  ],
  "valuation_projection": {
    "projection_text": "string",
    "confidence": "High|Medium|Low",
    "reasoning": "string"
  },
  "consistency_notes": "string"
}
`;
}

async function runDirectAnalysis(
  dealId: string,
  uid: string,
  dealName: string,
  processedDocsSnapshot: FirebaseFirestore.QuerySnapshot
) {
  logger.info("[DIRECT] ========== Starting DIRECT analysis ==========");
  logger.info(`[DIRECT] Deal: ${dealName} (${dealId}), Documents: ${processedDocsSnapshot.size}`);

  try {
    // Fetch full text for all documents (including large ones from GCS)
    const textParts = await Promise.all(
      processedDocsSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        const fullText = await getFullProcessedText(dealId, doc);
        return `--- [DOCUMENT: ${data.fileName}] ---\n${fullText}\n--- [END: ${data.fileName}] ---`;
      })
    );

    const textContent = textParts.join("\n\n");
    logger.info(`[DIRECT] Total text length: ${textContent.length} characters`);

    const benchmarkSnapshot = await db.collection("benchmarks").where("industry", "==", "SaaS").limit(10).get();
    const benchmarkData = benchmarkSnapshot.docs.map((doc) => doc.data());
    logger.info(`[DIRECT] Found ${benchmarkData.length} benchmark records`);

    const comprehensivePrompt = buildAnalysisPrompt(textContent, benchmarkData);

    logger.info("[DIRECT] Calling Gemini API...");
    const model = "gemini-2.5-pro";
    const url = `https://${VERTEXAI_LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${VERTEXAI_LOCATION}/publishers/google/models/${model}:generateContent`;

    const response = await retryWithBackoff(async () => {
      const credential = admin.credential.applicationDefault();
      const accessToken = await credential.getAccessToken();
      const res = await fetch(url, {
        method: "POST",
        headers: { 
          "Authorization": `Bearer ${accessToken.access_token}`, 
          "Content-Type": "application/json" 
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: comprehensivePrompt }] }]
        }),
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Gemini API failed: ${res.status} - ${errorText}`);
      }
      
      return res;
    }, 3, 2000, "Gemini API call");

    const responseData = await response.json();
    const jsonResponse = responseData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!jsonResponse) {
      throw new Error("Gemini returned invalid response");
    }

    logger.info(`[DIRECT] ✓ Received response (${jsonResponse.length} chars)`);
    logger.debug(`[DIRECT] Response preview: ${jsonResponse.substring(0, 200)}...`);

    // Use the safe JSON parser
    const extractedData = safeJsonParse(jsonResponse);

    return await saveAnalysisResults(dealId, uid, dealName, extractedData, processedDocsSnapshot, "DIRECT");

  } catch (error) {
    logger.error("[DIRECT] ❌ Analysis failed:", error);
    throw error;
  }
}

// =================================================================================
// --- UPDATED RAG ANALYSIS (Final Tweaks: Early Exit & Better Logging) ---
// =================================================================================
async function runRAGAnalysis(
  dealId: string,
  uid: string,
  dealName: string,
  processedDocsSnapshot: FirebaseFirestore.QuerySnapshot
) {
  logger.info("[RAG] ========== Starting RAG analysis ==========");
  logger.info(`[RAG] Deal: ${dealName} (${dealId}), Documents: ${processedDocsSnapshot.size}`);

  // Import moved inside as it's only used here
  const { IndexServiceClient } = await import("@google-cloud/aiplatform");
  const vertexai = new VertexAI({ project: PROJECT_ID, location: VERTEXAI_LOCATION });

  const indexClientOptions = {
    apiEndpoint: `${VECTOR_SEARCH_LOCATION}-aiplatform.googleapis.com`
  };
  const indexServiceClient = new IndexServiceClient(indexClientOptions);

  try {
    logger.info("[RAG] Step 1: Creating optimized text chunks...");
    const textChunks = await createOptimizedChunks(dealId, processedDocsSnapshot);

    if (textChunks.length === 0) {
      throw new Error("No text chunks created from processed documents");
    }
    logger.info(`[RAG] ✓ Created ${textChunks.length} chunks total`);

    logger.info("[RAG] Step 1.5: Cleaning up potential old embeddings for this deal...");
    await removeOldEmbeddings(dealId, indexServiceClient);

    if (textChunks.length > 1000) {
      logger.warn(`[RAG] Document too large (${textChunks.length} chunks), using DIRECT analysis instead`);
      return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
    }

    await db.collection("deals").doc(dealId).update({
      chunksGenerated: textChunks.length,
      chunksTimestamp: FieldValue.serverTimestamp()
    });

    logger.info(`[RAG] Step 2: Generating embeddings for ${textChunks.length} chunks...`);
    const embeddings = await batchGenerateEmbeddings(textChunks.map(c => c.text));
    
    const validDatapoints = textChunks.map((chunk, idx) => ({
      datapointId: chunk.id,
      featureVector: embeddings[idx] 
    })).filter(dp => dp.featureVector && dp.featureVector.length > 0); 

    if (validDatapoints.length !== textChunks.length) {
      logger.warn(`[RAG] Mismatch in valid datapoints (${validDatapoints.length}) vs text chunks (${textChunks.length}). Some embeddings might be invalid.`);
    }
    if (validDatapoints.length === 0) {
      throw new Error("No valid embeddings generated for datapoints.");
    }

    logger.info(`[RAG] Step 3: Upserting ${validDatapoints.length} valid vectors to Vector Search...`);
    try {
      const indexResourceName = `projects/${PROJECT_NUMBER}/locations/${VECTOR_SEARCH_LOCATION}/indexes/${VECTOR_SEARCH_INDEX_ID}`;
      const upsertRequest = { index: indexResourceName, datapoints: validDatapoints }; 
      await retryWithBackoff(
        async () => await indexServiceClient.upsertDatapoints(upsertRequest),
        3, 2000, "Vector Search upsert"
      );
      logger.info("[RAG] ✓ Successfully upserted vectors.");
    } catch (upsertError) {
      logger.error("[RAG] Vector upsert failed, falling back to direct analysis:", upsertError);
      return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
    }

    logger.info("[RAG] Step 4: Gathering comprehensive context using RAG...");
    const benchmarkSnapshot = await db.collection("benchmarks").where("industry", "==", "SaaS").limit(10).get();
    const benchmarkData = benchmarkSnapshot.docs.map((doc) => doc.data());
    const comprehensiveQuery = "Analyze this startup for venture capital due diligence... [Your full query]"; // Keep your existing query

    const textChunkMap = new Map(textChunks.map(chunk => [chunk.id, chunk]));
    logger.info(`[RAG] Chunk map has ${textChunkMap.size} entries`);

    const queryEmbeddings = await generateEmbedding([comprehensiveQuery]);
    const queryEmbedding = queryEmbeddings[0];
    const credential = admin.credential.applicationDefault();
    const accessToken = await credential.getAccessToken();
    const queryEndpoint = `https://${VECTOR_SEARCH_API_ENDPOINT}/v1/projects/${PROJECT_NUMBER}/locations/${VECTOR_SEARCH_LOCATION}/indexEndpoints/${VECTOR_SEARCH_INDEX_ENDPOINT_ID}:findNeighbors`;
    const queryPayload = {
      deployedIndexId: VECTOR_SEARCH_DEPLOYED_INDEX_ID,
      queries: [{
        datapoint: { datapointId: `query-${dealId}-${Date.now()}`, featureVector: queryEmbedding },
        neighborCount: 20
      }],
      returnFullDatapoint: false
    };
    logger.info("[RAG] Querying Vector Search for comprehensive context...");
    const queryResponse = await retryWithBackoff(async () => { /* ... fetch logic unchanged ... */ 
      const res = await fetch(queryEndpoint, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(queryPayload)
      });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Vector Search query failed: ${res.status} - ${errorText}`);
      }
      return res;
    }, 3, 1000, "Vector Search comprehensive query");

    const queryResult = await queryResponse.json();
    const allNeighbors = queryResult.nearestNeighbors?.[0]?.neighbors || [];
    logger.info(`[RAG] Found ${allNeighbors.length} total neighbors from Vector Search`);

    if (allNeighbors.length > 0) {
      const sampleNeighbor = allNeighbors[0];
      const sampleId = sampleNeighbor.datapoint?.datapointId || sampleNeighbor.datapointId || sampleNeighbor.id;
      logger.info(`[RAG] Sample neighbor ID pattern: ${sampleId?.substring(0, 50)}...`);
    }

    // Filter neighbors to current deal only
    const validNeighbors = allNeighbors.filter((neighbor: any) => {
      const datapointId = neighbor.datapoint?.datapointId || neighbor.datapointId || neighbor.id;
      return datapointId && datapointId.startsWith(`${dealId}-`);
    });
    logger.info(`[RAG] Filtered to ${validNeighbors.length} neighbors belonging to the current deal (${dealId})`);

    // --- ADD THIS EARLY EXIT CHECK ---
    if (validNeighbors.length === 0) {
      logger.warn(`[RAG] No neighbors from current deal found after filtering (out of ${allNeighbors.length} total retrieved neighbors). Falling back to DIRECT analysis.`);
      return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
    }

    // Map *filtered* neighbors to chunks
    const contextChunks = validNeighbors
      .map((neighbor: any) => {
        const datapointId = neighbor.datapoint?.datapointId || neighbor.datapointId || neighbor.id;
        const chunk = textChunkMap.get(datapointId);
        if (!chunk) {
          logger.warn(`[RAG] Could not find chunk in map for valid neighbor ID: ${datapointId}`); // Should be rare now
        } 
        // else { logger.debug(`[RAG] Successfully mapped chunk for ID: ${datapointId}`); } // Optional: Add success log
        return chunk;
      })
      .filter((chunk: any): chunk is { id: string; text: string; source: string; } => chunk !== undefined); 
      
    logger.info(`[RAG] Successfully mapped ${contextChunks.length} valid context chunks from ${validNeighbors.length} filtered neighbors.`);

    // Build comprehensive context
    let relevantContext = "";
    if (contextChunks.length > 0) {
      relevantContext = contextChunks
        .map((c: { source: string; text: string }) => `--- [DOCUMENT: ${c.source}] ---\n${c.text}\n--- [END: ${c.source}] ---`)
        .join("\n\n");
      logger.info(`[RAG] Built context with ${contextChunks.length} chunks (${relevantContext.length} chars)`);
    }

    // --- Final check with improved logging ---
    const MIN_CONTEXT_CHUNKS = 5;
    if (contextChunks.length < MIN_CONTEXT_CHUNKS) {
      logger.warn(`[RAG] Insufficient context: ${contextChunks.length} mapped chunks found, which is less than the minimum required ${MIN_CONTEXT_CHUNKS}. Falling back to DIRECT analysis.`);
      logger.warn(`[RAG] Neighbor Stats: ${allNeighbors.length} total neighbors retrieved -> ${validNeighbors.length} neighbors passed filter -> ${contextChunks.length} chunks successfully mapped.`);
      return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
    }

    logger.info("[RAG] Step 5: Generating comprehensive analysis with retrieved context...");
    const comprehensivePrompt = buildAnalysisPrompt(relevantContext, benchmarkData);
    const analysisModel = vertexai.getGenerativeModel({ model: "gemini-2.5-pro" });

    const finalResult = await retryWithBackoff(
      async () => await analysisModel.generateContent(comprehensivePrompt),
      3, 2000, "RAG comprehensive analysis"
    );

    const jsonResponse = finalResult.response.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonResponse) {
      throw new Error("RAG analysis failed to return a valid response.");
    }
    logger.info(`[RAG] ✓ Received comprehensive response (${jsonResponse.length} chars)`);

    const extractedData = JSON.parse(
      jsonResponse.substring(jsonResponse.indexOf("{"), jsonResponse.lastIndexOf("}") + 1)
    );

    return await saveAnalysisResults(dealId, uid, dealName, extractedData, processedDocsSnapshot, "RAG");

  } catch (error) {
    logger.error("[RAG] Pipeline failed unexpectedly, attempting fallback to direct analysis:", error);
    try {
      logger.warn("[RAG] Falling back to direct analysis due to RAG pipeline error...");
      return await runDirectAnalysis(dealId, uid, dealName, processedDocsSnapshot);
    } catch (fallbackError) {
      logger.error("[RAG] Fallback direct analysis also failed:", fallbackError);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }
}

async function saveAnalysisResults(
  dealId: string,
  uid: string,
  dealName: string,
  extractedData: any,
  processedDocsSnapshot: FirebaseFirestore.QuerySnapshot,
  method: "DIRECT" | "RAG"
) {
  logger.info(`[${method}] ========== Saving analysis results ==========`);
  logger.info(`[${method}] Deal: ${dealName} (${dealId})`);

  // Build analysis document for Firestore
  const analysisDocument = {
    ...extractedData,
    sourceFiles: processedDocsSnapshot.docs.map((d) => d.data().fileName),
    analyzedAt: FieldValue.serverTimestamp(),
    dealId: dealId,
    createdBy: uid,
    version: "4.2-OPTIMIZED",
    analysisMethod: method,
  };

  try {
    const analysisRef = await db.collection("deals").doc(dealId).collection("analysis").add(analysisDocument);
    logger.info(`[${method}] ✓ Analysis saved to Firestore with ID: ${analysisRef.id}`);

    await db.collection("deals").doc(dealId).update({ 
      status: "5_Analyzed",
      analyzedAt: FieldValue.serverTimestamp(),
      latestAnalysisId: analysisRef.id
    });

    logger.info(`[${method}] Deal status updated to 5_Analyzed`);

    // BigQuery export with proper array handling
    try {
      const confidenceMap: { [key: string]: number } = {
        "High": 3.0,
        "Medium": 2.0,
        "Low": 1.0
      };

      const confidenceValue = extractedData.valuation_projection?.confidence 
        ? confidenceMap[extractedData.valuation_projection.confidence] || 0.0
        : null;

      // Helper functions
      const safeArray = (arr: any): string[] => {
        if (!arr) return [];
        if (Array.isArray(arr)) return arr.filter(item => item != null).map(String);
        return [String(arr)];
      };

      const safeNumber = (val: any): number | null => {
        if (val === null || val === undefined) return null;
        const num = Number(val);
        return isNaN(num) ? null : num;
      };

      const safeHistoricalMetrics = (arr: any): Array<{year: string | null, arr: number | null, cac: number | null, ltv_cac_ratio: number | null}> => {
        if (!arr || !Array.isArray(arr)) return [];
        return arr.map(item => ({
          year: item?.year ? String(item.year) : null,
          arr: safeNumber(item?.arr),
          cac: safeNumber(item?.cac),
          ltv_cac_ratio: safeNumber(item?.ltv_cac_ratio)
        }));
      };

      const bqRow = {
        analysisId: analysisRef.id,
        dealId: dealId,
        dealName: dealName,
        createdBy: uid,
        analyzedAt: new Date().toISOString(),
        analysisMethod: method,
        
        sourceFiles: safeArray(processedDocsSnapshot.docs.map((d) => d.data().fileName)),
        
        metrics_arr_value: safeNumber(extractedData.metrics?.arr?.value),
        metrics_mrr_value: safeNumber(extractedData.metrics?.mrr?.value),
        metrics_cac_value: safeNumber(extractedData.metrics?.cac?.value),
        metrics_ltv_value: safeNumber(extractedData.metrics?.ltv?.value),
        metrics_ltv_cac_ratio_value: safeNumber(extractedData.metrics?.ltv_cac_ratio?.value),
        metrics_gross_margin_value: safeNumber(extractedData.metrics?.gross_margin?.value),
        
        investment_recommendation: extractedData.investment_memo?.investment_recommendation || null,
        executive_summary: extractedData.investment_memo?.executive_summary || null,
        growth_potential: extractedData.investment_memo?.growth_potential || null,
        
        benchmarking_summary: extractedData.benchmarking_summary || null,
        performance_vs_peers: safeArray(extractedData.benchmarking_details?.performance_vs_peers),
        areas_for_improvement: safeArray(extractedData.benchmarking_details?.areas_for_improvement),
        strategic_recommendations: safeArray(extractedData.benchmarking_details?.strategic_recommendations),
        
        strengths: safeArray(extractedData.swot_analysis?.strengths),
        weaknesses: safeArray(extractedData.swot_analysis?.weaknesses),
        opportunities: safeArray(extractedData.swot_analysis?.opportunities),
        threats: safeArray(extractedData.swot_analysis?.threats),
        
        risk_flags: safeArray(extractedData.risk_flags),
        
        valuation_projection_text: extractedData.valuation_projection?.projection_text || null,
        valuation_confidence: confidenceValue,
        valuation_reasoning: extractedData.valuation_projection?.reasoning || null,
        
        historical_metrics: safeHistoricalMetrics(extractedData.historical_metrics),
        consistency_notes: extractedData.consistency_notes || null,
      };

      logger.info(`[${method}] Attempting BigQuery export...`);
      await bigquery.dataset(BIGQUERY_DATASET).table(BIGQUERY_TABLE).insert([bqRow]);
      logger.info(`[${method}] ✓ Analysis exported to BigQuery successfully.`);
      
    } catch (bqError: any) {
      logger.error(`[${method}] BigQuery export failed (non-fatal):`, {
        message: bqError.message,
        errors: bqError.errors
      });
      
      await db.collection("deals").doc(dealId).collection("failed_bq_exports").add({
        analysisId: analysisRef.id,
        error: bqError.message,
        timestamp: FieldValue.serverTimestamp(),
      });
    }
    

    logger.info(`[${method}] ========== Analysis complete ==========`);

    
    return {
      success: true,
      message: `Analysis completed successfully using ${method} approach.`,
      analysisId: analysisRef.id,
      method: method
    };

  } catch (firestoreError) {
    logger.error(`[${method}] ❌ Failed to save analysis:`, firestoreError);
    throw firestoreError;
  }
}

// --- CROSS-DEAL COMPARISON FUNCTION ---
export const getComparisonData = onCall({ region: LOCATION, cors: true, memory: "512MiB" }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "You must be logged in.");
  }
  const { dealIds } = request.data as { dealIds: string[] };
  if (!dealIds || !Array.isArray(dealIds) || dealIds.length === 0) {
    throw new HttpsError("invalid-argument", "An array of 'dealIds' must be provided.");
  }

  logger.info(`[COMPARISON] Fetching data for ${dealIds.length} deals`);

  const comparisonPromises = dealIds.map(async (dealId) => {
    const dealDoc = await db.collection("deals").doc(dealId).get();
    const analysisQuery = await db
      .collection("deals")
      .doc(dealId)
      .collection("analysis")
      .orderBy("analyzedAt", "desc")
      .limit(1)
      .get();

    return {
      dealId,
      dealName: dealDoc.data()?.dealName || "Unknown",
      analysis: analysisQuery.empty ? null : analysisQuery.docs[0].data(),
    };
  });

  const comparisonData = await Promise.all(comparisonPromises);
  logger.info("[COMPARISON] ✓ Fetched comparison data");
  
  return { success: true, data: comparisonData };
});


// =================================================================================
// --- NEW: MARKET INTELLIGENCE FEED ---
// =================================================================================

/**
 * Helper function to generate specific, time-bound search queries for Gemini.
 */
function getSearchQueriesForTopics(topics: string[]): string[] {
  const timeFrames = ["this week", "this month"];
  const queryTemplates = [
    "{topic} funding news {time}",
    "{topic} market trends {time}",
    "{topic} valuation benchmarks {time}",
    "latest news {topic} startups {time}",
  ];

  const queries: string[] = [];
  topics.forEach(topic => {
    timeFrames.forEach(time => {
      queryTemplates.forEach(template => {
        queries.push(
          template.replace("{topic}", topic).replace("{time}", time)
        );
      });
    });
  });
  // De-duplicate and return
  return [...new Set(queries)];
}

/**
 * Fetches real-time market news for analyzed deals.
 * - If no dealId is provided, it scans all deals for topics.
 * - If a dealId is provided, it focuses on that deal's topics.
 */
export const getMarketIntelligenceFeed = onCall({
  region: LOCATION,
  cors: true,
  memory: "1GiB", // Needs memory for multiple AI calls
  timeoutSeconds: 180, // Allow 3 minutes for topic generation and searching
}, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const { dealId } = request.data as { dealId?: string };
  const uid = request.auth.uid;
  let topics: string[] = []; // Topics to search for

  try {
    // === STEP 1: Determine topics ===
    logger.info(`[MARKET FEED] Starting feed generation... DealID: ${dealId || "All Deals"}`);
    let analysisQuery;

    if (dealId) {
      // Focus on a single deal
      analysisQuery = db.collection("deals").doc(dealId)
        .collection("analysis")
        .where("createdBy", "==", uid) // Ensure user owns the analysis
        .orderBy("analyzedAt", "desc")
        .limit(1);
    } else {
      // Scan all deals for topics
      analysisQuery = db.collectionGroup("analysis")
        .where("createdBy", "==", uid)
        .orderBy("analyzedAt", "desc")
        .limit(10); // Get topics from last 10 analyzed deals
    }

    const analysisSnapshot = await analysisQuery.get();
    if (analysisSnapshot.empty) {
      logger.warn("[MARKET FEED] No analyzed deals found to source topics.");
      // Use default topics if no deals are analyzed
      topics = ["SaaS", "Fintech", "AI"];
    } else {
      // Use AI to extract key topics (industry, competitors) from the analyses
      const analysisSummaries = analysisSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          dealName: data.dealName || "Unknown",
          summary: data.investment_memo?.executive_summary || "",
          swot: data.swot_analysis?.opportunities || [],
        };
      });

      const topicPrompt = `
        From the following deal summaries, extract a de-duplicated list of the 5 most important market sectors, industries, or competitor names.
        Focus on broad topics (e.g., "AI in healthcare", "B2B SaaS", "Fintech India").
        Respond ONLY with a valid JSON array of strings. Example: ["SaaS", "Fintech", "Martech"]

        Summaries:
        ${JSON.stringify(analysisSummaries)}
      `;

      const vertex_ai_topics = new VertexAI({ project: PROJECT_ID, location: VERTEXAI_LOCATION });
      const generativeModelTopics = vertex_ai_topics.getGenerativeModel({ model: "gemini-2.5-flash" });

      const result = await generativeModelTopics.generateContent(topicPrompt);
      const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!responseText) {
        throw new Error("AI failed to extract topics.");
      }
      
      topics = JSON.parse(responseText.substring(responseText.indexOf("["), responseText.lastIndexOf("]") + 1));
      
      if (topics.length === 0) {
        topics = ["SaaS", "Fintech", "AI"]; // Fallback
      }
      logger.info(`[MARKET FEED] Identified topics: ${topics.join(", ")}`);
    }

    // === STEP 2: Search for news on these topics ===
    const vertex_ai_search = new VertexAI({ project: PROJECT_ID, location: VERTEXAI_LOCATION });
    const generativeModelSearch = vertex_ai_search.getGenerativeModel({
      model: "gemini-2.5-flash",
      tools: [{ google_search: {} }] as any,
    });

    const searchQueries = getSearchQueriesForTopics(topics.slice(0, 3)); // Limit to first 3 topics = ~12 queries
    logger.info(`[MARKET FEED] Generating ${searchQueries.length} search queries...`);

    // Create the prompt for Gemini, asking it to perform searches
    const parts: Part[] = [
      { text: "You are a market research analyst. Find the most recent and relevant news articles for the following topics. For each topic, find 2-3 top articles from the last month." },
      ...searchQueries.map(query => ({text: `Search query: ${query}`})),
      { text: `
          After searching, compile a list of the top 8-10 unique articles.
          For each article, provide: title, url, source, publishedTime (e.g., "2 days ago"), and a 1-2 sentence summary.
          Categorize each article with one of the topics: ${topics.join(", ")}.
          
          Respond ONLY with a valid JSON object in this format:
          {
            "articles": [
              { "topic": "string", "title": "string", "url": "string", "source": "string", "publishedTime": "string", "summary": "string" }
            ]
          }
        `}
    ];

    const result = await retryWithBackoff(
      async () => await generativeModelSearch.generateContent({
        contents: [{ role: "user", parts: parts }],
      }), 2, 2000, "Market Feed Search"
    );

    const jsonResponse = result.response.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonResponse) {
      throw new Error("AI failed to generate market feed.");
    }
    
    const feedData = JSON.parse(
      jsonResponse.substring(jsonResponse.indexOf("{"), jsonResponse.lastIndexOf("}") + 1)
    );

    logger.info(`[MARKET FEED] ✓ Success. Found ${feedData.articles?.length || 0} articles.`);
    return {
      success: true,
      articles: feedData.articles || [],
      topics: topics,
    };

  } catch (error: unknown) {
    logger.error("[MARKET FEED] ❌ Failed to get feed:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    return { success: false, articles: [], topics: topics, error: errorMessage };
  }
});

// =================================================================================
// --- CHAT AGENT (ENHANCED WITH BETTER ERROR HANDLING) ---
// =================================================================================

const agentApp = express();
agentApp.use(cors({ origin: true }));
agentApp.use(bodyParser.json());

const vertex_ai_chat = new VertexAI({ project: PROJECT_ID, location: VERTEXAI_LOCATION });
const generativeModel = vertex_ai_chat.getGenerativeModel({ model: "gemini-2.5-flash" });

function formatHeader(header: string): string {
  return header
    .replace(/metrics_|_value|_source/g, " ")
    .replace(/_/g, " ")
    .trim()
    .toUpperCase();
}

function formatValue(key: string, value: unknown): string {
  if (typeof value !== "number") return String(value);
  const currencyMetrics = ["arr", "mrr", "cac", "ltv"];
  if (currencyMetrics.some((metric) => key.toLowerCase().includes(metric))) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);
  }
  return value.toLocaleString();
}

function formatBigQueryResults(rows: Record<string, unknown>[]): string {
  if (!rows || rows.length === 0) return "No results found for your query.";

  if (rows.length === 1 && Object.keys(rows[0]).length === 1) {
    const key = Object.keys(rows[0])[0];
    const value = rows[0][key];
    return `The ${formatHeader(key)} is ${formatValue(key, value)}.`;
  }

  const headers = Object.keys(rows[0]);
  const formattedHeaders = headers.map(formatHeader);
  const tableHeader = `| ${formattedHeaders.join(" | ")} |`;
  const separator = `| ${headers.map(() => "---").join(" | ")} |`;
  const tableRows = rows.map(
    (row) => `| ${headers.map((header) => formatValue(header, row[header])).join(" | ")} |`
  );

  return [tableHeader, separator, ...tableRows].join("\n");
}

agentApp.post("/chat", async (req, res) => {
  logger.info("[CHAT] ========== New chat request ==========");
  
  try {
    const { sessionId, message } = req.body;
    if (!sessionId || !message) {
      logger.warn("[CHAT] Missing sessionId or message");
      return res.status(400).json({ error: "sessionId and message are required" });
    }

    logger.info(`[CHAT] Session: ${sessionId}, Message: ${message.substring(0, 100)}...`);

    const sessionRef = db.collection("chat_sessions").doc(sessionId);
    await sessionRef.collection("messages").add({
      role: "user",
      text: message,
      timestamp: FieldValue.serverTimestamp(),
    });

    const classificationPrompt = `Your task is to classify the user's intent. Respond with only one of two possible values: "data_query" or "insights_query".
- "data_query": The user is asking for specific data points, numbers, or lists from their internal database (e.g., "What is the ARR for Test 1?", "List all deals").
- "insights_query": The user is asking for general knowledge, trends, explanations, or information that requires up-to-date, external world knowledge (e.g., "What are the latest trends in the SaaS market?", "Explain LTV/CAC ratio").
User message: "${message}"
Intent:`;

    const intentResult = await retryWithBackoff(
      async () => await generativeModel.generateContent(classificationPrompt),
      3,
      1000,
      "Intent classification"
    );

    const intent =
      intentResult.response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "insights_query";
    logger.info(`[CHAT] Intent classified as: ${intent}`);

    let formattedResults = "";
    let sqlQuery = "N/A";

    if (intent === "data_query") {
      logger.info("[CHAT] Processing data query...");
      
      const schema = `
Table 1: \`sunlit-setup-470516-q3.deal_analysis.analyses-b\` (User's private deals).
Columns: dealName, analysisMethod, metrics_arr_value, metrics_mrr_value, metrics_ltv_value, metrics_ltv_cac_ratio_value, metrics_gross_margin_value, investment_recommendation, executive_summary, growth_potential, benchmarking_summary, valuation_projection_text, valuation_confidence, strengths, weaknesses, opportunities, threats, risk_flags.

Table 2: \`sunlit-setup-470516-q3.genhackathon.InvestmentVC\` (Public VC data).
Columns: name, market, funding_total_usd.`;

      const prompt = `You are a BigQuery SQL expert. Convert the question to a valid BigQuery SQL query using this schema: ${schema}. 
Map synonyms (e.g., ARR to metrics_arr_value, "valuation" to valuation_projection_text). 
Prioritize the user's private \`deal_analysis.analyses-b\` table. 
Use LOWER() for case-insensitive string matching.
Respond ONLY with raw SQL.

Question: "${message}"
SQL:`;

      const llmResp = await retryWithBackoff(
        async () =>
          await generativeModel.generateContent({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
          }),
        3,
        1000,
        "SQL generation"
      );

      sqlQuery =
        llmResp.response.candidates?.[0]?.content?.parts?.[0]?.text
          ?.trim()
          .replace(/```sql|```/g, "") || "";

      if (!sqlQuery) {
        throw new Error("Could not generate a valid SQL query.");
      }

      logger.info(`[CHAT] Generated SQL: ${sqlQuery}`);

      const [rows] = await bigquery.query({ query: sqlQuery });
      logger.info(`[CHAT] Query returned ${rows.length} rows`);
      
      formattedResults = formatBigQueryResults(rows);

      await sessionRef.collection("messages").add({
        role: "assistant",
        sql: sqlQuery,
        result: formattedResults,
        timestamp: FieldValue.serverTimestamp(),
      });

      logger.info("[CHAT] ✓ Data query complete");

      return res.json({
        sql: sqlQuery,
        result: rows,
        formatted: formattedResults,
      });
    } else {
      logger.info("[CHAT] Processing insights query...");
      
      const insightsPrompt = `Act as an expert investment analyst. Answer the following question comprehensively using Markdown. Question: "${message}"`;

      const groundedResult = await retryWithBackoff(
        async () =>
          await generativeModel.generateContent({
            contents: [{ role: "user", parts: [{ text: insightsPrompt }] }],
            tools: [{ google_search: {} }] as any,
          }),
        3,
        2000,
        "Insights generation"
      );

      formattedResults =
        groundedResult.response.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I was unable to find any information on that topic.";
      
      logger.info(`[CHAT] ✓ Generated insights (${formattedResults.length} chars)`);
    }

    await sessionRef.collection("messages").add({
      role: "assistant",
      sql: sqlQuery,
      result: formattedResults,
      timestamp: FieldValue.serverTimestamp(),
    });

    logger.info("[CHAT] ========== Chat request complete ==========");

    return res.json({ sql: sqlQuery, formatted: formattedResults });
  } catch (err: unknown) {
    const error = err as Error;
    logger.error("[CHAT] ❌ Chat agent error:", {
      message: error.message,
      stack: error.stack
    });
    
    if (error instanceof HttpsError && error.code === "unavailable") {
      return res.status(503).json({ error: error.message });
    }
    
    return res.status(500).json({
      error: "Sorry, I encountered an error processing your request.",
      details: error.message
    });
  }
});

export const chatAgent = onRequest({ 
  region: "asia-south1", 
  memory: "1GiB", 
  timeoutSeconds: 300 
}, agentApp);

// =================================================================================
// --- NEW QUEUING FUNCTIONS (Add these at the end of index.ts) ---
// =================================================================================

/**
 * 1. THE ENQUEUER (Called by Frontend for Bulk Actions)
 * Takes a list of deal IDs and creates a task for each one.
 */
export const enqueueBulkActions = onCall({
  region: LOCATION,
  cors: true,
  memory: "512MiB",
}, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const { dealIds, action } = request.data as { dealIds: string[], action: "process" | "analyze" };

  if (!dealIds || !Array.isArray(dealIds) || (action !== "process" && action !== "analyze")) {
    throw new HttpsError("invalid-argument", "A 'dealIds' array and valid 'action' ('process' or 'analyze') are required.");
  }

  let functionUrl: string | undefined;
  // Get the URL of our new HTTP worker function
  // Manually construct the URL for the worker function
  try {
    functionUrl = `https://${LOCATION}-${PROJECT_ID}.cloudfunctions.net/processQueuedTask`;
  } catch (err) {
    logger.error("Failed to get function URL for processQueuedTask", err);
    throw new HttpsError("internal", "Task processing function URL not found. Is 'processQueuedTask' deployed?");
  }
  
  if (!functionUrl) {
    throw new HttpsError("internal", "Task processing function URL was empty.");
  }

  const tasks: Promise<any>[] = [];
  let scheduledSeconds = Date.now() / 1000;

  for (const dealId of dealIds) {
    const payload = { dealId, action, uid: request.auth.uid };
    
    // Stagger tasks 5 seconds apart to avoid thundering herd
    scheduledSeconds += 5;

    const task = {
      httpRequest: {
        httpMethod: "POST" as const, // Type assertion for safety
        url: functionUrl,
        headers: { "Content-Type": "application/json" },
        body: Buffer.from(JSON.stringify(payload)).toString("base64"),
      },
      scheduleTime: {
        seconds: scheduledSeconds,
      },
    };

    tasks.push(
      tasksClient.createTask({ parent: TASK_QUEUE_PATH, task: task })
    );
  }

  try {
    await Promise.all(tasks);
    logger.info(`[QUEUE] Enqueued ${tasks.length} tasks for action: ${action}`);
    return { success: true, enqueued: tasks.length };
  } catch (error) {
    logger.error("[QUEUE] Error enqueuing tasks:", error);
    throw new HttpsError("internal", "Failed to enqueue tasks.", error);
  }
});

/**
 * 2. THE WORKER (Called by Cloud Tasks)
 * Processes a single task from the queue.
 */
export const processQueuedTask = onRequest({
  region: LOCATION,
  memory: "512MiB", // Small, it just triggers other functions
  timeoutSeconds: 300,
}, async (req, res) => {
  // Define variables outside the try block
  let dealId: any;
  let action: any;
  let uid: any;

  try {
    // Assign values inside the try block
    ({ dealId, action, uid } = req.body);

    if (!dealId || !action) {
      logger.error("[WORKER] Invalid task payload", req.body);
      res.status(400).send("Bad Request: dealId and action are required.");
      return;
    }

    logger.info(`[WORKER] Received task: ${action} for ${dealId}`);

    if (action === "process") {
      // Call your refactored logic function
      await runDocumentProcessingLogic(dealId);
    } else if (action === "analyze") {
      // Call your existing hybrid logic function
      // Use the 'uid' from the original user who requested the bulk action
      await runHybridAnalysisLogic(dealId, uid || "system_queue", false);
    } else {
      logger.warn(`[WORKER] Unknown action: ${action}`);
      res.status(400).send("Unknown action");
      return;
    }

    logger.info(`[WORKER] ✓ Completed task: ${action} for ${dealId}`);
    // Send 200 to Cloud Tasks to confirm success
    res.status(200).send("Task processed successfully.");

  } catch (error) {
    logger.error("[WORKER] ❌ Task failed:", {
      message: error instanceof Error ? error.message : String(error),
      dealId, // <-- NOW THIS WORKS
      action  // <-- NOW THIS WORKS
    });
    // Send a non-200 status so Cloud Tasks retries the job
    res.status(500).send("Task failed, will retry.");
  }
});

// =================================================================================
// --- NEW: UPDATE DEAL TAGS ---
// =================================================================================

export const updateDealTags = onCall({
  region: LOCATION,
  cors: true,
  memory: "512MiB",
}, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const { dealId, tags } = request.data as { dealId: string, tags: string[] };
  const uid = request.auth.uid;

  if (!dealId || !Array.isArray(tags)) {
    throw new HttpsError("invalid-argument", "A 'dealId' (string) and 'tags' (array) are required.");
  }

  // Ensure tags are all strings and trimmed, remove duplicates
  const sanitizedTags = [...new Set(tags.map(tag => String(tag).trim()))];

  try {
    const dealRef = db.collection("deals").doc(dealId);
    const dealDoc = await dealRef.get();

    if (!dealDoc.exists) {
      throw new HttpsError("not-found", "Deal not found.");
    }

    // Check if the user owns this deal
    if (dealDoc.data()?.ownerId !== uid) {
      throw new HttpsError("permission-denied", "You do not have permission to modify this deal.");
    }

    // Update the deal with the new tags
    await dealRef.update({
      tags: sanitizedTags,
    });

    logger.info(`[TAGS] Updated tags for deal ${dealId}: ${sanitizedTags.join(", ")}`);

    return { success: true, tags: sanitizedTags };

  } catch (error) {
    logger.error(`[TAGS] ❌ Failed to update tags for deal ${dealId}:`, error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError("internal", "Failed to update deal tags.", error);
  }
});

// =================================================================================
// --- NEW: AI-POWERED DEAL COMPARISON INSIGHTS ---
// =================================================================================

/**
 * Receives data for 2-5 deals and returns an AI-generated comparison.
 */
export const generateComparisonInsights = onCall({
  region: LOCATION,
  cors: true,
  memory: "1GiB",
  timeoutSeconds: 120, // Give Gemini time to think
}, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  // The frontend will pass the data it already fetched
  const { comparisonData } = request.data as { comparisonData: any[] };

  if (!comparisonData || !Array.isArray(comparisonData) || comparisonData.length < 2) {
    throw new HttpsError("invalid-argument", "Please provide at least two deals to compare.");
  }

  logger.info(`[COMPARE AI] Generating insights for ${comparisonData.length} deals...`);

  try {
    // --- 1. Simplify Data for the AI Prompt ---
    // We don't need to send the full analysis, just the key parts.
    const simplifiedDeals = comparisonData.map(deal => {
      if (!deal.analysis) {
        return { dealName: deal.dealName, error: "No analysis data found." };
      }
      return {
        dealName: deal.dealName,
        arr: deal.analysis.metrics?.arr?.value,
        ltv_cac_ratio: deal.analysis.metrics?.ltv_cac_ratio?.value,
        gross_margin: deal.analysis.metrics?.gross_margin?.value,
        recommendation: deal.analysis.investment_memo?.investment_recommendation,
        strengths: deal.analysis.swot_analysis?.strengths,
        risks: deal.analysis.risk_flags,
      };
    });

    // --- 2. Create the AI Prompt ---
    const insightPrompt = `
      Act as a senior Venture Capital partner. I will provide you with key metrics for several deals.
      Your task is to provide a concise, expert comparison.

      Here is the data:
      ${JSON.stringify(simplifiedDeals, null, 2)}

      Respond ONLY with a valid JSON object in the following schema:
      {
        "relativeStrengths": "Which deal appears strongest and why? Compare their ARR, LTV/CAC, and risks. (2-3 sentences)",
        "comparativeRisks": "What is the most significant risk one deal has that the other(s) do not? (2-3 sentences)",
        "finalRecommendation": "Based purely on this data, which deal would you prioritize for further diligence? Give a single, clear recommendation."
      }
    `;

    // --- 3. Call Gemini ---
    const vertex_ai_compare = new VertexAI({ project: PROJECT_ID, location: VERTEXAI_LOCATION });
    const generativeModel = vertex_ai_compare.getGenerativeModel({ model: "gemini-2.5-flash" }); // Use flash for speed

    const result = await retryWithBackoff(
      async () => await generativeModel.generateContent(insightPrompt),
      2, 2000, "Comparison Insight Generation"
    );

    const jsonResponse = result.response.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonResponse) {
      throw new Error("AI failed to generate insights.");
    }

    const insights = JSON.parse(
      jsonResponse.substring(jsonResponse.indexOf("{"), jsonResponse.lastIndexOf("}") + 1)
    );

    logger.info("[COMPARE AI] ✓ Successfully generated comparison insights.");
    return { success: true, insights: insights };

  } catch (error: unknown) {
    logger.error("[COMPARE AI] ❌ Failed to generate insights:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    throw new HttpsError("internal", `Failed to generate AI insights: ${errorMessage}`, error);
  }
});