import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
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

export function ConfirmSuccess() {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    'loading'
  );

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }

    const confirm = async () => {
      try {
        await api.get(`/confirm/${token}`);
        setStatus('success');
      } catch {
        setStatus('error');
      }
    };

    confirm();
  }, [token]);

  return (
    <Card>
      <CardHeader className="text-center">
        {status === 'loading' && (
          <>
            <div className="mx-auto mb-4">
              <LoadingSpinner size="lg" />
            </div>
            <CardTitle>Confirming...</CardTitle>
            <CardDescription>
              Please wait while we confirm your subscription
            </CardDescription>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <CardTitle>Subscription confirmed!</CardTitle>
            <CardDescription>
              You're now subscribed to our newsletter
            </CardDescription>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <XCircle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle>Confirmation failed</CardTitle>
            <CardDescription>
              This link may have expired or already been used
            </CardDescription>
          </>
        )}
      </CardHeader>

      {status !== 'loading' && (
        <CardContent className="text-center">
          <Button asChild variant="link">
            <Link to="/subscribe">Subscribe again</Link>
          </Button>
        </CardContent>
      )}
    </Card>
  );
}
