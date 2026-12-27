export const KINDS = ['weapon', 'vitality', 'spirit'] as const;

export type Kind = (typeof KINDS)[number];
export type Price = number;

export interface Stat {
  label: string;
  value: string;
}

export interface Item {
  id: number;
  slug: string;
  name: string;
  price: Price;
  kind: Kind;
  description: string;
  stats: Stat[];
  buildsFrom: string[];
  pressToUse: boolean;
  cooldownSeconds: number | null;
  icon: string;
}

export interface Hero {
  id: number;
  slug: string;
  name: string;
  portrait: string;
  lettering: string;
}
