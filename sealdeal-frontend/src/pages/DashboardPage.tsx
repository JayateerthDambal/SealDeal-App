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
    if (!user) return;
    setLoading(true); // Set loading true when starting fetch

    const dealsQuery = query(collection(db, 'deals'), where('ownerId', '==', user.uid));
    const unsubscribeDeals = onSnapshot(dealsQuery, (snapshot) => {
      const dealsData = snapshot.docs.map(doc => {
          const data = doc.data();
          // Safely convert timestamp
          const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
          return { id: doc.id, ...data, createdAt } as Deal;
      });
      setDeals(dealsData);
      // Only set loading false if both listeners have potentially run
      // A more robust approach might use Promise.all if fetching once
    }, (error) => {
        console.error("Error fetching deals:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not load deals." });
        setLoading(false);
    });

    // FIX: Fetch analysis data correctly, ensuring all fields are included for the type cast
    const analysesQuery = query(collectionGroup(db, 'analysis'), where('createdBy', '==', user.uid));
    const unsubscribeAnalyses = onSnapshot(analysesQuery, (snapshot) => {
      const analysesData = snapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
          const data = doc.data();
           // Safely convert timestamp
          const analyzedAt = data.analyzedAt?.toDate ? data.analyzedAt.toDate() : new Date();
          // Perform a more robust cast or mapping
          // Ensure the data structure fetched matches the Analysis type
          return {
              id: doc.id, // Add id if needed, though it might not be in the Firestore data itself
              dealId: data.dealId,
              analyzedAt: analyzedAt,
              sourceFiles: data.sourceFiles || [],
              metrics: data.metrics || {}, // Provide defaults if necessary
              swot_analysis: data.swot_analysis || {},
              risk_flags: data.risk_flags || [],
              benchmarking_summary: data.benchmarking_summary || "",
              benchmarking_details: data.benchmarking_details || {},
              investment_memo: data.investment_memo || {},
              historical_metrics: data.historical_metrics || [],
              valuation_projection: data.valuation_projection || {},
              consistency_notes: data.consistency_notes || "",
              version: data.version,
              analysisMethod: data.analysisMethod,
              createdBy: data.createdBy,
          } as Analysis; // Cast after ensuring structure
      });
      setAnalyses(analysesData);
      setLoading(false); // Set loading false after analyses are fetched
    }, (error) => {
        console.error("Error fetching analyses:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not load analyses." });
        setLoading(false);
    });

    return () => {
      unsubscribeDeals();
      unsubscribeAnalyses();
    };
  }, [user, toast]); // Added toast to dependency array
  
  // Enriched analyses remains the same, assuming Analysis type is correct now
  const enrichedAnalyses = useMemo(() => {
    return analyses.map(analysis => {
      const deal = deals.find(d => d.id === analysis.dealId);
      return { ...analysis, dealName: deal ? deal.dealName : 'Unknown Deal' };
    });
  }, [analyses, deals]);

  if (loading) {
    return <div className="flex h-screen -mt-20 w-full items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'analytics':
        return <DashboardAnalytics analyses={enrichedAnalyses} />;
      case 'deals':
        return <DealsView deals={deals} />;
      case 'overview':
      default:
        return <DashboardOverview deals={deals} analyses={enrichedAnalyses} />;
    }
  };

  return (
    // FIX: Reduced padding e.g., from p-4 md:p-6 lg:p-8 to p-4 md:p-5
    <div className="space-y-6 p-4 md:p-5 max-w-7xl mx-auto">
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
