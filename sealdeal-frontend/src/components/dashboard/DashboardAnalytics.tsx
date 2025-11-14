import DashboardHeader from '@/components/dashboard/DashboardHeader';
import DealsChart from '@/components/dashboard/DealsChart';
import { Analysis } from '@/types';

interface DashboardAnalyticsProps {
  analyses: (Analysis & { dealName: string })[];
}

export default function DashboardAnalytics({ analyses }: DashboardAnalyticsProps) {
  return (
    <div className="space-y-6">
      <DashboardHeader analyses={analyses} />
      <DealsChart analyses={analyses} />
    </div>
  );
}

