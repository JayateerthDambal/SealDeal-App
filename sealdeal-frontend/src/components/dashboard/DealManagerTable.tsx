import { useState } from 'react';
import { Deal } from '../../types';
import { useToast } from '../../hooks/use-toast';
import { enqueueBulkActions, startComprehensiveAnalysis, startDocumentProcessing } from '../../firebase/functions';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Loader2, Zap, AlertTriangle, CheckCircle, FileClock, BarChartHorizontalBig, ExternalLink } from 'lucide-react'; // Import Tag
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import TagEditor from '../ui/TagEditor';
import TagBadge from '../ui/TagBadge'; // <-- 1. IMPORT THE NEW BADGE

interface DealManagerTableProps {
  deals: Deal[];
}

// (getStatusBadge function remains unchanged)
const getStatusBadge = (status: Deal['status']) => {
  switch (status) {
    case '1_AwaitingUpload':
      return <span className="flex items-center gap-1.5 text-xs text-blue-400"><FileClock className="h-3 w-3" /> Awaiting Upload</span>;
    case '2_Processing':
      return <span className="flex items-center gap-1.5 text-xs text-purple-400"><Loader2 className="h-3 w-3 animate-spin" /> Processing</span>;
    case '3_ProcessingComplete':
      return <span className="flex items-center gap-1.5 text-xs text-indigo-400"><BarChartHorizontalBig className="h-3 w-3" /> Ready to Analyze</span>;
    case '4_Analyzing':
      return <span className="flex items-center gap-1.5 text-xs text-amber-400"><Loader2 className="h-3 w-3 animate-spin" /> Analyzing</span>;
    case '5_Analyzed':
      return <span className="flex items-center gap-1.5 text-xs text-green-400"><CheckCircle className="h-3 w-3" /> Analyzed</span>;
    case 'Error_Analysis_Failed':
    case 'Error_Processing_Failed':
      return <span className="flex items-center gap-1.5 text-xs text-destructive"><AlertTriangle className="h-3 w-3" /> Error</span>;
    default:
      return <span className="text-xs text-muted-foreground">Unknown</span>;
  }
};

export default function DealManagerTable({ deals }: DealManagerTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [isBulkAnalyzing, setIsBulkAnalyzing] = useState(false);
  const [singleActionLoading, setSingleActionLoading] = useState<string | null>(null);
  
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? deals.map(d => d.id) : []);
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    setSelectedIds(prev =>
      checked ? [...prev, id] : prev.filter(rowId => rowId !== id)
    );
  };

  const handleBulkAction = async (action: 'process' | 'analyze') => {
    action === 'process' ? setIsBulkProcessing(true) : setIsBulkAnalyzing(true);
    
    try {
      const { data } = await enqueueBulkActions({ dealIds: selectedIds, action });
      toast({
        title: "Actions Queued",
        description: `Successfully queued ${data.enqueued} deals for ${action}.`,
      });
      setSelectedIds([]);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: `Failed to Queue ${action}`,
        description: err.message,
      });
    } finally {
      action === 'process' ? setIsBulkProcessing(false) : setIsBulkAnalyzing(false);
    }
  };

  const handleSingleAction = async (e: React.MouseEvent, deal: Deal, action: 'process' | 'analyze') => {
    e.stopPropagation(); // Stop click from navigating
    setSingleActionLoading(deal.id);
    try {
      if (action === 'process') {
        await startDocumentProcessing({ dealId: deal.id });
      } else {
        await startComprehensiveAnalysis({ dealId: deal.id });
      }
      toast({
        title: `${action.charAt(0).toUpperCase() + action.slice(1)} Started`,
        description: `Started ${action} for ${deal.dealName}.`,
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: `Failed to start ${action}`,
        description: err.message,
      });
    } finally {
      setSingleActionLoading(null);
    }
  };

  const renderRowActions = (deal: Deal) => {
    const isLoading = singleActionLoading === deal.id;
    const isProcessing = deal.status === '2_Processing';
    const isAnalyzing = deal.status === '4_Analyzing';

    if (isLoading || isProcessing || isAnalyzing) {
      return (
        <div className="flex justify-end pr-4">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      );
    }
    
    let action: 'process' | 'analyze' | null = null;
    let label = "";

    if (deal.status === '1_AwaitingUpload' || deal.status === 'Error_Processing_Failed') {
      action = 'process';
      label = 'Process';
    } else if (deal.status === '3_ProcessingComplete' || deal.status === 'Error_Analysis_Failed') {
      action = 'analyze';
      label = 'Analyze';
    } else if (deal.status === '5_Analyzed') {
      action = 'analyze';
      label = 'Re-Analyze';
    }

    if (action) {
      return (
        <Button variant="ghost" size="sm" onClick={(e) => handleSingleAction(e, deal, action as 'process' | 'analyze')}>
          <Zap className="h-4 w-4 mr-2" /> {label}
        </Button>
      );
    }
    
    return (
       <Button variant="ghost" size="sm" onClick={() => navigate(`/app/deal/${deal.id}`)}>
          View <ExternalLink className="h-4 w-4 ml-2" />
        </Button>
    );
  };

  return (
    <div className="space-y-4">
      {/* --- Bulk Action Bar --- */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between gap-4 p-3 bg-secondary rounded-lg border">
          <span className="text-sm font-medium">{selectedIds.length} deal(s) selected</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('process')}
              disabled={isBulkProcessing}
            >
              {isBulkProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Process Selected
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('analyze')}
              disabled={isBulkAnalyzing}
            >
              {isBulkAnalyzing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Analyze Selected
            </Button>
          </div>
        </div>
      )}

      {/* --- Deals Table --- */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={selectedIds.length === deals.length && deals.length > 0}
                  onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                />
              </TableHead>
              <TableHead>Deal Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Tags</TableHead> {/* <-- 2. ADDED TAGS HEADER */}
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground"> {/* <-- 3. ColSpan set to 6 */}
                  No deals found.
                </TableCell>
              </TableRow>
            ) : (
              deals.map(deal => (
                <TableRow 
                  key={deal.id}
                  onClick={() => navigate(`/app/deal/${deal.id}`)}
                  className="cursor-pointer"
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.includes(deal.id)}
                      onCheckedChange={(checked) => handleSelectRow(deal.id, Boolean(checked))}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{deal.dealName}</span>
                  </TableCell>
                  <TableCell>{getStatusBadge(deal.status)}</TableCell>
                  {/* --- 4. RENDER THE BADGES --- */}
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(deal.tags || []).map((tag) => (
                        <TagBadge key={tag} tag={tag} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{format(deal.createdAt, 'MMM d, yyyy')}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      {renderRowActions(deal)}
                      {/* --- 5. PASS TAGS TO EDITOR --- */}
                      <TagEditor dealId={deal.id} currentTags={deal.tags || []} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

