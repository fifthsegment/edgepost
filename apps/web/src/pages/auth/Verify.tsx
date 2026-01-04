import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { CheckCircle, XCircle } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export function Verify() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    'loading'
  );

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }

    const verify = async () => {
      try {
        await api.post('/auth/verify', { token });
        await checkAuth();
        setStatus('success');
        setTimeout(() => navigate('/', { replace: true }), 2000);
      } catch {
        setStatus('error');
      }
    };

    verify();
  }, [token, checkAuth, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          {status === 'loading' && (
            <>
              <div className="mx-auto mb-4">
                <LoadingSpinner size="lg" />
              </div>
              <CardTitle>Verifying...</CardTitle>
              <CardDescription>
                Please wait while we verify your login link
              </CardDescription>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>You're logged in!</CardTitle>
              <CardDescription>Redirecting to dashboard...</CardDescription>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <CardTitle>Verification failed</CardTitle>
              <CardDescription>
                This link may have expired or already been used
              </CardDescription>
            </>
          )}
        </CardHeader>

        {status === 'error' && (
          <CardContent className="text-center">
            <Button onClick={() => navigate('/login')}>Try again</Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
