// ====== ValuationCard.tsx ======
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Analysis } from '@/types';
import { Target, TrendingUp, Zap } from 'lucide-react';

interface ValuationCardProps {
  projection: Analysis['valuation_projection'];
}

const getConfidenceColor = (confidence: string) => {
  switch(confidence) {
    case 'High': return 'text-green-500';
    case 'Medium': return 'text-amber-500';
    case 'Low': return 'text-red-500';
    default: return 'text-muted-foreground';
  }
};

export function ValuationCard({ projection }: ValuationCardProps) {
  if (!projection || !projection.projection_text) {
    return null;
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" /> 
          Valuation Projection
        </CardTitle>
        <CardDescription>
          AI-generated forecast for the next 12-18 months.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-xl md:text-2xl font-bold text-primary text-center p-6 bg-secondary/50 rounded-lg border">
          {projection.projection_text}
        </div>
        <div className="space-y-3">
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
              <Zap className="h-4 w-4 text-primary" /> 
              Reasoning
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {projection.reasoning}
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-sm flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-primary" /> 
              Confidence Level
            </h4>
            <p className={`text-sm font-bold ${getConfidenceColor(projection.confidence)}`}>
              {projection.confidence}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}