import { ComparisonInsights as InsightsData } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { AlertTriangle, Bot, Loader2 } from 'lucide-react';

interface ComparisonInsightsProps {
  insights: InsightsData | null;
  isLoading: boolean;
  error: string | null;
}

export default function ComparisonInsights({ insights, isLoading, error }: ComparisonInsightsProps) {
  
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center text-sm text-primary">
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Generating AI-powered insights...
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 mr-2" />
          Error generating insights: {error}
        </div>
      );
    }

    if (insights) {
      return (
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-primary">Relative Strengths</h4>
            <p className="text-muted-foreground text-sm">{insights.relativeStrengths}</p>
          </div>
          <div>
            <h4 className="font-semibold text-primary">Comparative Risks</h4>
            <p className="text-muted-foreground text-sm">{insights.comparativeRisks}</p>
          </div>
          <div>
            <h4 className="font-semibold text-primary">Final Recommendation</h4>
            <p className="text-muted-foreground text-sm">{insights.finalRecommendation}</p>
          </div>
        </div>
      );
    }
    
    return <div className="text-sm text-muted-foreground">Click "Compare" to generate AI insights.</div>;
  };

  return (
    <Card className="bg-gradient-to-br from-secondary/50 to-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" />
          AI-Powered Comparison
        </CardTitle>
        <CardDescription>
          Generative insights based on the selected deals.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {renderContent()}
      </CardContent>
    </Card>
  );
}