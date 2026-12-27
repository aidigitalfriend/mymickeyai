import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import CookiePolicyClient from './CookiePolicyClient';

export const metadata: Metadata = {
  title: 'Cookie Policy — My Mickey AI',
  description:
    'Cookie Policy explaining how My Mickey AI (https://mymickey.ai), operated by Digital Friend Zone, uses essential cookies, first-party analytics, and local storage.',
};

export default function CookiePolicyPage() {
  return (
    <StandaloneHudShell
      badge="LEGAL // COOKIE POLICY"
      title="Cookie Policy"
      subtitle="Last updated: December 27, 2026 • Effective Date: December 27, 2026 · My Mickey AI (operated by Digital Friend Zone)"
      maxWidthClass="max-w-4xl"
    >
      <CookiePolicyClient />
    </StandaloneHudShell>
  );
}
