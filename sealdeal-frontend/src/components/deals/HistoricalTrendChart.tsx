import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Analysis } from '@/types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface HistoricalTrendChartProps {
  data: Analysis['historical_metrics'];
}

export default function HistoricalTrendChart({ data }: HistoricalTrendChartProps) {
  if (!data || data.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Historical Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Not enough historical data provided to generate a trend chart.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Historical Performance</CardTitle>
        <CardDescription>Year-over-year growth of key metrics.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
            <XAxis dataKey="year" />
            <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--primary))" tickFormatter={(value) => `$${new Intl.NumberFormat('en-US', { notation: 'compact' }).format(value)}`} />
            <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--secondary))" tickFormatter={(value) => `${value}x`} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                borderColor: 'hsl(var(--border))',
              }}
            />
            <Legend />
            <Line yAxisId="left" type="monotone" dataKey="arr" name="ARR" stroke="hsl(var(--primary))" strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="ltv_cac_ratio" name="LTV/CAC Ratio" stroke="hsl(var(--secondary))" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

