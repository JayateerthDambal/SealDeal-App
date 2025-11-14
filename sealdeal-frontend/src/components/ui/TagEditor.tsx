import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import MultiSelectDropdown from '@/components/ui/MultiSelectDropdown';
import { updateDealTags } from '@/firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Tag, X } from 'lucide-react';
import TagBadge, { getTagColorClasses } from '@/components/ui/TagBadge';
import { cn } from "@/lib/utils";

const DEAL_TAG_OPTIONS = [
  { value: 'Hot Lead', label: 'Hot Lead' },
  { value: 'Passed', label: 'Passed' },
  { value: 'Watching', label: 'Watching' },
  { value: 'Follow-up Q2', label: 'Follow-up Q2' },
  { value: 'Follow-up Next Quarter', label: 'Follow-up Next Quarter' },
];

interface TagEditorProps {
  dealId: string;
  currentTags: string[];
}

export default function TagEditor({ dealId, currentTags }: TagEditorProps) {
  const [selectedTags, setSelectedTags] = useState(currentTags);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await updateDealTags({ dealId, tags: selectedTags });
      toast({
        title: "Tags Updated",
        description: "Successfully saved the new tags for this deal.",
      });
      setIsOpen(false);
    } catch (err: any) {
      console.error("Failed to update tags:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to update tags: ${err.message}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setSelectedTags(currentTags);
    }
    setIsOpen(open);
  };
  
  const availableOptions = DEAL_TAG_OPTIONS.filter(
    option => !selectedTags.includes(option.value)
  );

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 text-muted-foreground hover:text-primary"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenChange(true);
          }}
        >
          {/* ✅ FIX: Wrap the conditional in a span to ensure single child */}
          <span className="flex items-center justify-center">
            {currentTags.length > 0 ? (
              <div className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold", getTagColorClasses(currentTags[0]))}>
                {currentTags.length}
              </div>
            ) : (
              <Tag className="h-4 w-4" />
            )}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-4" onClick={(e) => e.stopPropagation()}>
        <div className="space-y-4">
          <h4 className="font-medium leading-none">Edit Tags</h4>
          
          <div className="flex flex-wrap gap-1 p-2 bg-secondary/50 rounded-md border min-h-[36px]">
            {selectedTags.length > 0 ? (
              selectedTags.map(tag => (
                <TagBadge 
                  key={tag} 
                  tag={tag} 
                  className="cursor-pointer" 
                  onClick={() => {
                    setSelectedTags(prev => prev.filter(t => t !== tag));
                  }}
                >
                  <div className="flex items-center gap-1">
                    {tag}
                    <X className="h-3 w-3" />
                  </div>
                </TagBadge>
              ))
            ) : (
              <span className="text-xs text-muted-foreground p-1.5">No tags selected.</span>
            )}
          </div>

          <MultiSelectDropdown
            options={availableOptions}
            selectedValues={[]}
            onChange={(newlySelectedTags) => {
              setSelectedTags(newlySelectedTags);
            }}
            placeholder={availableOptions.length > 0 ? "Select tags..." : "All tags added"}
          />
          <Button onClick={handleSave} disabled={isLoading} className="w-full">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}