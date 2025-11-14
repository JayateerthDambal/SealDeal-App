import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot, collection, query, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Deal, Analysis, StartAnalysisPayload, StartProcessingPayload } from '../types';
import DocumentManager from '../components/deals/DocumentManager';
import AnalysisResultView from '../components/deals/AnalysisResultView';
import { Button } from '../components/ui/Button';
import { Loader2, FileText, BarChart2, Zap, Download, ArrowLeft } from 'lucide-react';
import { startComprehensiveAnalysis, startDocumentProcessing } from '../firebase/functions';
import { useToast } from '../hooks/use-toast';
import MetricsBar from '../components/deals/MetricsBar';
import AnalysisReport from '../components/deals/AnalysisReport';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { AnalysisHistoryTimeline } from '../components/deals/AnalysisHistoryTimeline';
import DealContactCard from '../components/deals/DealContactCard';

const getStatusBadge = (status: Deal['status']) => {
    switch (status) {
        case '1_AwaitingUpload':
          return <span className="bg-blue-500/10 text-blue-400 text-xs font-medium me-2 px-2.5 py-0.5 rounded-full">Awaiting Upload</span>;
        case '2_Processing':
          return <span className="bg-purple-500/10 text-purple-400 text-xs font-medium me-2 px-2.5 py-0.5 rounded-full flex items-center"><Loader2 className="h-3 w-3 mr-1 animate-spin"/>Processing Docs</span>;
        case '3_ProcessingComplete':
            return <span className="bg-indigo-500/10 text-indigo-400 text-xs font-medium me-2 px-2.5 py-0.5 rounded-full">Processing Complete</span>;
        case '4_Analyzing':
             return <span className="bg-amber-500/10 text-amber-400 text-xs font-medium me-2 px-2.5 py-0.5 rounded-full flex items-center"><Loader2 className="h-3 w-3 mr-1 animate-spin"/>Analyzing</span>;
        case '5_Analyzed':
          return <span className="bg-green-500/10 text-green-400 text-xs font-medium me-2 px-2.5 py-0.5 rounded-full">Analyzed</span>;
        case 'Error_Analysis_Failed':
        case 'Error_Processing_Failed':
          return <span className="bg-destructive/10 text-destructive text-xs font-medium me-2 px-2.5 py-0.5 rounded-full">Error</span>;
        default:
          const unknownStatus: string = status;
          return <span className="bg-gray-500/10 text-gray-400 text-xs font-medium me-2 px-2.5 py-0.5 rounded-full">Unknown: {unknownStatus}</span>;
    }
};

export default function DealAnalysisPage() {
  const { dealId } = useParams<{ dealId: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'documents' | 'analysis'>('documents');
  const reportRef = useRef<HTMLDivElement>(null);
  const prevStatusRef = useRef<Deal['status']>();
  const [allAnalyses, setAllAnalyses] = useState<(Analysis & { id: string })[]>([]);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);

  const selectedAnalysis = useMemo(() => {
    if (!selectedAnalysisId || allAnalyses.length === 0) {
      return null;
    }
    return allAnalyses.find(a => a.id === selectedAnalysisId) || null;
  }, [selectedAnalysisId, allAnalyses]);

  useEffect(() => {
    if (!dealId) {
        setError("No deal ID provided.");
        setLoading(false);
        return;
    }

    const dealRef = doc(db, 'deals', dealId);
    const unsubscribeDeal = onSnapshot(dealRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data();
        const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
        const dealData = { id: docSnapshot.id, ...data, createdAt } as Deal;

        if (prevStatusRef.current !== '5_Analyzed' && dealData.status === '5_Analyzed') {
            setActiveTab('analysis');
        }
        setDeal(dealData);
        prevStatusRef.current = dealData.status;
      } else {
        setError("Deal not found.");
      }
      setLoading(false);
    }, (err) => {
        console.error("Error fetching deal:", err);
        setError("Failed to load deal data.");
        setLoading(false);
    });

    const analysisColRef = collection(db, 'deals', dealId, 'analysis');
    const q = query(analysisColRef, orderBy('analyzedAt', 'desc')); 

    const unsubscribeAnalysis = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
            const analysesData = snapshot.docs.map((doc) => {
                const data = doc.data();
                const analyzedAtDate = data.analyzedAt?.toDate ? data.analyzedAt.toDate() : new Date();
                return { 
                    id: doc.id,
                    ...data, 
                    analyzedAt: analyzedAtDate 
                } as (Analysis & { id: string });
            });
            setAllAnalyses(analysesData); 

            if (!selectedAnalysisId || !analysesData.find(a => a.id === selectedAnalysisId)) {
                setSelectedAnalysisId(analysesData[0]?.id || null);
            }
        } else {
            setAllAnalyses([]);
            setSelectedAnalysisId(null);
        }
    }, (err) => {
        console.error("Error fetching analysis collection:", err);
    });

    return () => {
        unsubscribeDeal();
        unsubscribeAnalysis();
    };
  }, [dealId, selectedAnalysisId]);

  const handleStartProcessing = async () => {
    if (!dealId) return;
    setIsProcessing(true);
    try {
      const payload: StartProcessingPayload = { dealId };
      await startDocumentProcessing(payload); 
      toast({
        title: "Processing Started",
        description: "Documents are now being processed. Status will update.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error Starting Processing",
        description: err.message || "Failed to start document processing.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRunAnalysis = async () => {
    if (!dealId) return;
    setIsAnalyzing(true);
    try {
       const payload: StartAnalysisPayload = { dealId }; 
      await startComprehensiveAnalysis(payload); 
      toast({
        title: "Analysis Started",
        description: "A new analysis is running. The history will update.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error Starting Analysis",
        description: err.message || "Failed to start analysis.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExportPDF = async () => {
    if (!reportRef.current) {
        toast({ variant: "destructive", title: "Export Failed", description: "Could not find report content."});
        return;
    }
    setIsExporting(true);
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
        const canvas = await html2canvas(reportRef.current, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4', true);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgProps= pdf.getImageProperties(imgData);
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
        let heightLeft = pdfHeight;
        let position = 0;
        const pageMargin = 10;
        const usablePdfHeight = pdf.internal.pageSize.getHeight() - 2 * pageMargin;

        pdf.addImage(imgData, 'PNG', pageMargin, position + pageMargin, pdfWidth - 2*pageMargin, pdfHeight);
        heightLeft -= usablePdfHeight;

        while (heightLeft >= 0) {
          position = heightLeft - pdfHeight + pageMargin;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', pageMargin, position, pdfWidth - 2*pageMargin , pdfHeight);
          heightLeft -= usablePdfHeight;
        }
        
        pdf.save(`${deal?.dealName || 'deal'}_analysis_report.pdf`);
    } catch (error) {
        console.error("Failed to export PDF", error);
        toast({
            variant: "destructive",
            title: "Export Failed",
            description: "Could not generate the PDF report.",
        });
    } finally {
        setIsExporting(false);
    }
  };

  if (loading) { 
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    ); 
  }
  
  if (error) { 
    return (
      <div className="text-center py-16 text-destructive">
        {error}
      </div>
    ); 
  }
  
  if (!deal) { 
    return (
      <div className="text-center py-16">
        Deal could not be loaded.
      </div>
    ); 
  }

  const isAnalyzed = allAnalyses.length > 0; 
  const canStartProcessing = deal.status === '1_AwaitingUpload';
  const canStartAnalysis = deal.status === '3_ProcessingComplete' || isAnalyzed;

  const reportToExport = selectedAnalysis ? (
     <AnalysisReport ref={reportRef} deal={deal} analysis={selectedAnalysis} />
  ) : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Main Container - Max Width and Centered */}
      <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => navigate('/app/dashboard')} 
          className="text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">
              {deal.dealName}
            </h1>
            <div className="flex items-center gap-2">
              {getStatusBadge(deal.status)}
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {isAnalyzed && selectedAnalysis && (
              <Button onClick={handleExportPDF} variant="outline" disabled={isExporting}>
                {isExporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export PDF
              </Button>
            )}
            
            <Button 
              onClick={handleStartProcessing} 
              disabled={isProcessing || !canStartProcessing || deal.status === '2_Processing'}
              className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:opacity-90 disabled:opacity-50"
            >
              {isProcessing || deal.status === '2_Processing' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Zap className="mr-2 h-4 w-4" />
              )}
              Start Processing
            </Button>
            
            <Button 
              onClick={handleRunAnalysis} 
              disabled={isAnalyzing || !canStartAnalysis || deal.status === '4_Analyzing'}
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:opacity-90 disabled:opacity-50"
            >
              {isAnalyzing || deal.status === '4_Analyzing' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Zap className="mr-2 h-4 w-4" />
              )}
              {isAnalyzed ? 'Re-run Analysis' : 'Run Analysis'} 
            </Button>
          </div>
        </div>

        {/* Metrics Bar */}
        {isAnalyzed && selectedAnalysis && (
          <MetricsBar metrics={selectedAnalysis.metrics} />
        )}

        {/* Tabs Navigation */}
        <div className="border-b border-border">
          <nav className="-mb-px flex space-x-8" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('documents')}
              className={`whitespace-nowrap flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'documents' 
                  ? 'border-primary text-primary' 
                  : 'border-transparent text-muted-foreground hover:text-primary hover:border-primary/30'
              }`}
            >
              <FileText className="mr-2 h-5 w-5"/> 
              Documents
            </button>
            
            {isAnalyzed && (
              <button
                onClick={() => setActiveTab('analysis')}
                className={`whitespace-nowrap flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'analysis' 
                    ? 'border-primary text-primary' 
                    : 'border-transparent text-muted-foreground hover:text-primary hover:border-primary/30'
                }`}
              >
                <BarChart2 className="mr-2 h-5 w-5"/> 
                Analysis Results
              </button>
            )}
          </nav>
        </div>

        {/* Tab Content */}
        <div>
          {/* Documents Tab */}
          {activeTab === 'documents' && dealId && (
            <DocumentManager dealId={dealId} />
          )}
          
          {/* Analysis Tab with Sidebar */}
          {activeTab === 'analysis' && isAnalyzed && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Main Content Area - Takes 8 columns */}
              <div className="lg:col-span-8">
                {selectedAnalysis ? (
                  <AnalysisResultView analysis={selectedAnalysis} />
                ) : (
                  <div className="text-center py-16 text-muted-foreground">
                    No analysis found or selected.
                  </div>
                )}
              </div>
              
              {/* Sidebar Area - Takes 4 columns */}
              <div className="lg:col-span-4 space-y-6">
                {/* Contact Card */}
                {deal && <DealContactCard deal={deal} />} 
                
                {/* Analysis History Timeline */}
                <AnalysisHistoryTimeline 
                  analyses={allAnalyses}
                  currentAnalysisId={selectedAnalysisId}
                  onSelectAnalysis={setSelectedAnalysisId}
                />
              </div>
            </div>
          )}

          {/* No Analysis Yet Message */}
          {activeTab === 'analysis' && !isAnalyzed && (
            <div className="text-center py-16 text-muted-foreground">
              <BarChart2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">No Analysis Yet</h3>
              <p>Analysis has not been run for this deal yet.</p>
            </div>
          )}
        </div>
        
        {/* Hidden Report for PDF Export */}
        <div className="absolute -left-[9999px] top-0 opacity-0 pointer-events-none w-[1200px]">
          {deal && reportToExport}
        </div>
      </div>
    </div>
  );
}