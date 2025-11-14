// NEW: Define the structure for a user's profile data
export interface UserProfile {
    uid: string;
    email: string;
    role: 'analyst' | 'partner' | 'admin' | 'benchmarking_admin';
}

export interface Deal {
  id: string;
  dealName: string;
  // FIX: Add the new status codes used by the backend
  status: '1_AwaitingUpload' | '2_Processing' | '3_ProcessingComplete' | '4_Analyzing' | '5_Analyzed' | 'Error_Processing_Failed' | 'Error_Analysis_Failed';
  ownerId: string;
  createdAt: Date; // Keep as Date if consistently converted after fetching
  latestAnalysisId?: string; // Add optional field if used
  analyzedAt?: Date; // Add optional field if used
  lastError?: string; // Add optional field
  errorTimestamp?: Date; // Add optional field
  chunksGenerated?: number; // Add optional field
  chunksTimestamp?: Date; // Add optional field
  analysisStartedAt?: Date; // Add optional field
  tags?: string[]; // field for tags
  contactName?: string | null; // Add optional field
  contactEmail?: string | null; // Add optional field
}

export interface Metric {
  value: number | null;
  source_quote: string | null;
  notes: string | null;
}

export interface InvestmentMemo {
  executive_summary: string;
  growth_potential: string;
  investment_recommendation: 'Strong Candidate' | 'Proceed with Caution' | 'Further Diligence Required' | 'Pass';
}

export interface SWOTAnalysis {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface BenchmarkingDetails {
    performance_vs_peers: string[];
    areas_for_improvement: string[];
    strategic_recommendations: string[];
}

export interface HistoricalMetric {
    year: string;
    arr: number | null;
    cac: number | null;
    ltv_cac_ratio: number | null;
}

export interface ValuationProjection {
    projection_text: string;
    confidence: 'High' | 'Medium' | 'Low';
    reasoning: string;
}


export interface Analysis {
  // id: string; // ID might come from the document ref, not always stored in data
  dealId: string;
  analyzedAt: any; // Use 'any' or Firestore Timestamp type if directly using it
  sourceFiles: string[];
  metrics: {
    arr: Metric;
    mrr: Metric;
    cac: Metric;
    ltv: Metric;
    ltv_cac_ratio: Metric;
    gross_margin: Metric;
  };
  swot_analysis: SWOTAnalysis;
  risk_flags: string[];
  benchmarking_summary: string;
  benchmarking_details: BenchmarkingDetails;
  investment_memo: InvestmentMemo;
  historical_metrics: HistoricalMetric[];
  valuation_projection: ValuationProjection;
  consistency_notes: string; // Changed from array based on Firestore data
  version?: string; // Add optional field
  analysisMethod?: "DIRECT" | "RAG"; // Add optional field
  createdBy?: string; // Add optional field
}


export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string; // Changed from content
  timestamp?: any; // Use 'any' or Firestore Timestamp type
  sql?: string; // Optional field for assistant messages
  content: string; // Retain content for compatibility
  result?: any; // Optional field for assistant messages (can be string or object)
  formatted?: string; // Optional field for assistant messages
}

// Interface for Firebase function calls if needed
export interface StartAnalysisPayload {
    dealId: string;
    forceRAG?: boolean; // Make forceRAG optional or remove if not needed by frontend caller type
}

export interface StartProcessingPayload {
    dealId: string;
}

// --- NEW TYPES for Market Intelligence Feed ---
export interface Article {
  topic: string;
  title: string;
  url: string;
  summary: string;
  source: string; // The domain of the URL
  publishedTime?: string; // e.g., "3 days ago"
}

export interface MarketFeedData {
  success: boolean;
  articles: Article[];
  topics: string[];
  error?: string;
}

// --- NEW TYPES for Comparison Feature ---

// This defines the data structure for the AI-generated insights
export interface ComparisonInsights {
  relativeStrengths: string;
  comparativeRisks: string;
  finalRecommendation: string;
}

// This defines the structure of the data fetched for comparison
// (This was previously in your ComparePage.tsx, now moved here)
export interface ComparisonData {
  dealId: string;
  dealName: string;
  analysis: Analysis | null;
}
