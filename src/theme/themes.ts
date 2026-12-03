/**
 * Every theme has the same token names, so adding a theme is adding data.
 * Colours have one job each: brand for actions, owed (teal) for money coming
 * to you, owe (orange) for money you owe, money (violet ink) for My money.
 * `xC` is the soft container for x, `onX` is the text that sits on x.
 */
export type ThemeTokens = {
  dark: boolean;
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  line: string;
  brand: string;
  onBrand: string;
  brandC: string;
  onBrandC: string;
  owed: string;
  owedC: string;
  onOwedC: string;
  owe: string;
  oweC: string;
  onOweC: string;
  money: string;
  onMoney: string;
  moneyC: string;
  onMoneyC: string;
  snack: string;
  onSnack: string;
  snackAct: string;
  scrim: string;
  shadow: string;
};

const light: ThemeTokens = {
  dark: false,
  bg: '#F5F4FA',
  surface: '#FFFFFF',
  surface2: '#E9E7F2',
  text: '#16141F',
  muted: '#5A5668',
  line: '#DDDAE7',
  brand: '#2438E0',
  onBrand: '#FFFFFF',
  brandC: '#DEE1FF',
  onBrandC: '#16208C',
  owed: '#00695F',
  owedC: '#97EBE0',
  onOwedC: '#003F3A',
  owe: '#A34000',
  oweC: '#FFBF94',
  onOweC: '#551C00',
  money: '#1C1830',
  onMoney: '#FFFFFF',
  moneyC: '#DACFFF',
  onMoneyC: '#2B1A5E',
  snack: '#1C1A26',
  onSnack: '#FFFFFF',
  snackAct: '#B9C2FF',
  scrim: 'rgba(18,15,30,0.5)',
  shadow: '#1E183C',
};

const dark: ThemeTokens = {
  dark: true,
  bg: '#0F0E15',
  surface: '#1B1924',
  surface2: '#2A2735',
  text: '#F4F2FB',
  muted: '#B0ABBF',
  line: '#3A3646',
  brand: '#AAB4FF',
  onBrand: '#0C1468',
  brandC: '#2B3494',
  onBrandC: '#E3E6FF',
  owed: '#5CDCCF',
  owedC: '#5CDCCF',
  onOwedC: '#002925',
  owe: '#FFAA73',
  oweC: '#FFAA73',
  onOweC: '#401300',
  money: '#E9E2FF',
  onMoney: '#1F1638',
  moneyC: '#443576',
  onMoneyC: '#EEE8FF',
  snack: '#F0EDF8',
  onSnack: '#1B1924',
  snackAct: '#2438E0',
  scrim: 'rgba(0,0,0,0.62)',
  shadow: '#000000',
};

export const themes = {light, dark};
export type ThemeName = keyof typeof themes;
