const HOUR = 60 * 60;

export const REFRESH_HOURLY = { stale: HOUR, revalidate: HOUR, expire: 30 * 24 * HOUR };
export const REFRESH_DAILY = { stale: HOUR, revalidate: 24 * HOUR, expire: 30 * 24 * HOUR };
