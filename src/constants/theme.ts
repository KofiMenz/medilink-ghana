export const colors = {
  primary: '#0B6E4F',
  primaryDark: '#064332',
  primaryMid: '#128A63',
  primarySoft: '#E7F3EC',
  mint: '#CFE8DA',
  gold: '#E7AF2F',
  goldSoft: '#FBF1D6',
  emergency: '#C2402F',
  emergencyDark: '#8E2C20',
  emergencySoft: '#FBE9E6',
  bg: '#F5F7F3',
  surface: '#FFFFFF',
  surfaceMuted: '#F0F4EF',
  ink: '#10231B',
  inkSoft: '#5B6D63',
  inkFaint: '#8A9A90',
  line: '#E2EAE4',
  blue: '#2B6C90',
  blueSoft: '#E7F1F7',
  purple: '#6B58A6',
  purpleSoft: '#EFECF8',
  orange: '#B96C25',
  orangeSoft: '#FBF0E3',
  teal: '#1F7A73',
  tealSoft: '#E4F3F1',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 26,
  xxxl: 34,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const shadow = {
  shadowColor: '#0B3D2C',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

export const softShadow = {
  shadowColor: '#0B3D2C',
  shadowOpacity: 0.05,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 1,
} as const;

export const MAX_WIDTH = 560;
