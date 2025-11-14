import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth } from '../firebaseConfig'; // Import auth
//import { ComparisonData } from '../pages/ComparePage';
import type { MarketFeedData, ComparisonInsights,  ComparisonData   } from '../types';

const functions = getFunctions(app, 'asia-south1');
const region = 'asia-south1';
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;


// --- Standard Functions ---
export const createDeal = httpsCallable<{ dealName: string }, { dealId: string }>(functions, 'createDeal');
export const startComprehensiveAnalysis = httpsCallable<{ dealId: string }, { success: boolean }>(functions, 'startComprehensiveAnalysis');
export const startDocumentProcessing = httpsCallable<{ dealId: string }, { success: boolean }>(functions, 'startDocumentProcessing');
// --- NEW COMPARISON DATA FUNCTION ---
export const getComparisonData = httpsCallable<
    { dealIds: string[] },
    { success: boolean; data: ComparisonData[]; error?: string }
>(functions, 'getComparisonData');

// --- NEW COMPARISON INSIGHTS FUNCTION ---
export const generateComparisonInsights = httpsCallable<
    { comparisonData: ComparisonData[] },
    { success: boolean; insights: ComparisonInsights | null; error?: string }
>(functions, 'generateComparisonInsights');

// --- Chat Agent Function (NEW FETCH IMPLEMENTATION) ---
export const chatWithAgent = async ({ sessionId, message }: { sessionId: string, message: string }): Promise<{ formatted: string, sql: string }> => {
    const user = auth.currentUser;
    if (!user) {
        throw new Error("Authentication is required to chat with the agent.");
    }

    const token = await user.getIdToken();
    // The URL is constructed from your project config and function name.
    // The endpoint is /chat, as defined in your Express app.
    const url = `https://${region}-${projectId}.cloudfunctions.net/chatAgent/chat`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ sessionId, message })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'An unknown error occurred.' }));
        throw new Error(errorData.error || `Request failed with status ${response.status}`);
    }

    return await response.json();
};

// --- Admin Functions ---
export const setUserRole = httpsCallable<{ targetUid: string, newRole: string }, { message: string }>(functions, 'setUserRole');
export const addBenchmarkData = httpsCallable<{ industry: string, stage: string, arr: number }>(functions, 'addBenchmarkData');

// Add this to the end of your file, with your other function exports
export const enqueueBulkActions = httpsCallable<
  { dealIds: string[]; action: 'process' | 'analyze' }, 
  { success: boolean, enqueued: number }
>(functions, 'enqueueBulkActions');

// --- NEW MARKET INTELLIGENCE FUNCTION (WITH TIMEOUT) ---
export const getMarketIntelligenceFeed = httpsCallable<
    { dealId?: string },
    MarketFeedData
>(
  functions, 
  'getMarketIntelligenceFeed', 
  { timeout: 180000 } // <-- SET THE 3-MINUTE TIMEOUT HERE
);

export const updateDealTags = httpsCallable<
    { dealId: string; tags: string[] },
    { success: boolean; tags: string[] }
>(functions, 'updateDealTags');