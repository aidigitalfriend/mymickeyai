'use client';

/**
 * My Mickey AI — Production Client Analytics Service
 * Non-blocking, privacy-conscious, batched event & session tracking persisted in Cloudflare D1.
 *
 * Tracks:
 *  - Persistent anonymous visitor_id (localStorage + first-party cookie `mymickey_visitor`)
 *  - Per-tab/visit session_id (sessionStorage) with heartbeat & duration tracking
 *  - Automatic route page_views with time_spent_ms and max_scroll_depth_pct (25/50/75/100%)
 *  - Delegated clicks ([data-track], nav links, buttons, CTAs)
 *  - Explicit product events (tool_open, tool_run, lab_open, lab_run, plan_click, checkout_start,
 *    login_success, signup, image_generate, file_upload, search, error)
 *  - Pricing & subscription funnel events (viewed_pricing, selected_plan, checkout_started, etc.)
 *  - Reliable batched flushing every ~4s + on pagehide / visibilitychange via navigator.sendBeacon
 *    with fetch(..., { keepalive: true }) fallback.
 */

export type AnalyticsEventType =
  | 'click'
  | 'scroll'
  | 'tool_open'
  | 'tool_run'
  | 'lab_open'
  | 'lab_run'
  | 'search'
  | 'plan_click'
  | 'checkout_start'
  | 'login_success'
  | 'signup'
  | 'image_generate'
  | 'file_upload'
  | 'error'
  | string;

export type PlanEventAction =
  | 'viewed_pricing'
  | 'selected_plan'
  | 'checkout_started'
  | 'activated'
  | 'upgraded'
  | 'cancelled'
  | 'expired';

interface QueuedEvent {
  type: 'event';
  eventType: string;
  targetId?: string | null;
  elementName?: string | null;
  pagePath?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface QueuedPageView {
  type: 'page_view';
  id: string;
  path: string;
  pageTitle?: string;
  referrer?: string;
  timeSpentMs: number;
  maxScrollDepthPct: number;
  createdAt: string;
}

interface QueuedPlanEvent {
  type: 'plan_event';
  planId: string;
  action: PlanEventAction;
  amount?: number;
  currency?: string;
  provider?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

type QueueItem = QueuedEvent | QueuedPageView | QueuedPlanEvent;

const VISITOR_STORAGE_KEY = 'mymickey_visitor_id_v1';
const SESSION_STORAGE_KEY = 'mymickey_analytics_session_v1';
const VISITOR_COOKIE_NAME = 'mymickey_visitor';
const FLUSH_INTERVAL_MS = 4000;
const HEARTBEAT_INTERVAL_MS = 30000;
const MAX_BATCH_SIZE = 30;
const SCROLL_MILESTONES = [25, 50, 75, 100] as const;

function safeRandomId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // fallback below
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function setVisitorCookie(visitorId: string): void {
  if (typeof document === 'undefined') return;
  try {
    const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
    const secure = isHttps ? '; Secure' : '';
    document.cookie = `${VISITOR_COOKIE_NAME}=${encodeURIComponent(visitorId)}; Path=/; SameSite=Lax; Max-Age=31536000${secure}`;
  } catch {
    // Non-blocking
  }
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(`${name}=`)) {
        return decodeURIComponent(trimmed.slice(name.length + 1));
      }
    }
  } catch {
    // Non-blocking
  }
  return null;
}

class AnalyticsService {
  private visitorId: string | null = null;
  private sessionId: string | null = null;
  private sessionStartedAt = 0;
  private queue: QueueItem[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private initialized = false;
  private listenersBound = false;

  // Active page-view tracking state
  private currentPageViewId: string | null = null;
  private currentPagePath: string = '/';
  private currentPageTitle: string = '';
  private currentPageStartedAt = 0;
  private currentMaxScrollPct = 0;
  private reachedMilestones = new Set<number>();
  private utmParams: { utmSource?: string; utmMedium?: string; utmCampaign?: string } = {};

  public getVisitorId(): string {
    if (this.visitorId) return this.visitorId;
    if (typeof window === 'undefined') return 'ssr';
    try {
      const fromStorage = window.localStorage.getItem(VISITOR_STORAGE_KEY);
      const fromCookie = getCookie(VISITOR_COOKIE_NAME);
      const resolved = fromStorage || fromCookie || safeRandomId('vis');
      this.visitorId = resolved;
      try {
        window.localStorage.setItem(VISITOR_STORAGE_KEY, resolved);
      } catch {
        // Storage quota/private mode
      }
      setVisitorCookie(resolved);
      return resolved;
    } catch {
      this.visitorId = safeRandomId('vis');
      return this.visitorId;
    }
  }

  public getSessionId(): string {
    if (this.sessionId) return this.sessionId;
    if (typeof window === 'undefined') return 'ssr';
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { id?: string; startedAt?: number };
        if (parsed?.id) {
          this.sessionId = parsed.id;
          this.sessionStartedAt = parsed.startedAt || Date.now();
          return parsed.id;
        }
      }
      const id = safeRandomId('vses');
      this.sessionId = id;
      this.sessionStartedAt = Date.now();
      window.sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ id, startedAt: this.sessionStartedAt }),
      );
      return id;
    } catch {
      this.sessionId = safeRandomId('vses');
      this.sessionStartedAt = Date.now();
      return this.sessionId;
    }
  }

  public init(): void {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;
    try {
      this.getVisitorId();
      this.getSessionId();
      this.captureUtmFromUrl();
      this.sendSessionPing(false);
      this.bindGlobalListeners();
      this.startTimers();
    } catch {
      // Never block app boot
    }
  }

  private captureUtmFromUrl(): void {
    if (typeof window === 'undefined') return;
    try {
      const sp = new URLSearchParams(window.location.search);
      const utmSource = sp.get('utm_source') || undefined;
      const utmMedium = sp.get('utm_medium') || undefined;
      const utmCampaign = sp.get('utm_campaign') || undefined;
      if (utmSource || utmMedium || utmCampaign) {
        this.utmParams = { utmSource, utmMedium, utmCampaign };
      }
    } catch {
      // Ignore
    }
  }

  private startTimers(): void {
    if (typeof window === 'undefined') return;
    if (!this.flushTimer) {
      this.flushTimer = setInterval(() => {
        this.flush(false);
      }, FLUSH_INTERVAL_MS);
    }
    if (!this.heartbeatTimer) {
      this.heartbeatTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          this.sendSessionPing(false);
        }
      }, HEARTBEAT_INTERVAL_MS);
    }
  }

  private bindGlobalListeners(): void {
    if (typeof window === 'undefined' || this.listenersBound) return;
    this.listenersBound = true;

    let scrollTicking = false;
    const handleScroll = () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        this.measureScrollDepth();
      });
    };

    const handleClick = (ev: MouseEvent) => {
      try {
        const target = ev.target as HTMLElement | null;
        if (!target || typeof target.closest !== 'function') return;
        const trackedEl = target.closest<HTMLElement>('[data-track], a[href], button');
        if (!trackedEl) return;

        const explicitTrack = trackedEl.getAttribute('data-track');
        const tag = trackedEl.tagName.toLowerCase();
        const href = tag === 'a' ? trackedEl.getAttribute('href') : null;
        const rawLabel =
          trackedEl.getAttribute('data-track-label') ||
          trackedEl.getAttribute('aria-label') ||
          trackedEl.textContent?.replace(/\s+/g, ' ').trim() ||
          '';

        // Avoid noisy clicks on unlabeled generic icon buttons unless explicitly marked with data-track
        if (!explicitTrack && !rawLabel && !href) return;

        const targetId =
          explicitTrack ||
          trackedEl.id ||
          (href ? `link:${href.slice(0, 80)}` : `${tag}:${rawLabel.slice(0, 48).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`);

        this.trackEvent('click', {
          targetId: targetId.slice(0, 120),
          elementName: (rawLabel || explicitTrack || href || tag).slice(0, 120),
          metadata: {
            tag,
            ...(href ? { href: href.slice(0, 160) } : {}),
            ...(explicitTrack ? { dataTrack: explicitTrack } : {}),
          },
        });
      } catch {
        // Non-blocking
      }
    };

    const handleLifecycleFlush = () => {
      try {
        this.enqueueActivePageViewUpdate();
        this.sendSessionPing(true);
        this.flush(true);
      } catch {
        // Non-blocking
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        handleLifecycleFlush();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('click', handleClick, { capture: true, passive: true });
    window.addEventListener('pagehide', handleLifecycleFlush);
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  private measureScrollDepth(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    try {
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop || 0;
      const scrollHeight = Math.max(docEl.scrollHeight, document.body?.scrollHeight || 0);
      const viewport = window.innerHeight || docEl.clientHeight || 1;
      const scrollable = Math.max(1, scrollHeight - viewport);
      const pct =
        scrollHeight <= viewport + 24
          ? 100
          : Math.max(0, Math.min(100, Math.round(((scrollTop + viewport) / scrollHeight) * 100)));

      if (pct > this.currentMaxScrollPct) {
        this.currentMaxScrollPct = pct;
      }

      if (scrollable > 100) {
        for (const milestone of SCROLL_MILESTONES) {
          if (pct >= milestone && !this.reachedMilestones.has(milestone)) {
            this.reachedMilestones.add(milestone);
            this.trackEvent('scroll', {
              targetId: `scroll_${milestone}`,
              elementName: `Scroll ${milestone}%`,
              metadata: { depthPct: milestone },
            });
          }
        }
      }
    } catch {
      // Non-blocking
    }
  }

  private enqueueActivePageViewUpdate(): void {
    if (!this.currentPageViewId || !this.currentPageStartedAt) return;
    const elapsed = Math.max(0, Math.min(86_400_000, Date.now() - this.currentPageStartedAt));
    this.queue.push({
      type: 'page_view',
      id: this.currentPageViewId,
      path: this.currentPagePath,
      pageTitle: this.currentPageTitle || (typeof document !== 'undefined' ? document.title : ''),
      referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
      timeSpentMs: elapsed,
      maxScrollDepthPct: this.currentMaxScrollPct,
      createdAt: new Date(this.currentPageStartedAt).toISOString(),
    });
  }

  public trackPageView(path: string, title?: string): void {
    if (typeof window === 'undefined') return;
    try {
      this.init();
      // Finalize previous page view duration & scroll depth before starting the next
      if (this.currentPageViewId) {
        this.enqueueActivePageViewUpdate();
      }
      const cleanPath = (path || window.location.pathname || '/').slice(0, 200);
      this.currentPageViewId = safeRandomId('pv');
      this.currentPagePath = cleanPath;
      this.currentPageTitle = (title || (typeof document !== 'undefined' ? document.title : '') || '').slice(0, 160);
      this.currentPageStartedAt = Date.now();
      this.currentMaxScrollPct = 0;
      this.reachedMilestones.clear();

      this.queue.push({
        type: 'page_view',
        id: this.currentPageViewId,
        path: this.currentPagePath,
        pageTitle: this.currentPageTitle,
        referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        timeSpentMs: 0,
        maxScrollDepthPct: 0,
        createdAt: new Date(this.currentPageStartedAt).toISOString(),
      });

      this.sendSessionPing(false);
      if (this.queue.length >= 8) {
        this.flush(false);
      }
    } catch {
      // Non-blocking
    }
  }

  public trackEvent(
    eventType: AnalyticsEventType,
    opts?: {
      targetId?: string;
      elementName?: string;
      pagePath?: string;
      metadata?: Record<string, unknown>;
    },
  ): void {
    if (typeof window === 'undefined') return;
    try {
      this.init();
      this.queue.push({
        type: 'event',
        eventType: String(eventType).slice(0, 64),
        targetId: opts?.targetId?.slice(0, 120) || null,
        elementName: opts?.elementName?.slice(0, 140) || null,
        pagePath: (opts?.pagePath || this.currentPagePath || window.location.pathname || '/').slice(0, 200),
        metadata: opts?.metadata || {},
        createdAt: new Date().toISOString(),
      });
      if (this.queue.length >= 10) {
        this.flush(false);
      }
    } catch {
      // Non-blocking
    }
  }

  public trackPlanEvent(
    planId: string,
    action: PlanEventAction,
    opts?: {
      amount?: number;
      currency?: string;
      provider?: string;
      metadata?: Record<string, unknown>;
    },
  ): void {
    if (typeof window === 'undefined') return;
    try {
      this.init();
      this.queue.push({
        type: 'plan_event',
        planId: planId.slice(0, 64),
        action,
        amount: opts?.amount,
        currency: opts?.currency || 'USD',
        provider: opts?.provider || 'stripe',
        metadata: opts?.metadata || {},
        createdAt: new Date().toISOString(),
      });
      this.flush(false);
    } catch {
      // Non-blocking
    }
  }

  public identifySession(): void {
    if (typeof window === 'undefined') return;
    try {
      this.init();
      this.sendSessionPing(false);
    } catch {
      // Non-blocking
    }
  }

  private sendSessionPing(ended: boolean): void {
    if (typeof window === 'undefined') return;
    try {
      const payload = {
        visitorId: this.getVisitorId(),
        sessionId: this.getSessionId(),
        entryPage: this.currentPagePath || window.location.pathname || '/',
        exitPage: window.location.pathname || '/',
        durationMs: this.sessionStartedAt ? Math.max(0, Date.now() - this.sessionStartedAt) : 0,
        ended,
        referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        ...this.utmParams,
      };
      this.deliver('/api/analytics/session', payload, ended);
    } catch {
      // Non-blocking
    }
  }

  public flush(useBeacon = false): void {
    if (typeof window === 'undefined' || this.queue.length === 0) return;
    try {
      const batch = this.queue.splice(0, MAX_BATCH_SIZE);
      const pageViews: Array<Omit<QueuedPageView, 'type'>> = [];
      const events: Array<Omit<QueuedEvent, 'type'>> = [];
      const planEvents: Array<Omit<QueuedPlanEvent, 'type'>> = [];

      for (const item of batch) {
        if (item.type === 'page_view') {
          const { type: _t, ...rest } = item;
          pageViews.push(rest);
        } else if (item.type === 'plan_event') {
          const { type: _t, ...rest } = item;
          planEvents.push(rest);
        } else {
          const { type: _t, ...rest } = item;
          events.push(rest);
        }
      }

      const payload = {
        visitorId: this.getVisitorId(),
        sessionId: this.getSessionId(),
        referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        ...this.utmParams,
        pageViews,
        events,
        planEvents,
      };

      this.deliver('/api/analytics/track', payload, useBeacon);
    } catch {
      // Never throw or break UX
    }
  }

  private deliver(url: string, payload: Record<string, unknown>, preferBeacon: boolean): void {
    const body = JSON.stringify(payload);
    try {
      if (preferBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([body], { type: 'application/json' });
        const sent = navigator.sendBeacon(url, blob);
        if (sent) return;
      }
    } catch {
      // Fallback to keepalive fetch
    }

    try {
      void fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-id': this.getVisitorId(),
        },
        credentials: 'include',
        keepalive: true,
        body,
      }).catch(() => {});
    } catch {
      // Non-blocking
    }
  }
}

export const analytics = new AnalyticsService();
export default analytics;
