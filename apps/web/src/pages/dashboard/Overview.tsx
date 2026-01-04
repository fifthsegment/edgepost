import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Mail, BarChart3, TrendingUp } from 'lucide-react';
import type { OverviewAnalytics } from '@edgepost/shared';

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  isLoading,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon: React.ElementType;
  isLoading?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function Overview() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: () => api.get<OverviewAnalytics>('/analytics/overview'),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your newsletter performance
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Subscribers"
          value={data?.totalSubscribers ?? 0}
          description={`${data?.confirmedSubscribers ?? 0} confirmed`}
          icon={Users}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Campaigns"
          value={data?.totalCampaigns ?? 0}
          description={`${data?.sentCampaigns ?? 0} sent`}
          icon={Mail}
          isLoading={isLoading}
        />
        <StatCard
          title="Open Rate"
          value={`${((data?.openRate ?? 0) * 100).toFixed(1)}%`}
          icon={BarChart3}
          isLoading={isLoading}
        />
        <StatCard
          title="Click Rate"
          value={`${((data?.clickRate ?? 0) * 100).toFixed(1)}%`}
          icon={TrendingUp}
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Sent</span>
                <span className="font-medium">{data?.totalSent ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Opened</span>
                <span className="font-medium">{data?.totalOpened ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Clicked</span>
                <span className="font-medium">{data?.totalClicked ?? 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscriber Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">New Subscribers (30d)</span>
                <span className="font-medium">{data?.recentSubscribers ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unsubscribes (30d)</span>
                <span className="font-medium">{data?.recentUnsubscribes ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Unsubscribed</span>
                <span className="font-medium">{data?.unsubscribedCount ?? 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
