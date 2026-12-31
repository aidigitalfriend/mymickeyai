import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import FaqsAccordionClient from './FaqsAccordionClient';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions (FAQs) — My Mickey AI',
  description:
    'Find clear answers about My Mickey AI plans ($5/day Daily Pass & multi-month subscriptions), Stripe billing, /mint AI chat & Live Voice, AI Personas, Tools Kit (50 security modules), AI Tools, AI Lab, privacy, and terms.',
};

export default function FaqsPage() {
  return (
    <StandaloneHudShell
      badge="HELP CENTER // FREQUENTLY ASKED QUESTIONS"
      title="My Mickey AI — FAQs"
      subtitle="Select any topic banner below to expand detailed answers covering workspace usage, billing, AI Personas, Tools Kit, AI Tools, AI Lab, privacy, and acceptable use."
      maxWidthClass="max-w-5xl"
      centerHeader
    >
      <FaqsAccordionClient />
    </StandaloneHudShell>
  );
}
