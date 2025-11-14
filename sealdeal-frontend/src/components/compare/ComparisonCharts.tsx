import { Analysis, ComparisonData } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertCircle } from 'lucide-react';

interface ComparisonChartsProps {
  data: ComparisonData[];
}

// Helper to format large numbers
const formatCurrency = (value: number) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
  return value.toString();
};

// Helper to extract a specific metric
const extractMetric = (analysis: Analysis | null, metric: 'arr' | 'ltv_cac_ratio' | 'gross_margin') => {
  if (!analysis) return null;
  const value = analysis.metrics[metric]?.value;
  return typeof value === 'number' ? value : null;
};

// A single chart component
const MetricChart: React.FC<{
  chartData: any[];
  dataKey: string;
  label: string;
  formatAs: 'currency' | 'percent' | 'multiplier';
}> = ({ chartData, dataKey, label, formatAs }) => {
  
  const formatter = (value: number): string => {
    if (formatAs === 'currency') return formatCurrency(value);
    if (formatAs === 'percent') return `${(value * 100).toFixed(0)}%`;
    if (formatAs === 'multiplier') return `${value.toFixed(1)}x`;
    return value.toString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
            <XAxis 
              dataKey="name" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false} 
              interval={0}
            />
            <YAxis 
              fontSize={12} 
              tickLine={false} 
              axisLine={false} 
              tickFormatter={formatter}
            />
            <Tooltip
              cursor={{ fill: 'hsl(var(--secondary))' }}
              contentStyle={{
                  background: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 'var(--radius)',
                  fontSize: '12px',
                  color: 'hsl(var(--foreground))',
              }}
              labelStyle={{ fontWeight: 'bold' }}
              formatter={(value: number) => [formatter(value), label]}
            />
            <Bar dataKey={dataKey} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default function ComparisonCharts({ data }: ComparisonChartsProps) {
  // Transform data for charts
  const chartData = data.map(item => ({
    name: item.dealName,
    arr: extractMetric(item.analysis, 'arr'),
    ltv_cac: extractMetric(item.analysis, 'ltv_cac_ratio'),
    margin: extractMetric(item.analysis, 'gross_margin'),
  }));

  // Check if we have any data for each chart
  const hasArrData = chartData.some(d => d.arr !== null);
  const hasLtvData = chartData.some(d => d.ltv_cac !== null);
  const hasMarginData = chartData.some(d => d.margin !== null);

  if (!hasArrData && !hasLtvData && !hasMarginData) {
    return (
      <Card className="flex items-center justify-center p-10 border-dashed">
        <AlertCircle className="h-5 w-5 mr-2 text-muted-foreground" />
        <p className="text-muted-foreground">No numerical metric data available to compare.</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {hasArrData && (
        <MetricChart 
          chartData={chartData} 
          dataKey="arr" 
          label="Annual Recurring Revenue (ARR)" 
          formatAs="currency" 
        />
      )}
      {hasLtvData && (
        <MetricChart 
          chartData={chartData} 
          dataKey="ltv_cac" 
          label="LTV / CAC Ratio" 
          formatAs="multiplier" 
        />
      )}
      {hasMarginData && (
        <MetricChart 
          chartData={chartData} 
          dataKey="margin" 
          label="Gross Margin" 
          formatAs="percent" 
        />
      )}
    </div>
  );
}