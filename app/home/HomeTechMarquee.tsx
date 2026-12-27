import React from 'react';

interface StackItem {
  name: string;
  accentClass: string;
  icon: React.ReactNode;
}

const ROW_1_STACK: StackItem[] = [
  {
    name: 'Python',
    accentClass: 'hover:border-sky-400/50 hover:shadow-[0_0_18px_rgba(56,189,248,0.16)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#38bdf8"
          d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v2h3.9v.7H6.6S4 6.2 4 10.3c0 4.1 2.3 4 2.3 4h1.4v-1.9s-.1-2.3 2.2-2.3h3.9s2.2 0 2.2-2.1V4.2S16.3 2 11.9 2Zm-2.1 1.3a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Z"
        />
        <path
          fill="#fbbf24"
          d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-2H12v-.7h5.4S20 17.8 20 13.7c0-4.1-2.3-4-2.3-4h-1.4v1.9s.1 2.3-2.2 2.3h-3.9s-2.2 0-2.2 2.1v3.8S7.7 22 12.1 22Zm2.1-1.3a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z"
        />
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    accentClass: 'hover:border-blue-400/50 hover:shadow-[0_0_18px_rgba(96,165,250,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#3178c6" />
        <path
          fill="#ffffff"
          d="M7.2 12.3H5v-1.5h6.1v1.5H8.9V18H7.2v-5.7Zm5.2 4.1c.6.4 1.4.6 2.1.6.8 0 1.3-.3 1.3-.8 0-.5-.4-.8-1.4-1.1-1.5-.5-2.3-1.2-2.3-2.3 0-1.4 1.2-2.3 3-2.3.9 0 1.7.2 2.2.5l-.5 1.4c-.4-.2-1-.4-1.7-.4-.8 0-1.2.3-1.2.7 0 .5.5.7 1.6 1.1 1.5.5 2.2 1.2 2.2 2.4 0 1.4-1.1 2.4-3.2 2.4-1 0-2-.3-2.5-.6l.4-1.6Z"
        />
      </svg>
    ),
  },
  {
    name: 'JavaScript',
    accentClass: 'hover:border-amber-400/50 hover:shadow-[0_0_18px_rgba(251,191,36,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#f7df1e" />
        <path
          fill="#111827"
          d="M9.6 10.6h1.7v5.1c0 1.9-.9 2.8-2.6 2.8-.7 0-1.4-.1-1.9-.4l.4-1.4c.3.2.7.3 1.2.3.7 0 1.2-.3 1.2-1.4v-5Zm3.3 5.7c.5.3 1.3.6 2.1.6.8 0 1.3-.3 1.3-.8s-.4-.7-1.4-1.1c-1.4-.5-2.2-1.2-2.2-2.3 0-1.3 1.1-2.3 2.9-2.3.9 0 1.6.2 2.1.5l-.5 1.4c-.4-.2-.9-.4-1.6-.4-.7 0-1.1.3-1.1.7s.4.7 1.5 1.1c1.4.5 2.1 1.2 2.1 2.3 0 1.4-1.1 2.4-3.1 2.4-1 0-1.9-.3-2.5-.6l.3-1.5Z"
        />
      </svg>
    ),
  },
  {
    name: 'Next.js',
    accentClass: 'hover:border-slate-300/50 hover:shadow-[0_0_18px_rgba(226,232,240,0.16)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.4" />
        <path
          d="M8.5 16V8.5l8.3 10.7M15.5 8.5v5.3"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    ),
  },
  {
    name: 'React',
    accentClass: 'hover:border-cyan-400/55 hover:shadow-[0_0_18px_rgba(34,211,238,0.2)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="1.9" fill="#61dafb" />
        <g fill="none" stroke="#61dafb" strokeWidth="1.3">
          <ellipse cx="12" cy="12" rx="9" ry="3.7" />
          <ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(120 12 12)" />
        </g>
      </svg>
    ),
  },
  {
    name: 'Node.js',
    accentClass: 'hover:border-emerald-400/55 hover:shadow-[0_0_18px_rgba(52,211,153,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z"
          fill="#14532d"
          stroke="#4ade80"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 14.5v-5l5 5v-5"
          fill="none"
          stroke="#dcfce7"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'HTML5',
    accentClass: 'hover:border-orange-400/55 hover:shadow-[0_0_18px_rgba(251,146,60,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path fill="#e34f26" d="M4 3h16l-1.5 16L12 21l-6.5-2L4 3Z" />
        <path
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16 7.5H8.5l.4 4h6.7l-.5 4.3-3.1.9-3.1-.9-.2-2"
        />
      </svg>
    ),
  },
  {
    name: 'CSS3',
    accentClass: 'hover:border-sky-400/55 hover:shadow-[0_0_18px_rgba(56,189,248,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path fill="#264de4" d="M4 3h16l-1.5 16L12 21l-6.5-2L4 3Z" />
        <path
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8.3 7.5H16l-.5 4H9.2m6.1 0-.4 4.2-2.9.9-2.9-.9-.2-1.8"
        />
      </svg>
    ),
  },
  {
    name: 'Tailwind CSS',
    accentClass: 'hover:border-cyan-400/55 hover:shadow-[0_0_18px_rgba(34,211,238,0.2)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#38bdf8"
          d="M12 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.7 1.9 1.3 1 1 2.1 2.2 4.6 2.2 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.7-1.9-1.3C15.6 7.2 14.5 6 12 6ZM7 12c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.7 1.9 1.3 1 1 2.1 2.2 4.6 2.2 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.7-1.9-1.3C10.6 13.2 9.5 12 7 12Z"
        />
      </svg>
    ),
  },
  {
    name: 'Docker',
    accentClass: 'hover:border-sky-400/55 hover:shadow-[0_0_18px_rgba(56,189,248,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#38bdf8"
          d="M5 10h2.4v2.2H5V10Zm3 0h2.4v2.2H8V10Zm3 0h2.4v2.2H11V10Zm3 0h2.4v2.2H14V10Zm-6-2.7h2.4v2.2H8V7.3Zm3 0h2.4v2.2H11V7.3Zm0-2.7h2.4v2.2H11V4.6ZM2.6 13.2h15.7c.7-.1 1.4-.5 1.8-1.1.5.4.9 1.2.8 2-.2 2.8-2.8 5.2-7.8 5.2-5.4 0-9.6-2.2-10.5-6.1Z"
        />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    accentClass: 'hover:border-slate-300/50 hover:shadow-[0_0_18px_rgba(226,232,240,0.16)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#e2e8f0"
          d="M12 2.3a9.7 9.7 0 0 0-3.1 18.9c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.1-3.3-1.1-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.6-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.5 1 2.6 0 3.8-2.3 4.6-4.5 4.9.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.7 9.7 0 0 0 12 2.3Z"
        />
      </svg>
    ),
  },
  {
    name: 'VS Code',
    accentClass: 'hover:border-sky-400/55 hover:shadow-[0_0_18px_rgba(56,189,248,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#38bdf8"
          d="M17.4 3.2 9.4 10.6 5.4 7.5 3.5 8.6l3.4 3.4-3.4 3.4 1.9 1.1 4-3.1 8 7.4 3.1-1.5V4.7l-3.1-1.5Zm-.3 4.7v8.2L12.6 12l4.5-4.1Z"
        />
      </svg>
    ),
  },
];

const ROW_2_STACK: StackItem[] = [
  {
    name: 'Cloudflare',
    accentClass: 'hover:border-amber-400/55 hover:shadow-[0_0_18px_rgba(251,146,60,0.2)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#f97316"
          d="M16.8 17.5H6.2a3.3 3.3 0 0 1-.4-6.5 4.8 4.8 0 0 1 9.2-1.1 3.7 3.7 0 0 1 1.8 7.6Z"
        />
        <path fill="#fbbf24" d="M17.2 12.2a2.9 2.9 0 0 1 2.7 5.3h-3.6l.9-5.3Z" />
      </svg>
    ),
  },
  {
    name: 'Cloudflare D1',
    accentClass: 'hover:border-orange-400/55 hover:shadow-[0_0_18px_rgba(251,146,60,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <ellipse cx="12" cy="6.5" rx="7" ry="2.7" fill="#f97316" opacity="0.9" />
        <path
          d="M5 6.5v5c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7v-5M5 11.5v5c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7v-5"
          fill="none"
          stroke="#fb923c"
          strokeWidth="1.6"
        />
      </svg>
    ),
  },
  {
    name: 'Cloudflare R2',
    accentClass: 'hover:border-amber-400/55 hover:shadow-[0_0_18px_rgba(251,191,36,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z"
          fill="#451a03"
          stroke="#fbbf24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M4 7.5 12 12l8-4.5M12 12v9" fill="none" stroke="#f97316" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    name: 'PostgreSQL',
    accentClass: 'hover:border-sky-400/55 hover:shadow-[0_0_18px_rgba(56,189,248,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="#60a5fa"
          d="M12 3.2c-4.4 0-7.5 2.8-7.5 6.6 0 2.7 1.3 5 3.4 5.9l.5 4.2 2.4-2.1c.4.1.8.1 1.2.1 4.4 0 7.5-2.8 7.5-6.6v-1.5c0-3.8-3.1-6.6-7.5-6.6Zm-2.2 6a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Zm4.6 0a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z"
        />
      </svg>
    ),
  },
  {
    name: 'SQLite',
    accentClass: 'hover:border-cyan-400/55 hover:shadow-[0_0_18px_rgba(34,211,238,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="4" y="3.5" width="16" height="17" rx="3" fill="#082f49" stroke="#38bdf8" strokeWidth="1.4" />
        <path d="M8 9h8M8 12.5h8M8 16h5" stroke="#67e8f9" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Redis',
    accentClass: 'hover:border-rose-400/55 hover:shadow-[0_0_18px_rgba(251,113,133,0.2)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path fill="#f43f5e" d="m12 4 8.5 3.6L12 11.2 3.5 7.6 12 4Z" />
        <path
          fill="none"
          stroke="#fb7185"
          strokeWidth="1.5"
          strokeLinejoin="round"
          d="m3.5 11.8 8.5 3.6 8.5-3.6M3.5 15.8l8.5 3.6 8.5-3.6"
        />
      </svg>
    ),
  },
  {
    name: 'Stripe',
    accentClass: 'hover:border-violet-400/55 hover:shadow-[0_0_18px_rgba(167,139,250,0.22)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#635bff" />
        <path
          fill="#ffffff"
          d="M11.6 10.1c0-.6.5-.9 1.3-.9 1.1 0 2.5.4 3.5 1V7.4c-1.2-.5-2.3-.7-3.5-.7-2.8 0-4.7 1.5-4.7 3.9 0 3.7 5 3.1 5 4.7 0 .7-.6 1-1.5 1-1.3 0-2.8-.5-4-1.2v2.9c1.3.6 2.7.9 4 .9 2.9 0 4.9-1.4 4.9-3.9 0-4-5-3.3-5-4.9Z"
        />
      </svg>
    ),
  },
  {
    name: 'Resend',
    accentClass: 'hover:border-emerald-400/55 hover:shadow-[0_0_18px_rgba(52,211,153,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="#090d16" stroke="#e2e8f0" strokeWidth="1.4" />
        <path
          d="M8.5 16.5v-9h4.1a2.5 2.5 0 0 1 0 5H8.5m3.6 0 3.6 4"
          fill="none"
          stroke="#6ee7b7"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Google Cloud',
    accentClass: 'hover:border-blue-400/55 hover:shadow-[0_0_18px_rgba(96,165,250,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          fill="none"
          stroke="#4285f4"
          strokeWidth="2"
          strokeLinecap="round"
          d="M7.5 17.5H16a4 4 0 0 0 .8-7.9"
        />
        <path
          fill="none"
          stroke="#ea4335"
          strokeWidth="2"
          strokeLinecap="round"
          d="M16.8 9.6A5.2 5.2 0 0 0 7.4 8.5"
        />
        <path
          fill="none"
          stroke="#fbbc05"
          strokeWidth="2"
          strokeLinecap="round"
          d="M7.4 8.5A4.2 4.2 0 0 0 4.2 15"
        />
        <path
          fill="none"
          stroke="#34a853"
          strokeWidth="2"
          strokeLinecap="round"
          d="M4.2 15a4.2 4.2 0 0 0 3.3 2.5"
        />
      </svg>
    ),
  },
  {
    name: 'Google Play',
    accentClass: 'hover:border-emerald-400/55 hover:shadow-[0_0_18px_rgba(52,211,153,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path fill="#34a853" d="M5 4.2 14.2 12 5 19.8a1.4 1.4 0 0 1-.5-1.1V5.3c0-.5.2-.8.5-1.1Z" />
        <path fill="#4285f4" d="m5 4.2 10.6 5.9-1.4 1.9L5 4.2Z" />
        <path fill="#fbbc05" d="m14.2 12 1.4-1.9 3.6 2c.9.5.9 1.3 0 1.8l-3.6 2-1.4-3.9Z" />
        <path fill="#ea4335" d="m14.2 12 1.4 3.9L5 19.8 14.2 12Z" />
      </svg>
    ),
  },
  {
    name: 'OAuth 2.0',
    accentClass: 'hover:border-cyan-400/55 hover:shadow-[0_0_18px_rgba(34,211,238,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
          d="M12 3 19 6v5.5c0 4.3-3 7.7-7 9.5-4-1.8-7-5.2-7-9.5V6l7-3Z"
          fill="#082f49"
          stroke="#22d3ee"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="11" r="2" fill="#67e8f9" />
        <path d="M12 13v3" stroke="#67e8f9" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Linux',
    accentClass: 'hover:border-amber-400/55 hover:shadow-[0_0_18px_rgba(251,191,36,0.18)]',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" fill="#111827" stroke="#fbbf24" strokeWidth="1.4" />
        <path
          d="m7.5 9.5 3 2.5-3 2.5M12.5 14.5h4"
          fill="none"
          stroke="#fde68a"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

function MarqueeRow({
  items,
  direction,
}: {
  items: StackItem[];
  direction: 'left' | 'right';
}) {
  const animClass = direction === 'left' ? 'home-marquee-left' : 'home-marquee-right';
  const duration = direction === 'left' ? '72s' : '80s';
  // Double each half so the seamless 50% loop covers even 3440px+ ultrawide screens edge-to-edge with zero gaps
  const halfItems = [...items, ...items];

  return (
    <div className="w-full overflow-hidden py-1">
      <div
        className={`home-marquee-track flex w-max gap-3 ${animClass}`}
        style={{ animationDuration: duration }}
      >
        {[0, 1].map((dupIdx) => (
          <div
            key={dupIdx}
            aria-hidden={dupIdx === 1}
            className="flex items-center gap-3 shrink-0"
          >
            {halfItems.map((item, itemIdx) => (
              <div
                key={`${dupIdx}-${itemIdx}-${item.name}`}
                className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-white/10 bg-black/25 backdrop-blur-[2px] shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-all duration-200 select-none ${item.accentClass}`}
              >
                {item.icon}
                <span className="text-[11px] sm:text-xs font-semibold tracking-[0.08em] text-[#dbeafe] whitespace-nowrap">
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomeTechMarquee() {
  return (
    <section
      aria-label="Powered by and built with modern stack"
      className="w-full py-6 sm:py-8 overflow-x-clip"
    >
      <div className="w-full space-y-3.5">
        <div className="px-4 flex items-center justify-center gap-3">
          <span
            className="h-[1px] w-10 sm:w-16 bg-gradient-to-r from-transparent to-cyan-400/50"
            aria-hidden="true"
          />
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300/90 text-center">
            POWERED BY &amp; BUILT WITH MODERN STACK
          </span>
          <span
            className="h-[1px] w-10 sm:w-16 bg-gradient-to-l from-transparent to-emerald-400/50"
            aria-hidden="true"
          />
        </div>

        <div className="relative w-full border-y border-white/10 bg-black/20 backdrop-blur-[2px] py-4 space-y-3 shadow-[0_14px_38px_rgba(0,0,0,0.35)] overflow-hidden">
          <div
            className="pointer-events-none absolute top-0 left-0 h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/65 via-violet-400/45 to-[#00ff88]/65"
            aria-hidden="true"
          />
          <MarqueeRow items={ROW_1_STACK} direction="left" />
          <MarqueeRow items={ROW_2_STACK} direction="right" />
          <div
            className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-[#00ff88]/50 via-cyan-400/35 to-violet-400/50"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
