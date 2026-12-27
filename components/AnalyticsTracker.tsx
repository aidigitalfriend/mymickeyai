'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import analytics from '@/lib/analytics';
import { useSubscriptions } from '@/contexts/SubscriptionContext';

function AnalyticsTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { authenticated, user } = useSubscriptions();
  const lastTrackedPathRef = useRef<string | null>(null);
  const identifiedUserRef = useRef<string | null>(null);

  useEffect(() => {
    analytics.init();
  }, []);

  useEffect(() => {
    const path = pathname || '/';
    const query = searchParams?.toString();
    const fullPath = query ? `${path}?${query}` : path;
    if (lastTrackedPathRef.current === fullPath) return;
    lastTrackedPathRef.current = fullPath;

    const timer = window.setTimeout(() => {
      analytics.trackPageView(path, typeof document !== 'undefined' ? document.title : undefined);
    }, 40);
    return () => window.clearTimeout(timer);
  }, [pathname, searchParams]);

  useEffect(() => {
    if (authenticated && user?.id && identifiedUserRef.current !== user.id) {
      identifiedUserRef.current = user.id;
      analytics.identifySession();
    }
  }, [authenticated, user?.id]);

  return null;
}

export default function AnalyticsTracker() {
  return (
    <Suspense fallback={null}>
      <AnalyticsTrackerInner />
    </Suspense>
  );
}
