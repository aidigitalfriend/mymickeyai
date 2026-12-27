'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CanvasStudioPage() {
  const [content, setContent] = useState('');
  const router = useRouter();

  const closeCanvas = () => {
    if (window.parent !== window) {
      window.parent.postMessage('close-canvas-drawer', window.location.origin);
    } else {
      router.push('/mint');
    }
  };

  return (
    <main className="matrix-bg flex min-h-screen flex-col p-5 text-gray-200">
      <header className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
        <h1 className="text-sm font-semibold tracking-widest text-cyan-300">CANVAS STUDIO</h1>
        <button type="button" onClick={closeCanvas} className="rounded border border-white/15 px-3 py-1 text-xs hover:bg-white/10">
          Close
        </button>
      </header>
      <textarea
        aria-label="Canvas workspace"
        value={content}
        onChange={event => setContent(event.target.value)}
        placeholder="Write, plan, or paste workspace content..."
        className="min-h-0 flex-1 resize-none rounded-lg border border-white/10 bg-black/30 p-4 font-mono text-sm outline-none focus:border-cyan-500/60"
      />
    </main>
  );
}
