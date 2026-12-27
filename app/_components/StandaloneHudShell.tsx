import React from 'react';
import Link from 'next/link';

interface StandaloneHudShellProps {
  badge: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export default function StandaloneHudShell({
  badge,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  children,
}: StandaloneHudShellProps) {
  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#020408] text-[#e2f1ff] font-mono flex flex-col">
      {/* Background artwork + deep-dark smoked glass scrim */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.025) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
        aria-hidden="true"
      />

      {/* Sticky Shared Top Bar */}
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/40 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/75 via-violet-400/45 to-[#00ff88]/70"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link href="/home" className="flex items-center gap-2.5 group">
            <img
              src="/mickey-icon.png"
              alt="My Mickey AI"
              className="h-7 w-7 rounded-full border border-cyan-400/45 shadow-[0_0_12px_rgba(34,211,238,0.22)]"
            />
            <div className="leading-tight">
              <div className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-[#67e8f9] group-hover:text-white transition-colors">
                MY MICKEY AI
              </div>
              <div className="text-[9px] tracking-[0.22em] uppercase text-slate-400">
                MYMICKEY.AI
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-4 text-[10px] uppercase tracking-[0.16em] text-slate-400">
            <Link href="/home" className="hidden sm:inline hover:text-cyan-300 transition-colors">
              Home
            </Link>
            <Link href="/pricing" className="hover:text-cyan-300 transition-colors">
              Pricing
            </Link>
            <Link href="/privacy" className="hover:text-cyan-300 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-cyan-300 transition-colors">
              Terms
            </Link>
            <Link
              href="/mint"
              className="px-2.5 py-1 rounded-md border border-cyan-400/35 bg-cyan-950/30 text-cyan-300 hover:border-cyan-300 hover:text-white transition-colors"
            >
              Open App
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Centered HUD Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
        <div
          className={`relative w-full ${maxWidthClass} rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden`}
        >
          {/* Electric top wire accent */}
          <div
            className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/75"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute top-[1px] left-0 h-3 w-3 border-t border-l border-cyan-400/80"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute top-[1px] right-0 h-3 w-3 border-t border-r border-violet-400/70"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l border-cyan-400/60"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-emerald-400/70"
            aria-hidden="true"
          />

          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-cyan-400/35 bg-black/25 text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00ff88]" aria-hidden="true" />
                <span>{badge}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-[0.06em] bg-gradient-to-r from-cyan-300 via-[#e2f1ff] to-purple-300 bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(34,211,238,0.18)]">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-zinc-300/90 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {children}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-black/35 backdrop-blur-sm py-4 px-4 text-center text-[10px] text-slate-400 tracking-[0.14em] uppercase">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <span>&copy; 2026 My Mickey AI</span>
          <span>·</span>
          <Link href="/terms" className="text-slate-300 hover:text-cyan-300 transition-colors">
            Terms
          </Link>
          <span>·</span>
          <Link href="/privacy" className="text-slate-300 hover:text-cyan-300 transition-colors">
            Privacy
          </Link>
          <span>·</span>
          <Link href="/cookies" className="text-slate-300 hover:text-cyan-300 transition-colors">
            Cookies
          </Link>
          <span>·</span>
          <Link href="/refunds" className="text-slate-300 hover:text-cyan-300 transition-colors">
            Refunds
          </Link>
          <span>·</span>
          <Link href="/reports" className="text-slate-300 hover:text-amber-300 transition-colors">
            Report an Issue
          </Link>
          <span>·</span>
          <Link href="/delete-account" className="text-slate-300 hover:text-rose-300 transition-colors">
            Delete Account
          </Link>
          <span>·</span>
          <a href="mailto:support@mymickey.ai" className="text-cyan-300 hover:text-white transition-colors">
            support@mymickey.ai
          </a>
        </div>
      </footer>
    </div>
  );
}
