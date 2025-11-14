// ====== ConsistencyCheckCard.tsx ======
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Analysis } from '@/types';
import { CheckCircle, AlertTriangle } from 'lucide-react';

interface ConsistencyCheckCardProps {
  notes: Analysis['consistency_notes'];
}

export function ConsistencyCheckCard({ notes }: ConsistencyCheckCardProps) {
  const hasNotes = Array.isArray(notes) && notes.length > 0;

  return (
    <Card className={`h-full ${hasNotes ? 'border-l-4 border-l-amber-500' : 'border-l-4 border-l-green-500'}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {hasNotes ? (
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          ) : (
            <CheckCircle className="h-5 w-5 text-green-500" />
          )}
          Consistency Check
        </CardTitle>
        <CardDescription>
          {hasNotes 
            ? 'Inconsistencies found across documents' 
            : 'All data points are consistent'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasNotes ? (
          <ul className="space-y-2 text-sm">
            {notes.map((note, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-amber-500 mt-1">•</span>
                <span className="flex-1 text-muted-foreground leading-relaxed">
                  {note}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span>No inconsistencies were found across the provided documents.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
