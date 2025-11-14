import { Deal } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { User, Mail, Calendar, AlertTriangle } from 'lucide-react';

interface DealContactCardProps {
  deal: Deal;
}

/**
 * Creates a pre-filled Google Calendar link.
 * Times are set for 10:00 AM next Tuesday.
 */
function createGoogleCalendarLink(dealName: string, contactEmail?: string) {
  // Get next Tuesday
  const today = new Date();
  const dayOfWeek = today.getDay(); // Sunday = 0, Tuesday = 2
  const daysUntilTuesday = (2 - dayOfWeek + 7) % 7 || 7; // Add 7 if today is Tuesday
  const nextTuesday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysUntilTuesday);
  
  // Set time to 10:00 AM
  nextTuesday.setHours(10, 0, 0, 0);
  
  // Create 1-hour event
  const eventStart = new Date(nextTuesday);
  const eventEnd = new Date(eventStart.getTime() + 60 * 60 * 1000); // 1 hour later

  // Format dates for Google Calendar (YYYYMMDDTHHmmSS)
  const toGoogleDate = (date: Date) => date.toISOString().replace(/[-:.]/g, '').slice(0, 15);
  
  const startDate = toGoogleDate(eventStart);
  const endDate = toGoogleDate(eventEnd);

  // Construct the URL
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.append('action', 'TEMPLATE');
  url.searchParams.append('text', `Follow-up: ${dealName}`);
  url.searchParams.append('dates', `${startDate}/${endDate}`);
  url.searchParams.append('details', `Discussion regarding ${dealName}.`);
  if (contactEmail) {
    url.searchParams.append('add', contactEmail);
  }
  
  return url.toString();
}

/**
 * Creates a pre-filled mailto link.
 */
function createMailtoLink(dealName: string, contactEmail?: string) {
  const subject = `Follow-up: ${dealName}`;
  const body = `Hi,\n\nFollowing up on our discussion regarding ${dealName}.\n\nBest,\n`;
  // Provide a fallback empty string for mailto
  return `mailto:${contactEmail || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}


export default function DealContactCard({ deal }: DealContactCardProps) {
  const { contactName, contactEmail } = deal;

  // If no contact info, don't render the card
  if (!contactName && !contactEmail) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <AlertTriangle className="h-4 w-4" />
                    <p>No contact info saved for this deal.</p>
                </div>
            </CardContent>
        </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Deal Contact</CardTitle>
        <CardDescription>
          Primary contact for this deal.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Contact Info */}
        <div className="space-y-3">
          {contactName && (
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">{contactName}</span>
            </div>
          )}
          {contactEmail && (
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <a 
                href={`mailto:${contactEmail}`} 
                className="text-primary hover:underline text-sm truncate"
              >
                {contactEmail}
              </a>
            </div>
          )}
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2">
          {/* ✅ FIXED: Moved comment OUTSIDE the Button */}
          {/* Pass undefined instead of null */}
          <Button asChild variant="outline" className="w-full">
            <a href={createMailtoLink(deal.dealName, contactEmail || undefined)} target="_blank" rel="noopener noreferrer">
              <Mail className="mr-2 h-4 w-4" />
              Send Email
            </a>
          </Button>
          
          {/* ✅ FIXED: Moved comment OUTSIDE the Button */}
          {/* Pass undefined instead of null */}
          <Button asChild variant="outline" className="w-full">
            <a 
              href={createGoogleCalendarLink(deal.dealName, contactEmail || undefined)} 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Calendar className="mr-2 h-4 w-4" />
              Schedule
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}