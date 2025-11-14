import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/firebaseConfig';
import { collection, query, where, onSnapshot, collectionGroup, QueryDocumentSnapshot, DocumentData } from 'firebase/firestore'; // Import Firestore types
import { Deal, Analysis } from '@/types'; // Ensure these import UPDATED types
import { Loader2, LayoutDashboard, BarChart2, FolderKanban, Mic } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import DashboardOverview from '@/components/dashboard/DashboardOverview';
import DashboardAnalytics from '@/components/dashboard/DashboardAnalytics';
import DealsView from '@/components/dashboard/DealsView';

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'deals'>('overview');

  useEffect(() => {
    const hasSeenToast = sessionStorage.getItem('hasSeenFeatureToast');
    if (!hasSeenToast) {
        const timer = setTimeout(() => {
            toast({
                title: (
                    <div className="flex items-center">
                        <Mic className="h-5 w-5 mr-2 text-primary" />
                        <span>Feature Preview</span>
                    </div>
                ),
                description: "A.I Voice Assist ,Audio Transcription and Analysis features are coming soon!",
                duration: 5000,
            });
            sessionStorage.setItem('hasSeenFeatureToast', 'true');
        }, 1500);

        return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (!user) {
        setLoading(false); // Stop loading if no user
        return;
    }
    setLoading(true); // Set loading true when starting fetch

    // Fetch Deals
    const dealsQuery = query(collection(db, 'deals'), where('ownerId', '==', user.uid));
    const unsubscribeDeals = onSnapshot(dealsQuery, (snapshot) => {
      const dealsData = snapshot.docs.map(doc => {
          const data = doc.data();
          const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(); // Safely convert timestamp
          // Explicitly map to Deal type, providing defaults for optional fields if needed
          return {
              id: doc.id,
              dealName: data.dealName || "Unnamed Deal",
              status: data.status || 'Unknown', // Add a default or handle unknown status
              ownerId: data.ownerId,
              createdAt: createdAt,
              latestAnalysisId: data.latestAnalysisId,
              analyzedAt: data.analyzedAt?.toDate ? data.analyzedAt.toDate() : undefined,
              lastError: data.lastError,
              errorTimestamp: data.errorTimestamp?.toDate ? data.errorTimestamp.toDate() : undefined,
              chunksGenerated: data.chunksGenerated,
              chunksTimestamp: data.chunksTimestamp?.toDate ? data.chunksTimestamp.toDate() : undefined,
              analysisStartedAt: data.analysisStartedAt?.toDate ? data.analysisStartedAt.toDate() : undefined,
          } as Deal;
      });
      setDeals(dealsData);
    }, (error) => {
        console.error("Error fetching deals:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not load deals." });
        setLoading(false); // Stop loading on error
    });

    // Fetch Analyses using collectionGroup
    const analysesQuery = query(collectionGroup(db, 'analysis'), where('createdBy', '==', user.uid));
    const unsubscribeAnalyses = onSnapshot(analysesQuery, (snapshot) => {
      const analysesData = snapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
          const data = doc.data();
          const analyzedAt = data.analyzedAt?.toDate ? data.analyzedAt.toDate() : new Date(); // Safely convert timestamp

          // FIX: Explicitly construct the Analysis object to satisfy the type checker
          const analysisEntry: Analysis = {
              // id: doc.id, // Usually the doc ID is not stored within the data itself
              dealId: data.dealId || "", // Ensure required fields have defaults
              analyzedAt: analyzedAt,
              sourceFiles: data.sourceFiles || [],
              metrics: data.metrics || { // Provide default structure for metrics
                  arr: { value: null, source_quote: null, notes: null },
                  mrr: { value: null, source_quote: null, notes: null },
                  cac: { value: null, source_quote: null, notes: null },
                  ltv: { value: null, source_quote: null, notes: null },
                  ltv_cac_ratio: { value: null, source_quote: null, notes: null },
                  gross_margin: { value: null, source_quote: null, notes: null },
              },
              swot_analysis: data.swot_analysis || { strengths: [], weaknesses: [], opportunities: [], threats: [] },
              risk_flags: data.risk_flags || [],
              benchmarking_summary: data.benchmarking_summary || "",
              benchmarking_details: data.benchmarking_details || { performance_vs_peers: [], areas_for_improvement: [], strategic_recommendations: [] },
              investment_memo: data.investment_memo || { executive_summary: "", growth_potential: "", investment_recommendation: "Pass" }, // Default recommend
              historical_metrics: data.historical_metrics || [],
              valuation_projection: data.valuation_projection || { projection_text: "", confidence: "Low", reasoning: ""},
              consistency_notes: data.consistency_notes || "", // Ensure correct type (string based on types.ts)
              version: data.version, // Optional
              analysisMethod: data.analysisMethod, // Optional
              createdBy: data.createdBy, // Optional but likely present
          };
          return analysisEntry;
      });
      setAnalyses(analysesData);
      setLoading(false); // Set loading false after both fetches attempt (or complete/error)
    }, (error) => {
        console.error("Error fetching analyses:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not load analyses." });
        setLoading(false); // Stop loading on error
    });

    // Cleanup function
    return () => {
      unsubscribeDeals();
      unsubscribeAnalyses();
    };
  }, [user, toast]); // Added toast to dependency array
  
  // Combine analysis with deal name
  const enrichedAnalyses = useMemo(() => {
    return analyses.map(analysis => {
      const deal = deals.find(d => d.id === analysis.dealId);
      // Ensure analysis has an id property if components expect it
      return { ...analysis, id: analysis.dealId + '-analysis', dealName: deal ? deal.dealName : 'Unknown Deal' };
    });
  }, [analyses, deals]);

  if (loading && deals.length === 0 && analyses.length === 0) { // More specific loading check
    return <div className="flex h-screen -mt-20 w-full items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'analytics':
        // Pass enrichedAnalyses which now includes dealName
        return <DashboardAnalytics analyses={enrichedAnalyses} />;
      case 'deals':
        return <DealsView deals={deals} />;
      case 'overview':
      default:
         // Pass enrichedAnalyses which now includes dealName
        return <DashboardOverview deals={deals} analyses={enrichedAnalyses} />;
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">Investment Dashboard</h1>
          <p className="text-muted-foreground mt-2 text-lg">Welcome back, {user?.email?.split('@')[0] || 'Analyst'}. Here's your portfolio intelligence overview.</p>
      </div>
      
      {/* Tab Navigation */}
      <div className="border-b border-primary/10">
        <nav className="-mb-px flex space-x-8 overflow-x-auto" aria-label="Tabs">
          <button onClick={() => setActiveTab('overview')} className={`whitespace-nowrap flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${activeTab === 'overview' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-primary hover:border-primary/30'}`}>
            <LayoutDashboard className="mr-2 h-5 w-5"/> Overview
          </button>
          <button onClick={() => setActiveTab('analytics')} className={`whitespace-nowrap flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${activeTab === 'analytics' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-primary hover:border-primary/30'}`}>
            <BarChart2 className="mr-2 h-5 w-5"/> Analytics
          </button>
           <button onClick={() => setActiveTab('deals')} className={`whitespace-nowrap flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${activeTab === 'deals' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-primary hover:border-primary/30'}`}>
            <FolderKanban className="mr-2 h-5 w-5"/> Deals
          </button>
        </nav>
      </div>

      {/* Render Active Tab Content */}
      <div>{renderTabContent()}</div>
    </div>
  );
}

