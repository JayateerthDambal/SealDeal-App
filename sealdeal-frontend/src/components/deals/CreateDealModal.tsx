import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label'; // Import Label
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { createDeal } from '@/firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, User, Mail, X } from 'lucide-react'; // Import User, Mail, X, Label
import { useNavigate } from 'react-router-dom'; // Import useNavigate

interface CreateDealModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateDealModal({ isOpen, onClose }: CreateDealModalProps) {
  const [dealName, setDealName] = useState('');
  const [contactName, setContactName] = useState(''); // <-- NEW STATE
  const [contactEmail, setContactEmail] = useState(''); // <-- NEW STATE
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate(); // <-- Initialize useNavigate

  if (!isOpen) return null;

  const handleCreateDeal = async () => {
    if (!dealName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please enter a name for the deal.',
      });
      return;
    }
    
    setIsLoading(true);

    // Send all data to the function
    const dataToSend = { 
      dealName: dealName.trim(),
      contactName: contactName.trim() || null, // Send null if empty
      contactEmail: contactEmail.trim() || null // Send null if empty
    };
    
    console.log("Attempting to create deal with data:", dataToSend);

    try {
      const result = await createDeal(dataToSend);
      console.log('Deal created successfully with ID:', result.data.dealId);
      toast({
        title: 'Success',
        description: `Deal "${dataToSend.dealName}" created successfully.`,
      });
      
      // Navigate to the new deal page
      navigate(`/deal/${result.data.dealId}`);
      
      onClose();
      setDealName('');
      setContactName(''); // Reset new fields
      setContactEmail(''); // Reset new fields
    } catch (error: any) {
      console.error('Failed to create deal:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to create deal',
        description: error.message || 'An unknown error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose} // Allow closing by clicking overlay
    >
      <Card 
        className="w-full max-w-md" 
        onClick={(e) => e.stopPropagation()} // Prevent modal closing when clicking inside
      >
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Create New Deal</CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} disabled={isLoading}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>Enter the deal name and optional contact info to get started.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            
            {/* Deal Name (Required) */}
            <div className="space-y-2">
              <Label htmlFor="dealName">Deal Name <span className="text-destructive">*</span></Label>
              <Input
                id="dealName"
                placeholder="e.g., Acme Inc. - Series A"
                value={dealName}
                onChange={(e) => setDealName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateDeal()}
              />
            </div>

            {/* Contact Name (Optional) */}
            <div className="space-y-2">
              <Label htmlFor="contactName">Contact Name (Optional)</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="contactName"
                  placeholder="e.g., Jane Doe"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="pl-9"
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateDeal()}
                />
              </div>
            </div>
            
            {/* Contact Email (Optional) */}
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Contact Email (Optional)</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="contactEmail"
                  type="email"
                  placeholder="e.g., jane.doe@acme.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="pl-9"
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateDeal()}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose} disabled={isLoading}>Cancel</Button>
              <Button onClick={handleCreateDeal} disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Create Deal
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

