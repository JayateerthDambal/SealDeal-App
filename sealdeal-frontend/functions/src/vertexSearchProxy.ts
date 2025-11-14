import { onCall, HttpsError } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import fetch from "node-fetch";
import { GoogleAuth } from "google-auth-library";

// === CONFIGURATION ===
const PROJECT_ID = "sunlit-setup-470516-q3";
const LOCATION = "global";
// IMPORTANT: This is the Engine/App ID for your Search App from the Vertex AI Console.
const ENGINE_ID = "seal-deal-analyst_1758800878007"; 
const SERVING_CONFIG = `projects/${PROJECT_ID}/locations/${LOCATION}/collections/default_collection/engines/${ENGINE_ID}/servingConfigs/default_search`;

// === TYPE DEFINITIONS for the new API response ===
interface AnswerResult {
    answer?: {
        summary?: {
            summaryText?: string;
        };
        name: string; // The full answer resource name
    };
    session?: string; // The full session resource name
}

// === AUTH ===
const auth = new GoogleAuth({
  scopes: ["https://www.googleapis.com/auth/cloud-platform"],
});

// === PROXY FUNCTION (Using the correct :answer method) ===
export const converseWithAgent = onCall({ region: "asia-south1", cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "You must be logged in to chat.");
  }

  const { query, sessionId } = request.data;
  if (!query) {
    throw new HttpsError("invalid-argument", "A 'query' must be provided.");
  }

  try {
    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();
    const token = tokenResponse?.token;
    if (!token) {
      throw new Error("Failed to retrieve auth token.");
    }

    const answerUrl = `https://discoveryengine.googleapis.com/v1/${SERVING_CONFIG}:answer`;
        
    // The session path determines if we continue a conversation or start a new one.
    const sessionPath = `projects/${PROJECT_ID}/locations/${LOCATION}/collections/default_collection/engines/${ENGINE_ID}/sessions/${sessionId || "-"}`;

    const apiPayload = {
      query: { text: query },
      session: sessionPath,
      answerGenerationSpec: {
        // Specifies how the answer should be generated
        modelSpec: {
          modelVersion: "gemini-25-flash/answer_gen/v1", // Using the latest available model
        },
        promptSpec: {
          preamble: "You are a helpful AI assistant for venture capitalists named Agent Seal. Your goal is to provide concise, data-driven answers based on the provided search results.",
        },
        includeCitations: true,
      },
      relatedQuestionsSpec: {
        enable: true // Enables follow-up question suggestions
      }
    };

    const apiResponse = await fetch(answerUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(apiPayload),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      logger.error("Answer API Error:", { status: apiResponse.status, text: errorText });
      throw new Error(`Answer API failed with status ${apiResponse.status}`);
    }

    const result: AnswerResult = await apiResponse.json() as AnswerResult;
        
    const reply = result.answer?.summary?.summaryText || "I could not find a specific answer in the provided documents. Please try rephrasing your question.";
    const newSessionId = result.session?.split("/").pop() || sessionId || "";

    return {
      reply,
      sessionId: newSessionId,
    };
  } catch (err: any) {
    logger.error("Vertex AI Search proxy failed:", err);
    throw new HttpsError("internal", "An error occurred while communicating with the AI agent.");
  }
});

