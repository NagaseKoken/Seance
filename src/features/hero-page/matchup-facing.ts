type Side = 'left' | 'right';

const LOOKS_LEFT = new Set(['calico', 'dynamo', 'holliday', 'lash', 'mirage', 'mo-and-krill', 'shiv', 'solomon', 'the-doorman', 'vindicta', 'vyper']);
const LOOKS_RIGHT = new Set([
  'abrams',
  'apollo',
  'bebop',
  'billy',
  'celeste',
  'grey-talon',
  'infernus',
  'ivy',
  'kelvin',
  'lady-geist',
  'mina',
  'nurse-harrow',
  'paige',
  'rem',
  'silver',
  'sinclair',
  'victor',
  'violet',
  'viscous',
  'warden',
  'yamato',
]);

export const isTurnedAway = (slug: string, target: Side): boolean =>
  (target === 'left' ? LOOKS_RIGHT : LOOKS_LEFT).has(slug);
