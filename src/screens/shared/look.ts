import {ThemeTokens} from '../../theme/themes';

/** Colours for a balance: teal when you get money, orange when you owe. */
export const look = (t: ThemeTokens, balance: number) =>
  balance > 0
    ? {fill: t.owedC, ink: t.onOwedC, tone: t.owed}
    : balance < 0
    ? {fill: t.oweC, ink: t.onOweC, tone: t.owe}
    : {fill: t.surface2, ink: t.text, tone: t.muted};
