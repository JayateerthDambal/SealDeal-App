import { Card, CardContent } from '@/components/ui/Card';
import { Analysis } from '@/types';

interface MetricsBarProps {
  metrics: Analysis['metrics'];
}

const formatMetricValue = (key: string, value: number | null) => {
  if (value === null || value === undefined) return 'N/A';
  
  const currencyMetrics = ['arr', 'mrr', 'cac', 'ltv'];
  if (currencyMetrics.includes(key)) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }

  if (key === 'ltv_cac_ratio') {
    return `${value.toFixed(1)}x`;
  }
  
  if (key === 'gross_margin') {
    let displayValue = value;
    if (displayValue > 1) {
      displayValue = displayValue / 100;
    }
    return new Intl.NumberFormat('en-US', { 
      style: 'percent',
      maximumFractionDigits: 0 
    }).format(displayValue);
  }

  return value.toLocaleString();
};

const metricDisplayNames: { [key: string]: string } = {
  gross_margin: 'Gross Margin',
  cac: 'Customer Acquisition Cost',
  arr: 'Annual Recurring Revenue',
  ltv: 'Lifetime Value',
  mrr: 'Monthly Recurring Revenue',
  ltv_cac_ratio: 'LTV / CAC Ratio'
};

// Define the order we want metrics to appear
const metricOrder = ['gross_margin', 'cac', 'arr', 'ltv', 'mrr', 'ltv_cac_ratio'];

export default function MetricsBar({ metrics }: MetricsBarProps) {
  // Sort metrics according to our preferred order
  const sortedMetrics = metricOrder
    .filter(key => metrics[key as keyof typeof metrics])
    .map(key => [key, metrics[key as keyof typeof metrics]] as const);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {sortedMetrics.map(([key, metric]) => {
        // Build tooltip content as simple text
        const tooltipParts: string[] = [];
        if (metric.source_quote) {
          tooltipParts.push(`Source: ${metric.source_quote}`);
        }
        if (metric.notes) {
          tooltipParts.push(`Notes: ${metric.notes}`);
        }
        const tooltipText = tooltipParts.join(' • ');

        return (
          <Card 
            key={key} 
            className="hover:shadow-md transition-shadow"
            title={tooltipText || undefined}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  {metricDisplayNames[key] || key}
                </div>
                {tooltipText && (
                  <div className="text-muted-foreground opacity-60 cursor-help" title={tooltipText}>
                    ℹ️
                  </div>
                )}
              </div>
              <div className="text-2xl font-bold text-primary">
                {formatMetricValue(key, metric.value)}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}