import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import PrivacyPolicyClient from './PrivacyPolicyClient';

export const metadata: Metadata = {
  title: 'Privacy Policy — My Mickey AI',
  description:
    'Global Privacy Policy for My Mickey AI web (https://mymickey.ai) and Android app (ai.mymickey.app), operated by Digital Friend Zone. Compliant with GDPR, CCPA/CPRA, CalOPPA, COPPA, PIPEDA, Thailand PDPA, Singapore PDPA, and UAE PDPL.',
};

export default function PrivacyPolicyPage() {
  return (
    <StandaloneHudShell
      badge="LEGAL // PRIVACY POLICY"
      title="Privacy Policy"
      subtitle="Last updated: December 27, 2026 • Effective Date: December 27, 2026 · My Mickey AI (https://mymickey.ai & Android ai.mymickey.app) · Operated by Digital Friend Zone"
      maxWidthClass="max-w-4xl"
    >
      <PrivacyPolicyClient />
    </StandaloneHudShell>
  );
}
