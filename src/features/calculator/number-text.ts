import { formatNumber } from '@/components/format';

export const whole = (value: number) => formatNumber(Math.round(value));
export const oneDecimal = (value: number) => String(Math.round(value * 10) / 10);
export const signed = (value: number) => `${Math.round(value) > 0 ? '+' : ''}${whole(value)}`;
export const signedPercent = (value: number) => `${signed(value)}%`;
export const percent = (value: number) => `${Math.round(value)}%`;
