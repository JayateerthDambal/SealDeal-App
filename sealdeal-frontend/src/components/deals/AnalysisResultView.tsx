import { useState } from 'react';
import { Analysis } from '@/types';
import MemoSection from './MemoSection';
import HighlightsCard from './HighlightsCard';
import DetailedAnalysisCard from './DetailedAnalysisCard';
import SWOTAnalysisCard from './SWOTAnalysisCard';
import HistoricalTrendChart from './HistoricalTrendChart';
import { ValuationCard } from './ValuationCard';
import { ConsistencyCheckCard } from './ConsistencyCheckCard';
import BenchmarkView from './BenchmarkView';
import { Button } from '@/components/ui/Button';
import { List, Table, BarChartHorizontal } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'; // Import Card components

interface AnalysisResultViewProps {
  analysis: Analysis;
}

export default function AnalysisResultView({ analysis }: AnalysisResultViewProps) {
  const [viewMode, setViewMode] = useState<'summary' | 'benchmark' | 'detailed'>('summary');

  return (
    <div className="space-y-6">
      {/* View Mode Toggle */}
      <div className="flex justify-end">
        <div className="inline-flex rounded-md shadow-sm bg-card p-1">
          <Button
            variant={viewMode === 'summary' ? 'secondary' : 'ghost'}
            onClick={() => setViewMode('summary')}
            className="rounded-md"
          >
            <List className="h-4 w-4 mr-2"/>
            Summary
          </Button>
          <Button
            variant={viewMode === 'benchmark' ? 'secondary' : 'ghost'}
            onClick={() => setViewMode('benchmark')}
            className="rounded-md"
          >
            <BarChartHorizontal className="h-4 w-4 mr-2"/>
            Benchmark
          </Button>
          <Button
            variant={viewMode === 'detailed' ? 'secondary' : 'ghost'}
            onClick={() => setViewMode('detailed')}
            className="rounded-md"
          >
            <Table className="h-4 w-4 mr-2"/>
            Detailed
          </Button>
        </div>
      </div>

      {/* --- Summary Tab --- */}
      {/* This is the FIX:
        The 'summary' tab is now a simple vertical stack (space-y-6).
        All the internal grids have been removed. This will flow
        cleanly in the 2/3 column of the main page.
      */}
      {viewMode === 'summary' && (
        <div className="space-y-6">
          <MemoSection memo={analysis.investment_memo} />
          <ValuationCard projection={analysis.valuation_projection} />
          <HighlightsCard
            title="Key Risk Areas"
            items={analysis.risk_flags}
            variant="destructive"
          />
          <ConsistencyCheckCard notes={analysis.consistency_notes} />
          <HistoricalTrendChart data={analysis.historical_metrics} />
        </div>
      )}
      
      {/* --- Benchmark Tab --- */}
      {viewMode === 'benchmark' && (
        <BenchmarkView analysis={analysis} />
      )}

      {/* --- Detailed Tab --- */}
      {viewMode === 'detailed' && (
        <div className="space-y-6">
          <DetailedAnalysisCard analysis={analysis} />
          <SWOTAnalysisCard swot={analysis.swot_analysis} />
          
          {/* We can add Risk Flags here too for completeness */}
          {analysis.risk_flags && analysis.risk_flags.length > 0 && (
            <Card>
              <CardHeader>
                  <CardTitle>Risk Flags</CardTitle>
              </CardHeader>
              <CardContent>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-destructive">
                      {analysis.risk_flags.map((flag, index) => (
                          <li key={index}>{flag}</li>
                      ))}
                  </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

