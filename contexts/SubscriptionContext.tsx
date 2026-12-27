'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, ShieldCheck, Sparkles, X } from 'lucide-react';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface UserMeSnapshot {
  authenticated: boolean;
  billingConfigured: boolean;
  user: UserProfile | null;
  isSubscribed: boolean;
  plan_name: string;
  status: string;
  current_period_end: string | null;
  hasBillingPortal: boolean;
  twoFactorEnabled: boolean;
  backupCodesRemaining: number;
}

const DEFAULT_SNAPSHOT: UserMeSnapshot = {
  authenticated: false,
  billingConfigured: false,
  user: null,
  isSubscribed: false,
  plan_name: 'free',
  status: 'inactive',
  current_period_end: null,
  hasBillingPortal: false,
  twoFactorEnabled: false,
  backupCodesRemaining: 0,
};

export const SUBSCRIPTION_REQUIRED_EVENT = 'mickey:subscription-required';

let cachedSnapshot: UserMeSnapshot | null = null;
let cachedAtMs = 0;
const CACHE_TTL_MS = 8000;

export async function fetchUserMeSnapshot(force = false): Promise<UserMeSnapshot> {
  if (!force && cachedSnapshot && Date.now() - cachedAtMs < CACHE_TTL_MS) {
    return cachedSnapshot;
  }
  try {
    const res = await fetch('/api/user/me', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return cachedSnapshot || DEFAULT_SNAPSHOT;
    const data = (await res.json()) as Partial<UserMeSnapshot>;
    const normalized: UserMeSnapshot = {
      authenticated: Boolean(data.authenticated),
      billingConfigured: Boolean(data.billingConfigured),
      user: data.user && typeof data.user === 'object' ? data.user : null,
      isSubscribed: Boolean(data.isSubscribed),
      plan_name: typeof data.plan_name === 'string' ? data.plan_name : 'free',
      status: typeof data.status === 'string' ? data.status : 'inactive',
      current_period_end:
        typeof data.current_period_end === 'string' ? data.current_period_end : null,
      hasBillingPortal: Boolean(data.hasBillingPortal),
      twoFactorEnabled: Boolean(data.twoFactorEnabled),
      backupCodesRemaining:
        typeof data.backupCodesRemaining === 'number' ? data.backupCodesRemaining : 0,
    };
    cachedSnapshot = normalized;
    cachedAtMs = Date.now();
    return normalized;
  } catch {
    return cachedSnapshot || DEFAULT_SNAPSHOT;
  }
}

export function clearUserMeCache(): void {
  cachedSnapshot = null;
  cachedAtMs = 0;
}

export function triggerSubscriptionRequiredModal(feature?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(SUBSCRIPTION_REQUIRED_EVENT, {
      detail: { feature: feature || 'this feature' },
    }),
  );
}

/**
 * Shared client-side feature gate helper usable from both React components
 * and API fetch wrappers (Tools Hub, AI Lab, Chat).
 */
export async function checkClientSubscriptionAccess(feature?: string): Promise<boolean> {
  const snap = await fetchUserMeSnapshot(false);
  if (snap.isSubscribed) return true;
  triggerSubscriptionRequiredModal(feature);
  return false;
}

interface SubscriptionContextValue {
  loading: boolean;
  authenticated: boolean;
  billingConfigured: boolean;
  user: UserProfile | null;
  isSubscribed: boolean;
  planName: string;
  status: string;
  currentPeriodEnd: string | null;
  hasBillingPortal: boolean;
  twoFactorEnabled: boolean;
  backupCodesRemaining: number;
  /** Backwards-compatible helpers */
  hasActiveSubscription: (agentId?: string) => boolean;
  plan: string;
  refresh: (force?: boolean) => Promise<UserMeSnapshot>;
  requireSubscription: (feature?: string) => Promise<boolean>;
  openSubscriptionModal: (feature?: string) => void;
  closeSubscriptionModal: () => void;
}

const SubscriptionContext = createContext<SubscriptionContextValue>({
  loading: true,
  authenticated: false,
  billingConfigured: false,
  user: null,
  isSubscribed: false,
  planName: 'free',
  status: 'inactive',
  currentPeriodEnd: null,
  hasBillingPortal: false,
  twoFactorEnabled: false,
  backupCodesRemaining: 0,
  hasActiveSubscription: () => false,
  plan: 'free',
  refresh: async () => DEFAULT_SNAPSHOT,
  requireSubscription: async () => false,
  openSubscriptionModal: () => {},
  closeSubscriptionModal: () => {},
});

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<UserMeSnapshot>(DEFAULT_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [gatedFeature, setGatedFeature] = useState<string>('this feature');

  const refresh = useCallback(async (force = true): Promise<UserMeSnapshot> => {
    const next = await fetchUserMeSnapshot(force);
    setSnapshot(next);
    setLoading(false);
    return next;
  }, []);

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

  useEffect(() => {
    const onGateEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ feature?: string }>).detail;
      setGatedFeature(detail?.feature || 'this feature');
      setModalOpen(true);
      void refresh(true);
    };
    window.addEventListener(SUBSCRIPTION_REQUIRED_EVENT, onGateEvent);
    return () => window.removeEventListener(SUBSCRIPTION_REQUIRED_EVENT, onGateEvent);
  }, [refresh]);

  const openSubscriptionModal = useCallback((feature?: string) => {
    setGatedFeature(feature || 'this feature');
    setModalOpen(true);
  }, []);

  const closeSubscriptionModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const requireSubscription = useCallback(
    async (feature?: string): Promise<boolean> => {
      const snap = await fetchUserMeSnapshot(false);
      setSnapshot(snap);
      if (snap.isSubscribed) return true;
      setGatedFeature(feature || 'this feature');
      setModalOpen(true);
      return false;
    },
    [],
  );

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      loading,
      authenticated: snapshot.authenticated,
      billingConfigured: snapshot.billingConfigured,
      user: snapshot.user,
      isSubscribed: snapshot.isSubscribed,
      planName: snapshot.plan_name,
      status: snapshot.status,
      currentPeriodEnd: snapshot.current_period_end,
      hasBillingPortal: snapshot.hasBillingPortal,
      twoFactorEnabled: snapshot.twoFactorEnabled,
      backupCodesRemaining: snapshot.backupCodesRemaining,
      hasActiveSubscription: () => snapshot.isSubscribed,
      plan: snapshot.plan_name,
      refresh,
      requireSubscription,
      openSubscriptionModal,
      closeSubscriptionModal,
    }),
    [loading, snapshot, refresh, requireSubscription, openSubscriptionModal, closeSubscriptionModal],
  );

  return (
    <SubscriptionContext.Provider value={value}>
      {children}

      {/* Global Smoked-Glass Subscription Required Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#020408]/80 backdrop-blur-md font-mono"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sub-gate-title"
          onClick={closeSubscriptionModal}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-[#040810]/96 border border-slate-800/95 shadow-[0_28px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(0,240,255,0.12)] overflow-hidden text-[#e2f1ff]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-violet-400/60 to-[#00ff88]/80"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute top-[1px] left-0 h-3 w-3 border-t border-l border-cyan-400/80"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute top-[1px] right-0 h-3 w-3 border-t border-r border-violet-400/75"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l border-cyan-400/65"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-emerald-400/75"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={closeSubscriptionModal}
              aria-label="Close dialog"
              className="absolute top-3.5 right-3.5 p-1.5 rounded-lg border border-slate-800 bg-[#02050b] text-slate-400 hover:text-cyan-300 hover:border-cyan-400/45 transition-colors"
            >
              <X size={14} />
            </button>

            <div className="p-6 sm:p-7 space-y-5">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-amber-400/40 bg-[#150e03] text-[9.5px] font-bold uppercase tracking-[0.2em] text-amber-300">
                  <Lock size={11} />
                  <span>SUBSCRIPTION REQUIRED</span>
                </div>
                <h2
                  id="sub-gate-title"
                  className="text-lg sm:text-xl font-bold tracking-[0.04em] text-[#e2f1ff]"
                >
                  Unlock Full My Mickey AI Execution
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  You can freely browse the interface, Tools Hub, and AI Lab. An active{' '}
                  <span className="text-cyan-300 font-semibold">My Mickey AI Pro</span>{' '}
                  subscription is required to execute{' '}
                  <span className="text-[#e2f1ff] font-semibold">{gatedFeature}</span>.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/85 bg-[#02050b]/90 p-3.5 space-y-2 text-[11px] text-slate-300">
                <div className="flex items-center gap-2">
                  <Sparkles size={13} className="text-cyan-300 shrink-0" />
                  <span>Unlimited AI Chat, Live Voice Calls &amp; Unified Memory Vault</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={13} className="text-emerald-300 shrink-0" />
                  <span>All 64+ Edge Tools, OSINT Recon, Threat Scans &amp; AI Lab Modules</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <Link
                  href="/pricing"
                  onClick={closeSubscriptionModal}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/65 bg-gradient-to-r from-[#042334] via-[#06293d] to-[#042334] hover:border-cyan-300 text-cyan-100 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.18em] shadow-[0_0_20px_rgba(0,240,255,0.2)] transition-all"
                >
                  <span>Subscribe Now</span>
                  <ArrowRight size={14} />
                </Link>

                {!snapshot.authenticated ? (
                  <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                    <span>Already subscribed?</span>
                    <Link
                      href="/login?next=/dashboard"
                      onClick={closeSubscriptionModal}
                      className="text-emerald-300 hover:text-emerald-200 font-bold transition-colors"
                    >
                      Sign In
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                    <span>Signed in as {snapshot.user?.email}</span>
                    <Link
                      href="/dashboard"
                      onClick={closeSubscriptionModal}
                      className="text-cyan-300 hover:text-cyan-200 font-bold transition-colors"
                    >
                      Dashboard
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </SubscriptionContext.Provider>
  );
}

export function useSubscriptions(): SubscriptionContextValue {
  return useContext(SubscriptionContext);
}
