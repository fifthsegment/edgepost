import { Outlet } from 'react-router-dom';
import { Mail } from 'lucide-react';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-2">
          <Mail className="h-6 w-6 text-primary" />
          <span className="text-lg font-semibold">EdgePost</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>

      <footer className="bg-white border-t py-4">
        <p className="text-center text-sm text-muted-foreground">
          Powered by EdgePost
        </p>
      </footer>
    </div>
  );
}
