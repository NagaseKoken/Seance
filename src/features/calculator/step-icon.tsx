import type { Step } from '@/damage/fight';
import type { HeroRules, Rules } from '@/damage/model';
import { AbilityIcon } from '@/features/hero-page/ability-icon';
import { ItemIcon } from '@/features/items/item-icon';
import { Icon } from './icons';

const SIZE = {
  small: { ability: 'w-[30px]', item: 'w-8', drawn: 28, stroke: 2.2 },
  large: { ability: 'w-[38px]', item: 'w-[38px]', drawn: 34, stroke: 2 },
} as const;

export function StepIcon({
  step,
  hero,
  items,
  size,
}: {
  step: Step;
  hero: HeroRules;
  items: Rules['items'];
  size: keyof typeof SIZE;
}) {
  const { ability, item: itemWidth, drawn, stroke } = SIZE[size];
  switch (step.kind) {
    case 'ability':
      return <AbilityIcon icon={hero.abilities[step.ability].icon} isLit={false} sizes="48px" className={ability} />;
    case 'item': {
      const item = items.find(({ id }) => id === step.item);
      return item && <ItemIcon item={item} sizes="48px" className={itemWidth} />;
    }
    case 'gun':
      return <Icon name="gun" size={drawn} stroke={stroke} />;
    case 'melee':
      return <Icon name="fist" size={drawn} stroke={stroke} />;
  }
}
