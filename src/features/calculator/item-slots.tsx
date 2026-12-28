import type { Rules } from '@/damage/model';
import { ItemIcon } from '@/features/items/item-icon';
import { ITEM_SLOTS, type Shop, type Side } from './fight-state';
import { Icon } from './icons';
import { whole } from './number-text';

export type OpenShop = (place: { side: Side; slot: number; opener: HTMLElement }) => void;

export function ItemSlots({
  side,
  rules,
  owned,
  shop,
  onOpen,
}: {
  side: Side;
  rules: Rules;
  owned: readonly number[];
  shop: Shop | null;
  onOpen: OpenShop;
}) {
  const items = owned.flatMap((id) => rules.items.find((item) => item.id === id) ?? []);
  const spent = items.reduce((sum, { price }) => sum + price, 0);
  const openSlot = shop?.side === side ? shop.slot : null;

  return (
    <>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h3 className="text-[24px] font-bold">Items</h3>
        <span className="text-[19px] text-muted">{items.length > 0 ? `${whole(spent)} souls spent` : 'None yet'}</span>
      </div>
      <div className="mt-2 grid grid-cols-6 gap-[7px]">
        {Array.from({ length: ITEM_SLOTS }, (_, slot) => {
          const item = items[slot];
          const label = item ? `${item.name}. ${item.description}` : 'Add an item';
          return (
            <button
              key={slot}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={slot === openSlot}
              onClick={(event) => onOpen({ side, slot, opener: event.currentTarget })}
              className="grid aspect-square min-w-0 place-items-center rounded-[5px] bg-cream/9 text-muted transition-[transform,background-color] duration-350 ease-settle hover:-translate-y-[3px] hover:bg-cream/20 aria-pressed:shadow-[0_0_0_3px_var(--color-amber)]"
            >
              {item ? <ItemIcon item={item} sizes="(min-width: 860px) 60px, 15vw" className="w-full" /> : <Icon name="plus" size={22} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
