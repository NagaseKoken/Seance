import type { CSSProperties } from 'react';

type CssVariables = Readonly<Record<`--${string}`, string | number>>;

export const cssVariables = (variables: CssVariables): CSSProperties & CssVariables => variables;
export const delayBy = (seconds: number) => cssVariables({ '--delay': `${seconds.toFixed(3)}s` });
