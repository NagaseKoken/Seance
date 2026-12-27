const PLAIN_TERMS: readonly (readonly [RegExp, string])[] = [
  [/Weapon Damage/, 'Gun Damage'],
  [/Bullet Velocity/, 'Bullet Speed'],
  [/Bullet Lifesteal/, 'Bullet Healing'],
  [/Spirit Lifesteal/, 'Ability Healing'],
  [/Barrier/, 'Shield'],
  [/^Max Ammo$/, 'Ammo'],
  [/^Health Regen$/, 'Healing per Second'],
  [/^Total HP Regen$/, 'Total Healing'],
  [/^Stamina$/, 'Dashes'],
  [/^Stamina Recovery$/, 'Dash Recovery'],
  [/^Ability Cooldown Reduction$/, 'Shorter Cooldowns'],
  [/^Cast Range$/, 'Range'],
  [/^Duration$/, 'Lasts'],
  [/^Proc Chance$/, 'Chance'],
  [/\bNPCs\b/, 'Creatures'],
];

export const inPlainTerms = (label: string): string =>
  PLAIN_TERMS.reduce((text, [term, plain]) => text.replace(term, plain), label);

export const toLowerWords = (text: string): string =>
  text.replace(/[A-Za-z]+/g, (word) => (/[A-Z].*[A-Z]/.test(word) ? word : word.toLowerCase()));

export function toSentenceCase(text: string): string {
  const lower = toLowerWords(text);
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
