import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/firebaseConfig';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Deal, ComparisonData, ComparisonInsights } from '@/types';
import { Button } from '@/components/ui/Button';
import { getComparisonData, generateComparisonInsights } from '@/firebase/functions';
import { Loader2, Scale, ExternalLink } from 'lucide-react';
import MultiSelectDropdown from '@/components/ui/MultiSelectDropdown';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import ComparisonCharts from '@/components/compare/ComparisonCharts';
import ComparisonInsightsComponent from '@/components/compare/ComparisonInsights';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

// Helper to format large numbers
const formatCurrency = (value: number | null | undefined) => {
  if (value === null || value === undefined) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
};

export default function ComparePage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [allDeals, setAllDeals] = useState<Deal[]>([]);
    const [selectedDealIds, setSelectedDealIds] = useState<string[]>([]);
    const [comparisonData, setComparisonData] = useState<ComparisonData[] | null>(null);
    const [aiInsights, setAiInsights] = useState<ComparisonInsights | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingInsights, setIsLoadingInsights] = useState(false);
    const [insightsError, setInsightsError] = useState<string | null>(null);
    const [isFetchingDeals, setIsFetchingDeals] = useState(true);

    // Fetch all *analyzed* deals for the dropdown selector
    useEffect(() => {
        if (!user) return;
        const dealsQuery = query(
            collection(db, 'deals'),
            where('ownerId', '==', user.uid),
            where('status', '==', '5_Analyzed')
        );

        const unsubscribe = onSnapshot(dealsQuery, (snapshot) => {
            const dealsData = snapshot.docs.map(doc => {
                 const data = doc.data();
                 return {
                    id: doc.id,
                    ...data,
                    createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
                 } as Deal;
            });
            setAllDeals(dealsData);
            setIsFetchingDeals(false);
        });

        return () => unsubscribe();
    }, [user]);

    // Main compare function
    const handleCompare = async () => {
        if (selectedDealIds.length < 2) {
            toast({
                variant: "destructive",
                title: "Selection Error",
                description: "Please select at least two deals to compare.",
            });
            return;
        }
        setIsLoading(true);
        setIsLoadingInsights(true);
        setComparisonData(null);
        setAiInsights(null);
        setInsightsError(null);

        try {
            // 1. Fetch the raw comparison data (your existing function)
            const result = await getComparisonData({ dealIds: selectedDealIds });
            const fetchedData = result.data.data; // Access the nested data
            setComparisonData(fetchedData);

            // 2. Asynchronously call the new AI insights function
            generateComparisonInsights({ comparisonData: fetchedData })
                .then(aiResult => {
                    if (aiResult.data.success) {
                        setAiInsights(aiResult.data.insights);
                    } else {
                        throw new Error(aiResult.data.error || "AI insights failed to generate.");
                    }
                })
                .catch(err => {
                    console.error("Failed to get AI insights:", err);
                    setInsightsError(err.message || "An unknown error occurred.");
                })
                .finally(() => {
                    setIsLoadingInsights(false);
                });

        } catch (error: any) {
            console.error("Failed to get comparison data:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: `Failed to fetch deal data: ${error.message}`,
            });
            setIsLoadingInsights(false);
        } finally {
            setIsLoading(false);
        }
    };

    const dealOptions = allDeals.map(deal => ({ value: deal.id, label: deal.dealName }));

    const getBadgeVariant = (recommendation: string): "default" | "destructive" | "outline" | "secondary" => {
        if (recommendation === 'Strong Candidate') return 'default';
        if (recommendation === 'Pass') return 'destructive';
        return 'secondary';
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">Compare Deals</h1>
                <p className="text-muted-foreground mt-2 text-lg">
                    Select multiple deals to generate charts and AI-powered insights.
                </p>
            </div>

            {/* Selection Bar */}
            <div className="flex flex-col md:flex-row gap-4 items-center p-4 bg-card/50 rounded-lg border">
                <div className="flex-grow w-full">
                    <MultiSelectDropdown
                        options={dealOptions}
                        selectedValues={selectedDealIds}
                        onChange={setSelectedDealIds}
                        placeholder="Select deals to compare..."
                        disabled={isFetchingDeals}
                    />
                </div>
                <Button 
                  onClick={handleCompare} 
                  disabled={isLoading || isFetchingDeals || selectedDealIds.length < 2} 
                  className="w-full md:w-auto"
                >
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Scale className="mr-2 h-4 w-4" />}
                    Compare ({selectedDealIds.length})
                </Button>
            </div>

            {/* Results Area */}
            {isLoading && (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            )}

            {!isLoading && comparisonData && (
                <div className="space-y-6">
                    
                    {/* 1. AI Insights Card */}
                    <ComparisonInsightsComponent 
                        insights={aiInsights}
                        isLoading={isLoadingInsights}
                        error={insightsError}
                    />

                    {/* 2. Comparative Charts */}
                    <ComparisonCharts data={comparisonData} />

                    {/* 3. Side-by-Side Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        {comparisonData.map((item) => (
                            <div 
                                key={item.dealId} 
                                className={`col-span-12 ${
                                    comparisonData.length === 2 ? 'md:col-span-6' : 
                                    comparisonData.length === 3 ? 'md:col-span-4' : 'md:col-span-3'
                                }`}
                            >
                                <Card className="h-full flex flex-col">
                                    <CardHeader>
                                        <CardTitle className="flex justify-between items-center">
                                            {item.dealName}
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                onClick={() => navigate(`/deal/${item.dealId}`)}
                                            >
                                                View Deal <ExternalLink className="h-4 w-4 ml-2" />
                                            </Button>
                                        </CardTitle>
                                        {item.analysis?.investment_memo?.investment_recommendation && (
                                            <Badge 
                                                variant={getBadgeVariant(item.analysis.investment_memo.investment_recommendation)}
                                                className="w-fit"
                                            >
                                                {item.analysis.investment_memo.investment_recommendation}
                                            </Badge>
                                        )}
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold text-sm">Key Metrics</h4>
                                            <ul className="text-sm text-muted-foreground list-none space-y-1 mt-2">
                                                <li><strong>ARR:</strong> {formatCurrency(item.analysis?.metrics.arr.value)}</li>
                                                <li><strong>LTV/CAC:</strong> {item.analysis?.metrics.ltv_cac_ratio.value?.toFixed(1) ?? 'N/A'}x</li>
                                                <li><strong>Margin:</strong> {((item.analysis?.metrics.gross_margin.value ?? 0) * 100).toFixed(0)}%</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-sm">Executive Summary</h4>
                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-3">
                                                {item.analysis?.investment_memo.executive_summary || 'N/A'}
                                            </p>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-sm">Key Strengths</h4>
                                            <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1 mt-1">
                                                {item.analysis?.swot_analysis.strengths.slice(0, 3).map((s, i) => <li key={i} className="line-clamp-2">{s}</li>)}
                                                {item.analysis?.swot_analysis.strengths.length === 0 && <li>N/A</li>}
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-sm text-destructive/90">Key Risks</h4>
                                            <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1 mt-1">
                                                {item.analysis?.risk_flags.slice(0, 3).map((r, i) => <li key={i} className="line-clamp-2">{r}</li>)}
                                                {item.analysis?.risk_flags.length === 0 && <li>N/A</li>}
                                            </ul>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {!isLoading && !comparisonData && (
                 <div className="text-center py-16 text-muted-foreground">
                    <Scale className="h-12 w-12 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold">Compare Your Deals</h3>
                    <p>Select two or more deals from the dropdown above and click "Compare" to start.</p>
                </div>
            )}
        </div>
    );
}