import { Button } from '@/components/ui/Button';

const queries = [
    "Which deal has the highest ARR?",
    "Compare Test 7 and Test 8",
    "What are the main risks for Salford & Co?",
    "Give me an investment recommendation for Test 8",
];

interface SuggestedQueriesProps {
    onQuerySelect: (query: string) => void;
}

export default function SuggestedQueries({ onQuerySelect }: SuggestedQueriesProps) {
    return (
        <div className="flex flex-wrap gap-2 mb-2">
            {queries.map((q) => (
                <Button key={q} variant="outline" size="sm" onClick={() => onQuerySelect(q)}>
                    {q}
                </Button>
            ))}
        </div>
    );
}
