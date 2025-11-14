import { Link } from 'react-router-dom';
import { Deal } from '../../types'; // Ensure this imports the UPDATED Deal type
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card'; // Assuming shadcn/ui Card components
import { FileClock, Loader2, CheckCircle, XCircle, FileSearch, HelpCircle } from 'lucide-react'; // Added FileSearch, HelpCircle

// FIX: Update function to include all new statuses
const getStatusInfo = (status: Deal['status']) => {
  switch (status) {
    case '1_AwaitingUpload':
      return { Icon: FileClock, color: 'text-blue-400', text: 'Awaiting Upload' };
    case '2_Processing':
      return { Icon: Loader2, color: 'text-purple-400', text: 'Processing Docs' };
    case '3_ProcessingComplete':
      return { Icon: FileSearch, color: 'text-indigo-400', text: 'Ready to Analyze' };
    case '4_Analyzing':
        return { Icon: Loader2, color: 'text-amber-400', text: 'Analyzing' };
    case '5_Analyzed': // FIX: Updated status code
      return { Icon: CheckCircle, color: 'text-green-400', text: 'Analyzed' };
    case 'Error_Processing_Failed':
    case 'Error_Analysis_Failed':
      return { Icon: XCircle, color: 'text-red-400', text: 'Error' };
    default:
       // Fallback for any unexpected status
       const unknownStatus: string = status;
       return { Icon: HelpCircle, color: 'text-gray-400', text: `Unknown: ${unknownStatus}` };
  }
};

interface DealCardProps {
  deal: Deal;
  layout?: 'grid' | 'list';
}

export default function DealCard({ deal, layout = 'grid' }: DealCardProps) {
  const { Icon, color, text } = getStatusInfo(deal.status);
  // Ensure createdAt is handled safely, especially if coming directly from Firestore without conversion
  const formattedDate = deal.createdAt instanceof Date
    ? deal.createdAt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Invalid Date';

  // Determine if icon should spin
  const spinIcon = deal.status === '2_Processing' || deal.status === '4_Analyzing';
  // Generate background color class dynamically - requires Tailwind JIT or safelisting
  // Example: text-blue-400 -> bg-blue-500/10
  const bgColorClass = `bg-${color.split('-')[1]}-500/10`;


  if (layout === 'list') {
      return (
         <Link to={`/deal/${deal.id}`} className="block">
           <Card className="hover:border-primary/50 transition-colors duration-300">
               <CardContent className="p-4 flex justify-between items-center gap-4">
                   <div className='flex-1 min-w-0'> {/* Added flex-1 and min-w-0 for truncation */}
                       <h3 className="font-semibold text-lg truncate">{deal.dealName}</h3>
                       <p className="text-sm text-muted-foreground">Created: {formattedDate}</p>
                   </div>
                   <div className={`flex items-center text-sm font-medium ${color} flex-shrink-0`}> {/* Added flex-shrink-0 */}
                       <Icon className={`h-4 w-4 mr-2 ${spinIcon ? 'animate-spin' : ''}`} />
                       {text}
                   </div>
               </CardContent>
           </Card>
       </Link>
      );
  }

  // Grid layout
  return (
    <Link to={`/deal/${deal.id}`} className="block group">
      <Card className="h-full bg-card/50 border-primary/10 group-hover:border-primary/50 transition-all duration-300 transform group-hover:-translate-y-1 shadow-lg group-hover:shadow-primary/20 relative overflow-hidden">
        <CardHeader>
          <CardTitle className="truncate">{deal.dealName}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">Created: {formattedDate}</p>
          <div className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full ${color} ${bgColorClass}`}>
            <Icon className={`h-3.5 w-3.5 mr-1.5 ${spinIcon ? 'animate-spin' : ''}`} />
            {text}
          </div>
        </CardContent>
        {/* Optional: Add a subtle visual element on hover */}
        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-transparent via-primary/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </Card>
    </Link>
  );
}

