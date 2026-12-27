import { z } from 'zod';

const property = z.object({
  value: z.union([z.string(), z.number()]).nullish(),
  disable_value: z.union([z.string(), z.number()]).nullish(),
  label: z.string().nullish(),
  prefix: z.string().nullish(),
  postfix: z.string().nullish(),
  css_class: z.string().nullish(),
});

const listOf = <T extends z.ZodType>(entry: T) =>
  z
    .array(entry)
    .nullish()
    .transform((entries) => entries ?? []);

const section = z.object({
  loc_string: z.string().nullish(),
  basic_properties: listOf(z.string()),
  properties_block: listOf(
    z.object({
      properties: listOf(
        z.object({ important_property: z.string().nullish(), status_effect_value: z.string().nullish() }),
      ),
    }),
  ),
});

const change = z.object({
  name: z.string(),
  bonus: z.union([z.string(), z.number()]),
  upgrade_type: z.string().nullish(),
});

export const rawAbility = z.object({
  id: z.number(),
  class_name: z.string(),
  name: z.string(),
  image_webp: z.url(),
  description: z.record(z.string(), z.string().nullish()),
  properties: z.record(z.string(), property),
  tooltip_details: z.object({
    info_sections: listOf(section),
    additional_header_properties: listOf(z.string()),
  }),
  upgrades: listOf(z.object({ property_upgrades: listOf(change) })),
});

export const heroSignatures = z.object({
  id: z.number(),
  name: z.string(),
  items: z.object({
    signature1: z.string(),
    signature2: z.string(),
    signature3: z.string(),
    signature4: z.string(),
  }),
});

export type RawAbility = z.infer<typeof rawAbility>;
export type Property = z.infer<typeof property>;
