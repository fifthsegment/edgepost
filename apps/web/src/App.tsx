import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PublicLayout } from '@/components/PublicLayout';
import { LoadingSpinner } from '@/components/LoadingSpinner';

import { Login } from '@/pages/auth/Login';
import { Verify } from '@/pages/auth/Verify';
import { Overview } from '@/pages/dashboard/Overview';
import { CampaignList } from '@/pages/campaigns/CampaignList';
import { CampaignDetail } from '@/pages/campaigns/CampaignDetail';
import { CampaignForm } from '@/pages/campaigns/CampaignForm';
import { SubscriberList } from '@/pages/subscribers/SubscriberList';
import { ListManagement } from '@/pages/lists/ListManagement';
import { Settings } from '@/pages/settings/Settings';
import { Subscribe } from '@/pages/public/Subscribe';
import { ConfirmSuccess } from '@/pages/public/ConfirmSuccess';
import { Unsubscribe } from '@/pages/public/Unsubscribe';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/auth/verify" element={<Verify />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Overview />} />
        <Route path="campaigns" element={<CampaignList />} />
        <Route path="campaigns/new" element={<CampaignForm />} />
        <Route path="campaigns/:id" element={<CampaignDetail />} />
        <Route path="campaigns/:id/edit" element={<CampaignForm />} />
        <Route path="subscribers" element={<SubscriberList />} />
        <Route path="lists" element={<ListManagement />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="/subscribe" element={<Subscribe />} />
        <Route path="/confirm/:token" element={<ConfirmSuccess />} />
        <Route path="/unsubscribe" element={<Unsubscribe />} />
      </Route>
    </Routes>
  );
}
