import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import TermsOfServiceClient from './TermsOfServiceClient';

export const metadata: Metadata = {
  title: 'Terms of Service — My Mickey AI',
  description:
    'Terms of Service governing use of My Mickey AI (https://mymickey.ai) and the My Mickey AI Android app (ai.mymickey.app), operated by Digital Friend Zone.',
};

export default function TermsOfServicePage() {
  return (
    <StandaloneHudShell
      badge="LEGAL // TERMS OF SERVICE"
      title="Terms of Service"
      subtitle="Last updated: December 27, 2026 • Effective Date: December 27, 2026 · My Mickey AI (operated by Digital Friend Zone)"
      maxWidthClass="max-w-4xl"
    >
      <TermsOfServiceClient />
    </StandaloneHudShell>
  );
}
