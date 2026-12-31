import React from 'react';
import Link from 'next/link';
import HomeNavActions from '../home/HomeNavActions';

interface StandaloneHudShellProps {
  badge: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  centerHeader?: boolean;
  children: React.ReactNode;
}

export default function StandaloneHudShell({
  badge,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  centerHeader = false,
  children,
}: StandaloneHudShellProps) {
  const isCompact = maxWidthClass === 'max-w-md' || maxWidthClass === 'max-w-lg';
  const innerWidthClass = isCompact ? maxWidthClass : 'max-w-6xl';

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

      {/* Sticky Shared Centered Brand Header (Logo Left | MY MICKEY AI + Digital Friend Zone Center | Borderless Login Ripple Right) */}
      <header
        data-public-header="true"
        className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/45 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
      >
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/50 to-[#00ff88]/75"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-12 py-3 grid grid-cols-3 items-center gap-2">
          {/* Left: Circular My Mickey AI Logo */}
          <Link
            href="/home"
            aria-label="My Mickey AI Home"
            className="justify-self-start inline-flex items-center group shrink-0"
          >
            <img
              src="/mickey-icon.png"
              alt="My Mickey AI"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full shadow-[0_0_16px_rgba(34,211,238,0.34)] group-hover:scale-105 transition-transform"
            />
          </Link>

          {/* Center: MY MICKEY AI + Digital Friend Zone */}
          <div className="justify-self-center text-center leading-tight min-w-0">
            <div className="text-[11px] sm:text-sm font-bold tracking-[0.2em] uppercase text-cyan-200 drop-shadow-[0_0_10px_rgba(34,211,238,0.28)] whitespace-nowrap">
              MY MICKEY AI
            </div>
            <div className="mt-0.5 text-[8.5px] sm:text-[9.5px] tracking-[0.18em] uppercase text-emerald-300/85 whitespace-nowrap">
              Digital Friend Zone
            </div>
          </div>

          {/* Right: Borderless LOGIN + Clickable Ripple Icon */}
          <div className="justify-self-end">
            <HomeNavActions minimal />
          </div>
        </div>
      </header>

      {/* Main Full Edge-to-Edge Glass Panel */}
      <main className="relative z-10 flex-1 flex flex-col w-full px-0 py-0">
        <div
          data-hud-fullbleed="true"
          className={`relative w-full flex-1 flex flex-col ${isCompact ? 'justify-center' : 'justify-start'} rounded-none border-x-0 border-y border-white/10 bg-black/25 backdrop-blur-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]`}
        >
          {/* Electric top wire accent */}
          <div
            className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/75"
            aria-hidden="true"
          />

          <div className={`w-full ${innerWidthClass} mx-auto px-6 md:px-12 py-10 sm:py-14 space-y-6`}>
            <div className={`space-y-2 ${isCompact || centerHeader ? 'text-center flex flex-col items-center' : ''}`}>
              <div className="inline-flex items-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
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

      {/* Footer (Clean Plain Text Links) */}
      <footer className="relative z-10 border-t border-white/10 bg-black/35 backdrop-blur-sm py-4 px-4 text-center text-[10px] text-slate-400 tracking-[0.14em] uppercase">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <span>&copy; 2026 My Mickey AI</span>
          <span>·</span>
          <Link href="/home" className="text-slate-300 hover:text-cyan-300 transition-colors">
            Home
          </Link>
          <span>·</span>
          <Link href="/about" className="text-slate-300 hover:text-emerald-300 transition-colors">
            About
          </Link>
          <span>·</span>
          <Link href="/faqs" className="text-slate-300 hover:text-cyan-300 transition-colors">
            FAQs
          </Link>
          <span>·</span>
          <Link href="/details-tools" className="text-slate-300 hover:text-cyan-300 transition-colors">
            AI Tools
          </Link>
          <span>·</span>
          <Link href="/details-lab" className="text-slate-300 hover:text-purple-300 transition-colors">
            AI Lab
          </Link>
          <span>·</span>
          <Link href="/details-toolkit" className="text-slate-300 hover:text-emerald-300 transition-colors">
            Tools Kit
          </Link>
          <span>·</span>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-300 transition-colors">
            Pricing
          </Link>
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
