import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

interface TagBadgeProps {
  tag: string;
  className?: string;
  children?: React.ReactNode;
  onClick?: () => void;
}

/**
 * Returns Tailwind classes for a specific tag
 * @param tag The tag string
 * @returns Tailwind color classes
 */
export function getTagColorClasses(tag: string): string {
  switch (tag.toLowerCase()) {
    case 'hot lead':
      // Red/Amber for high priority
      return 'bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-900/40 dark:text-red-300';
    case 'watching':
      // Blue for neutral/informational
      return 'bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-900/40 dark:text-blue-300';
    case 'follow-up q2':
    case 'follow-up next quarter':
      // Green for scheduled/follow-up
      return 'bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/40 dark:text-green-300';
    case 'passed':
      // Gray for de-prioritized
      return 'bg-gray-100 text-gray-700 hover:bg-gray-100 dark:bg-gray-800/50 dark:text-gray-400';
    default:
      // Default for any other tag
      return 'bg-secondary text-secondary-foreground hover:bg-secondary/80';
  }
}

/**
 * A reusable badge component that automatically applies
 * colors based on the tag content.
 */
export default function TagBadge({ tag, className, children, onClick }: TagBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent rounded-md capitalize", // base styles
        getTagColorClasses(tag), // dynamic color styles
        onClick ? "cursor-pointer" : "",
        className // any extra classes
      )}
      onClick={onClick}
    >
      {children || tag}
    </Badge>
  );
}
