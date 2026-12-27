'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { SubscriptionProvider } from '@/contexts/SubscriptionContext';
import AnalyticsTracker from '@/components/AnalyticsTracker';

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SubscriptionProvider>
        <AnalyticsTracker />
        {children}
      </SubscriptionProvider>
    </AuthProvider>
  );
}
