/**
 * Toast Notification System — Lightweight, zero-dependency
 * Uses React state + CSS animations (no zustand/framer-motion needed)
 */
import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
    id: string;
    type: ToastType;
    title: string;
    message?: string;
    duration?: number;
}

// Global toast state — simple pub/sub pattern
let toastListeners: Array<(toasts: ToastItem[]) => void> = [];
let toasts: ToastItem[] = [];

function notify() {
    toastListeners.forEach(fn => fn([...toasts]));
}

function addToast(item: Omit<ToastItem, 'id'>) {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    toasts = [...toasts, { ...item, id }].slice(-5);
    notify();
    // Auto-remove
    setTimeout(() => {
        toasts = toasts.filter(t => t.id !== id);
        notify();
    }, item.duration || 3500);
    return id;
}

/** Convenience functions — import and call from anywhere */
export const toast = {
    success: (title: string, message?: string) => addToast({ type: 'success', title, message }),
    error: (title: string, message?: string) => addToast({ type: 'error', title, message }),
    warning: (title: string, message?: string) => addToast({ type: 'warning', title, message }),
    info: (title: string, message?: string) => addToast({ type: 'info', title, message }),
};

const iconMap: Record<ToastType, React.ElementType> = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertTriangle,
    info: Info,
};

const colorMap: Record<
    ToastType,
    {
        border: string;
        icon: string;
        bg: string;
        corner: string;
        badge: string;
        glow: string;
        label: string;
        title: string;
    }
> = {
    success: {
        border: 'border-[#00ff88]/35',
        icon: 'text-[#00ff88]',
        bg: 'from-[#03100b] via-[#03060b] to-[#020408]',
        corner: 'border-[#00ff88]/70',
        badge: 'bg-[#03120c] border-[#00ff88]/35',
        glow: 'shadow-[0_12px_32px_rgba(0,0,0,0.85)]',
        label: 'SYS_OK',
        title: 'text-[#e2e8f0]',
    },
    error: {
        border: 'border-red-500/40',
        icon: 'text-red-400',
        bg: 'from-[#140507] via-[#080408] to-[#020408]',
        corner: 'border-red-400/70',
        badge: 'bg-[#140507] border-red-500/40',
        glow: 'shadow-[0_12px_32px_rgba(0,0,0,0.85)]',
        label: 'ERR_ALERT',
        title: 'text-[#e2e8f0]',
    },
    warning: {
        border: 'border-[#ffaa00]/40',
        icon: 'text-[#ffaa00]',
        bg: 'from-[#120c02] via-[#070608] to-[#020408]',
        corner: 'border-[#ffaa00]/70',
        badge: 'bg-[#120c02] border-[#ffaa00]/40',
        glow: 'shadow-[0_12px_32px_rgba(0,0,0,0.85)]',
        label: 'WARN_SIG',
        title: 'text-[#e2e8f0]',
    },
    info: {
        border: 'border-[#00f0ff]/35',
        icon: 'text-[#00f0ff]',
        bg: 'from-[#031018] via-[#03060b] to-[#020408]',
        corner: 'border-[#00f0ff]/70',
        badge: 'bg-[#031018] border-[#00f0ff]/35',
        glow: 'shadow-[0_12px_32px_rgba(0,0,0,0.85)]',
        label: 'INFO_LINK',
        title: 'text-[#e2e8f0]',
    },
};

/** Mount this once at app root */
const ToastContainer: React.FC = () => {
    const [items, setItems] = useState<ToastItem[]>([]);

    useEffect(() => {
        toastListeners.push(setItems);
        return () => { toastListeners = toastListeners.filter(fn => fn !== setItems); };
    }, []);

    const dismiss = useCallback((id: string) => {
        toasts = toasts.filter(t => t.id !== id);
        notify();
    }, []);

    if (items.length === 0) return null;

    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 pointer-events-none font-mono">
            {/* Inline Keyframes for HUD Slide-In */}
            <style>{`
                @keyframes toastHudIn {
                    from { opacity: 0; transform: translateX(18px) scale(0.96); }
                    to { opacity: 1; transform: translateX(0) scale(1); }
                }
            `}</style>

            {items.map(item => {
                const Icon = iconMap[item.type];
                const colors = colorMap[item.type];
                return (
                    <div
                        key={item.id}
                        style={{ animation: 'toastHudIn 0.28s cubic-bezier(0.16, 1, 0.3, 1)' }}
                        className={`pointer-events-auto relative flex items-start gap-3 px-4 py-3 rounded-xl border ${colors.border} bg-gradient-to-r ${colors.bg} ${colors.glow} max-w-sm overflow-hidden`}
                    >
                        {/* Corner Brackets */}
                        <span className={`absolute top-0 left-0 w-1.5 h-1.5 border-t border-l pointer-events-none ${colors.corner}`} />
                        <span className={`absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r pointer-events-none ${colors.corner}`} />

                        {/* Faint Scanline Strip */}
                        <div
                            className="absolute inset-0 pointer-events-none opacity-[0.025]"
                            style={{
                                backgroundImage:
                                    'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
                            }}
                            aria-hidden="true"
                        />

                        {/* Neon Icon Badge */}
                        <div className={`relative z-10 p-1.5 rounded-lg border shrink-0 mt-0.5 ${colors.badge}`}>
                            <Icon className={`w-4 h-4 ${colors.icon}`} />
                        </div>

                        {/* Text Content */}
                        <div className="relative z-10 flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <span className={`text-[8px] font-bold tracking-[0.2em] uppercase ${colors.icon}`}>
                                    {colors.label}
                                </span>
                                <span className="h-[1px] flex-1 bg-slate-800" />
                            </div>
                            <p className={`text-xs font-bold tracking-wider uppercase mt-0.5 ${colors.title}`}>
                                {item.title}
                            </p>
                            {item.message && (
                                <p className="text-[11px] text-[#64748b] mt-0.5 leading-snug break-words">
                                    {item.message}
                                </p>
                            )}
                        </div>

                        {/* Dismiss Button */}
                        <button
                            onClick={() => dismiss(item.id)}
                            aria-label="Dismiss notification"
                            className="relative z-10 shrink-0 p-1 rounded border border-transparent text-[#64748b] hover:text-red-400 hover:border-red-500/40 hover:bg-[#140507] transition-all"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
};

export default ToastContainer;