import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router';
import { AuthProvider, useAuth } from '@/core/auth/AuthContext';
import { AppRoutes } from '@/routes/AppRoutes';

/** A fresh query cache per instance (and per test render), so one
 * instance's data never shows while working on another. */
function InstanceQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function InstanceScope({ children }: { children: ReactNode }) {
  const { instance } = useAuth();
  return <InstanceQueryProvider key={instance}>{children}</InstanceQueryProvider>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <InstanceScope>
          <AppRoutes />
        </InstanceScope>
      </BrowserRouter>
    </AuthProvider>
  );
}
