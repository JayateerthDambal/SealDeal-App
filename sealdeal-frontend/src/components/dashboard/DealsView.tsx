import { useState, useMemo } from 'react'; // Import useMemo
import { Deal } from '../../types';
import DealsListView from '../deals/DealsListView';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import MultiSelectDropdown from '../ui/MultiSelectDropdown'; // Import MultiSelect

// Define your tag options
const DEAL_TAG_OPTIONS = [
  { value: 'Hot Lead', label: 'Hot Lead' },
  { value: 'Passed', label: 'Passed' },
  { value: 'Watching', label: 'Watching' },
  { value: 'Follow-up Q2', label: 'Follow-up Q2' },
];

interface DealsViewProps {
  deals: Deal[];
}

export default function DealsView({ deals }: DealsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState<string[]>([]); // New state for tag filter

  // Use useMemo to optimize filtering
  const filteredDeals = useMemo(() => {
    return deals.filter(deal => {
      // Search Term Filter
      const matchesSearch = deal.dealName.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Status Filter
      const matchesStatus = statusFilter === 'all' || deal.status === statusFilter;
      
      // Tag Filter
      const matchesTags = tagFilter.length === 0 || 
        (deal.tags && tagFilter.every(tag => deal.tags?.includes(tag)));

      return matchesSearch && matchesStatus && matchesTags;
    });
  }, [deals, searchTerm, statusFilter, tagFilter]);

  return (
    <div className="space-y-4">
       <div className="flex justify-end gap-2 w-full">
            <Input 
                placeholder="Search deals..." 
                className="w-full md:w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            {/* Tag Filter */}
            <div className="w-full md:w-[200px]"> {/* <-- WRAPPER DIV */}
              <MultiSelectDropdown
                options={DEAL_TAG_OPTIONS}
                selectedValues={tagFilter}
                onChange={setTagFilter}
                placeholder="Filter by tags..."
              />
            </div>
            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="1_AwaitingUpload">Awaiting Upload</SelectItem>
                    <SelectItem value="2_Processing">Processing</SelectItem>
                    <SelectItem value="3_ProcessingComplete">Ready to Analyze</SelectItem>
                    <SelectItem value="4_Analyzing">Analyzing</SelectItem>
                    <SelectItem value="5_Analyzed">Analyzed</SelectItem>
                    <SelectItem value="Error_Analysis_Failed">Analysis Error</SelectItem>
                    <SelectItem value="Error_Processing_Failed">Processing Error</SelectItem>
                </SelectContent>
            </Select>
        </div>
        <DealsListView deals={filteredDeals} />
    </div>
  );
}

