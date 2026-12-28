import { z } from 'zod';

const figure = z.union([z.string(), z.number()]).nullish();

const listOf = <T extends z.ZodType>(entry: T) =>
  z
    .array(entry)
    .nullish()
    .transform((found) => found ?? []);

const property = z.object({
  value: figure,
  label: z.string().nullish(),
  postfix: z.string().nullish(),
  css_class: z.string().nullish(),
  provided_property_type: z.string().nullish(),
  usage_flags: listOf(z.string()),
  negative_attribute: z.boolean().nullish(),
  scale_function: z
    .object({
      class_name: z.string().nullish(),
      specific_stat_scale_type: z.string().nullish(),
      scaling_stats: listOf(z.string()),
      stat_scale: figure,
    })
    .nullish(),
});

const change = z.object({
  name: z.string(),
  bonus: figure,
  upgrade_type: z.string().nullish(),
  scale_stat_filter: z.string().nullish(),
});

const wording = z.object({ loc_string: z.string().nullish() });

const itemSection = z.object({
  section_type: z.string().nullish(),
  section_attributes: listOf(
    wording.extend({
      elevated_properties: listOf(z.string()),
      important_properties: listOf(z.string()),
      properties: listOf(z.string()),
    }),
  ),
});

export const source = z.object({
  class_name: z.string(),
  is_active_item: z.boolean().nullish(),
  description: z.record(z.string(), z.string().nullish()).nullish(),
  properties: z.record(z.string(), property),
  upgrades: listOf(z.object({ property_upgrades: listOf(change) })),
  tooltip_sections: listOf(itemSection),
  tooltip_details: z.object({ info_sections: listOf(wording) }).nullish(),
});

export type Source = z.infer<typeof source>;
export type Property = z.infer<typeof property>;
export type Change = z.infer<typeof change>;

export interface NamedProperty {
  name: string;
  property: Property;
}

export const isSameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

export const propertiesOf = ({ properties }: Source): NamedProperty[] =>
  Object.entries(properties).map(([name, found]) => ({ name, property: found }));

export const findProperty = (from: Source, name: string): NamedProperty | undefined =>
  propertiesOf(from).find((found) => isSameName(found.name, name));

const entries = z.array(z.unknown());
const classNamed = z.object({ class_name: z.string() });

export type ByClassName = ReadonlyMap<string, unknown>;

export const byClassName = (response: unknown): ByClassName =>
  new Map(
    entries.parse(response).flatMap((entry) => {
      const { data } = classNamed.safeParse(entry);
      return data ? [[data.class_name, entry] as const] : [];
    }),
  );
