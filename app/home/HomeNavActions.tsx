'use client';

import React from 'react';
import { useSubscriptions } from '@/contexts/SubscriptionContext';
import EmbeddedRippleAction from '../_components/EmbeddedRippleAction';

export default function HomeNavActions({ minimal = false }: { minimal?: boolean }) {
  const { authenticated, loading } = useSubscriptions();

  if (minimal) {
    return (
      <div className="flex items-center justify-end shrink-0">
        {!loading && authenticated ? (
          <EmbeddedRippleAction
            label="Dashboard"
            href="/dashboard"
            iconName="dashboard"
            accent="emerald"
            size="sm"
            trackId="nav_dashboard"
            ariaLabel="Open Dashboard"
          />
        ) : (
          <EmbeddedRippleAction
            label="Login"
            href="/login"
            iconName="fingerprint"
            accent="cyan"
            size="sm"
            trackId="nav_login"
            ariaLabel="Login to My Mickey AI"
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 shrink-0">
      {!loading && authenticated ? (
        <EmbeddedRippleAction
          label="Dashboard"
          href="/dashboard"
          iconName="dashboard"
          accent="emerald"
          size="sm"
          trackId="nav_dashboard"
        />
      ) : (
        <EmbeddedRippleAction
          label="Login"
          href="/login"
          iconName="fingerprint"
          accent="cyan"
          size="sm"
          trackId="nav_login"
        />
      )}

      <EmbeddedRippleAction
        label="Open App"
        href="/mint"
        iconName="smartphone"
        accent="cyan"
        size="sm"
        trackId="nav_open_app"
      />
    </div>
  );
}
