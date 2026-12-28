import type { Metadata } from 'next';
import { getRules } from '@/damage';
import { Calculator } from '@/features/calculator/calculator';

export const metadata: Metadata = {
  title: 'Damage calculator',
  description: 'How much damage any Deadlock hero does to any other, with their items, levels, ability upgrades and distance.',
};

export default async function CalculatorPage() {
  return <Calculator rules={await getRules()} />;
}
