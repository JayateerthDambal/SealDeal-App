import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Analysis } from '@/types';
import { Trophy, ArrowRight, TrendingUp } from 'lucide-react';

interface BenchmarkViewProps {
  analysis: Analysis;
}

export default function BenchmarkView({ analysis }: BenchmarkViewProps) {
  const details = analysis.benchmarking_details;

  return (
    <div className="space-y-6">
      <Card className="bg-card/50 border-primary/10">
        <CardHeader>
          <CardTitle>Portfolio Benchmark Summary</CardTitle>
          <CardDescription>An AI-generated summary of this deal's performance against its peers.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-semibold text-primary italic">"{analysis.benchmarking_summary}"</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Performance vs. Peers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              Performance vs. Peers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 list-disc list-inside text-muted-foreground text-sm">
              {details.performance_vs_peers.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </CardContent>
        </Card>
        {/* Areas for Improvement */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-400" />
              Areas for Improvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 list-disc list-inside text-muted-foreground text-sm">
              {details.areas_for_improvement.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </CardContent>
        </Card>
        {/* Strategic Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowRight className="h-5 w-5 text-green-400" />
              Strategic Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 list-disc list-inside text-muted-foreground text-sm">
              {details.strategic_recommendations.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
