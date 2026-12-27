import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import ReportsFormClient from './ReportsFormClient';

export const metadata: Metadata = {
  title: 'Report an Issue — My Mickey AI',
  description:
    'Report inappropriate activity, abuse, security vulnerabilities, copyright concerns, or policy violations on My Mickey AI (https://mymickey.ai).',
};

export default function ReportsPage() {
  return (
    <StandaloneHudShell
      badge="TRUST & SAFETY // REPORTS"
      title="Report Inappropriate Activity"
      subtitle="Last updated: December 27, 2026 · Help My Mickey AI (Digital Friend Zone) maintain a safe, trustworthy, and compliant platform."
      maxWidthClass="max-w-4xl"
    >
      <ReportsFormClient />
    </StandaloneHudShell>
  );
}
