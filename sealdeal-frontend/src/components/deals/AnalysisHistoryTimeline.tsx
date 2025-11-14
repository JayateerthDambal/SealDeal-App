// ====== AnalysisHistoryTimeline.tsx ======
import { Analysis } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { History, CheckCircle, Clock } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface AnalysisHistoryTimelineProps {
  analyses: (Analysis & { id: string })[];
  currentAnalysisId: string | null;
  onSelectAnalysis: (id: string) => void;
}

export function AnalysisHistoryTimeline({
  analyses,
  currentAnalysisId,
  onSelectAnalysis,
}: AnalysisHistoryTimelineProps) {

  if (!analyses || analyses.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Analysis History
          </CardTitle>
          <CardDescription>
            No analysis has been run for this deal yet.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Analysis History
        </CardTitle>
        <CardDescription>
          {analyses.length} {analyses.length === 1 ? 'version' : 'versions'} available
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {analyses.map((analysis, index) => {
          const isSelected = analysis.id === currentAnalysisId;
          const isLatest = index === 0;
          
          return (
            <div 
              key={analysis.id} 
              className={`relative flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                isSelected 
                  ? 'bg-secondary border-primary' 
                  : 'border-transparent hover:border-border'
              }`}
            >
              {/* Timeline connector */}
              {index < analyses.length - 1 && (
                <div className="absolute left-[18px] top-[44px] w-[2px] h-[calc(100%+4px)] bg-border" />
              )}
              
              <div className={`relative z-10 flex-shrink-0 mt-1 ${
                isSelected ? 'text-primary' : 'text-muted-foreground'
              }`}>
                <Clock className="h-5 w-5" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-medium text-sm">
                    {analysis.version ? `Version ${analysis.version}` : `Analysis #${analyses.length - index}`}
                  </p>
                  {isLatest && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                      Latest
                    </span>
                  )}
                </div>
                
                <p 
                  className="text-xs text-muted-foreground mb-2" 
                  title={format(analysis.analyzedAt, 'PPpp')}
                >
                  {formatDistanceToNow(analysis.analyzedAt, { addSuffix: true })}
                </p>
                
                {isSelected ? (
                  <div className="flex items-center gap-1 text-xs text-primary font-medium">
                    <CheckCircle className="h-3 w-3" />
                    Currently viewing
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs -ml-2"
                    onClick={() => onSelectAnalysis(analysis.id)}
                  >
                    View this version
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}