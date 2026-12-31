import type { Metadata } from 'next';
import FireworkShowClient from './FireworkShowClient';

export const metadata: Metadata = {
  title: 'Happy New Year 2027 — My Mickey AI',
  description: 'A Special New Year 2027 Fireworks Gift, crafted just for you by My Mickey AI.',
};

export default function FireworkPage() {
  return <FireworkShowClient />;
}
