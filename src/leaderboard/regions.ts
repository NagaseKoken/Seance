export const REGIONS = ['Europe', 'NAmerica', 'Asia'] as const;
export type Region = (typeof REGIONS)[number];
