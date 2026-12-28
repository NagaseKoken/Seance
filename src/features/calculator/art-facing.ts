import type { Side } from './fight-state';

const LOOKS_LEFT = new Set([
  'abrams', 'apollo', 'bebop', 'celeste', 'deadman-danny', 'drifter', 'dynamo', 'haze', 'holliday', 'infernus',
  'kelvin', 'lash', 'rat-king', 'shiv', 'the-doorman', 'venator', 'vindicta', 'violet', 'viscous', 'vyper', 'yamato',
]);
const LOOKS_RIGHT = new Set([
  'billy', 'grey-talon', 'ivy', 'lady-geist', 'mcginnis', 'mina', 'mo-and-krill', 'nurse-harrow', 'paige', 'victor',
]);

export const looksAway = ({ slug, side }: { slug: string; side: Side }): boolean =>
  (side === 'me' ? LOOKS_LEFT : LOOKS_RIGHT).has(slug);
