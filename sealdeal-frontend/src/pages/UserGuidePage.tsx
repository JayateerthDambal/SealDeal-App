import { Button } from "@/components/ui/Button"; // <-- Corrected casing
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"; // <-- Corrected casing
import { BookOpen, ExternalLink } from "lucide-react";

export default function UserGuidePage() {

  const handleOpenManual = () => {
    // --- FIX ---
    // Create an absolute URL to the file in the public folder
    const manualUrl = `${window.location.origin}/UserManual.html`;
    window.open(manualUrl, '_blank');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">
          User Guide & Manual
        </h1>
        <p className="text-lg text-muted-foreground">
          Welcome to the help center. Access the full user manual for detailed guides on every feature.
        </p>
      </div>

      <Card className="shadow-lg border-primary/20 bg-gradient-to-br from-card to-card/90">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0 bg-primary/10 p-3 rounded-lg">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle>Full Operations Manual</CardTitle>
              <CardDescription>
                A complete, detailed guide to every feature in SealDeal.ai.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-6 text-muted-foreground">
            This manual covers the entire 5-stage deal pipeline, from creating a deal to running AI analysis, comparing opportunities, using the chat agent, and managing your portfolio.
          </p>
          <Button onClick={handleOpenManual} size="lg">
            Open Full Manual
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

