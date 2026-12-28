import { z } from 'zod';
import { describe } from './describe';
import { KINDS, type Hero, type Item } from './schema';
import { readCooldown, readOfficialWording, readStats, tooltipShape } from './tooltip';

export const FEWEST_ITEMS = 100;
export const FEWEST_HEROES = 30;

const normalShopIcon = z.string().regex(new RegExp(`/images/items/(?:${KINDS.join('|')})/`));

const entries = z.array(z.unknown());

const inNormalShop = z
  .object({
    type: z.literal('upgrade'),
    shopable: z.literal(true),
    disabled: z.literal(false).nullish(),
    item_slot_type: z.enum(KINDS),
    shop_image_webp: normalShopIcon,
    name: z.string(),
    class_name: z.string(),
  })
  .refine(({ name, class_name }) => name !== class_name);

const shopItem = z.object({
  id: z.number(),
  name: z.string(),
  class_name: z.string(),
  cost: z.number().positive(),
  item_slot_type: z.enum(KINDS),
  shop_image_webp: z.url(),
  component_items: z.array(z.string()).nullish(),
  ...tooltipShape,
});

const playable = z.object({ player_selectable: z.literal(true), disabled: z.literal(false).nullish() });

const playableHero = z.object({
  id: z.number(),
  name: z.string(),
  images: z.object({ icon_hero_card_webp: z.url(), name_image: z.url() }),
});

export const toSlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-');

export const readableItems = (response: unknown): unknown[] =>
  entries.parse(response).filter((entry) => inNormalShop.safeParse(entry).success && shopItem.safeParse(entry).success);

export const readableHeroes = (response: unknown): unknown[] =>
  entries.parse(response).filter((entry) => playable.safeParse(entry).success && playableHero.safeParse(entry).success);

export function requireAtLeast<T>({ fewest, found, what }: { fewest: number; found: T[]; what: string }): T[] {
  if (found.length < fewest) throw new Error(`Deadlock API returned only ${found.length} ${what}`);
  return found;
}

export function parseItems(response: unknown): Item[] {
  const listed = z.array(shopItem).parse(entries.parse(response).filter((entry) => inNormalShop.safeParse(entry).success));
  const slugs = new Map(listed.map(({ class_name, name }) => [class_name, toSlug(name)]));
  const items = listed.map((raw) => ({
    id: raw.id,
    slug: toSlug(raw.name),
    name: raw.name,
    price: raw.cost,
    kind: raw.item_slot_type,
    description: describe({ name: raw.name, official: readOfficialWording(raw) }),
    stats: readStats(raw),
    buildsFrom: (raw.component_items ?? []).flatMap((part) => slugs.get(part) ?? []),
    pressToUse: raw.is_active_item,
    cooldownSeconds: readCooldown(raw),
    icon: raw.shop_image_webp,
  }));
  return requireAtLeast({ fewest: FEWEST_ITEMS, found: items, what: 'shop items' }).toSorted(
    (a, b) => a.price - b.price || a.name.localeCompare(b.name, 'en'),
  );
}

export function parseHeroes(response: unknown): Hero[] {
  const heroes = z
    .array(playableHero)
    .parse(entries.parse(response).filter((entry) => playable.safeParse(entry).success))
    .map(({ id, name, images }) => ({ id, slug: toSlug(name), name, portrait: images.icon_hero_card_webp, lettering: images.name_image }));
  return requireAtLeast({ fewest: FEWEST_HEROES, found: heroes, what: 'heroes' }).toSorted((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  );
}
