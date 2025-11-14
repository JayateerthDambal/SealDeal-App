import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Deal, Analysis } from '@/types';
import { CheckCircle2, Clock, DollarSign, FolderKanban, TrendingUp, Zap } from 'lucide-react';

interface DashboardOverviewProps {
  deals: Deal[];
  analyses: (Analysis & { dealName: string })[];
}

export default function DashboardOverview({ deals, analyses }: DashboardOverviewProps) {
    const totalDeals = deals.length;
    const activeDeals = deals.filter(d => d.status === '2_Processing' || d.status === '1_AwaitingUpload').length;
    const completedAnalyses = analyses.length;
    
    const avgDealSize = completedAnalyses > 0
        ? analyses.reduce((sum, a) => sum + (a.metrics.arr.value || 0), 0) / completedAnalyses
        : 0;

    const strongCount = analyses.filter(a => a.investment_memo.investment_recommendation === 'Strong Candidate').length;
    const cautionCount = analyses.filter(a => a.investment_memo.investment_recommendation === 'Proceed with Caution').length;
    const passCount = analyses.filter(a => a.investment_memo.investment_recommendation === 'Pass').length;
    const successRate = completedAnalyses > 0 ? (strongCount / completedAnalyses) * 100 : 0;

    // --- NEW DYNAMIC INSIGHTS ---
    const dealsAboveAverage = analyses.filter(a => a.benchmarking_summary?.toLowerCase().includes('above')).length;
    const percentageAboveAverage = completedAnalyses > 0 ? (dealsAboveAverage / completedAnalyses) * 100 : 0;

  return (
    <div className="space-y-6">
        {/* Top Row Scorecards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Deals</CardTitle>
                  <FolderKanban className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalDeals}</div>
                  <p className="text-xs text-muted-foreground">All time in your portfolio</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Deals</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{activeDeals}</div>
                  <p className="text-xs text-muted-foreground">Currently in progress</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Completed Analyses</CardTitle>
                   <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                   <div className="text-2xl font-bold">{completedAnalyses}</div>
                   <p className="text-xs text-muted-foreground">Ready for review</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Deal Size (ARR)</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' }).format(avgDealSize)}</div>
                    <p className="text-xs text-muted-foreground">Across analyzed deals</p>
                </CardContent>
            </Card>
        </div>

        {/* Portfolio Health & Stakeholder Actions */}
        <div className="grid gap-6 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>Portfolio Health</CardTitle>
                    <CardDescription>Overall performance indicators across all deals</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-sm font-medium text-muted-foreground mb-2">Success Rate (by 'Strong' Recommendations)</div>
                    <div className="flex items-center gap-2">
                        <div className="w-full bg-secondary rounded-full h-2.5">
                            <div className="bg-green-500 h-2.5 rounded-full" style={{ width: `${successRate}%` }}></div>
                        </div>
                        <span className="font-bold text-lg">{successRate.toFixed(0)}%</span>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                        <div>
                            <p className="text-2xl font-bold text-green-400">{strongCount}</p>
                            <p className="text-xs text-muted-foreground">Strong</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-amber-400">{cautionCount}</p>
                            <p className="text-xs text-muted-foreground">Caution</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-red-400">{passCount}</p>
                            <p className="text-xs text-muted-foreground">Pass</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Stakeholder Actions</CardTitle>
                    <CardDescription>Items requiring immediate attention</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm p-3 bg-secondary rounded-lg">
                        <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-amber-400"/> Pending Reviews</span>
                        <span className="font-bold bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full">{activeDeals}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm p-3 bg-secondary rounded-lg">
                        <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-400"/> Ready for Decision</span>
                        <span className="font-bold bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">{completedAnalyses}</span>
                    </div>
                </CardContent>
            </Card>
        </div>
        
        {/* AI-Powered Insights */}
        <Card>
            <CardHeader>
                <CardTitle>AI-Powered Insights</CardTitle>
                <CardDescription>Key findings automatically generated from your portfolio data</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-3">
                <div className="flex items-start gap-3 p-4 rounded-lg bg-green-500/5">
                    <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-1" />
                    <div>
                        <h4 className="font-semibold">Strong Metrics</h4>
                        <p className="text-sm text-muted-foreground">
                            {percentageAboveAverage.toFixed(0)}% of deals show above-average performance vs. peers.
                        </p>
                    </div>
                </div>
                <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/5">
                    <TrendingUp className="h-5 w-5 text-amber-400 flex-shrink-0 mt-1" />
                    <div>
                        <h4 className="font-semibold">Market Trends</h4>
                        <p className="text-sm text-muted-foreground">SaaS valuations are trending down 12% from the previous quarter. (Illustrative)</p>
                    </div>
                </div>
                <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-500/5">
                    <Zap className="h-5 w-5 text-blue-400 flex-shrink-0 mt-1" />
                    <div>
                        <h4 className="font-semibold">Opportunities</h4>
                        <p className="text-sm text-muted-foreground">
                            {strongCount} {strongCount === 1 ? 'deal is' : 'deals are'} rated "Strong Candidate" and ready for accelerated diligence.
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>
  );
}

