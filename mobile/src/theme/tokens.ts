export const colors = {
  light: {
    background: '#F0FDFA',
    surface: '#FFFFFF',
    surfaceMuted: '#E3F4F1',
    text: '#1F2937',
    muted: '#4B5563',
    placeholder: '#9CA3AF',
    border: '#CFE6E2',
    primary: '#0F766E',
    primaryText: '#0F766E',
    primarySurface: '#CCFBF1',
    onPrimary: '#FFFFFF',
    onDanger: '#FFFFFF',
    accent: '#14B8A6',
    success: '#15803D',
    successSurface: '#DCFCE7',
    warning: '#B45309',
    warningSurface: '#FEF3C7',
    danger: '#B42318',
    dangerSurface: '#FEF3F2',
    tabBar: '#FFFFFF',
    overlay: 'rgba(15, 23, 42, 0.45)',
    shadow: '#0F2F2C',
    heroStart: '#0B5F59',
    heroEnd: '#0D9488',
    onHero: '#FFFFFF',
    onHeroMuted: 'rgba(255, 255, 255, 0.82)',
    heroOverlay: 'rgba(255, 255, 255, 0.16)',
  },
  dark: {
    background: '#0B1413',
    surface: '#13201E',
    surfaceMuted: '#1A2A28',
    text: '#ECF5F3',
    muted: '#A7B6B3',
    placeholder: '#6F807D',
    border: '#2B3D3A',
    primary: '#14B8A6',
    primaryText: '#5EEAD4',
    primarySurface: '#123A36',
    onPrimary: '#04201D',
    onDanger: '#2A0B08',
    accent: '#2DD4BF',
    success: '#4ADE80',
    successSurface: '#12301E',
    warning: '#FBBF24',
    warningSurface: '#3A2D0E',
    danger: '#F97066',
    dangerSurface: '#3B1E1B',
    tabBar: '#0F1B19',
    overlay: 'rgba(0, 0, 0, 0.6)',
    shadow: '#000000',
    heroStart: '#0A3F3B',
    heroEnd: '#0F6F68',
    onHero: '#FFFFFF',
    onHeroMuted: 'rgba(255, 255, 255, 0.78)',
    heroOverlay: 'rgba(255, 255, 255, 0.14)',
  },
} as const;

export type ThemeColors = (typeof colors)[keyof typeof colors];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 40,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  caption: 12,
  label: 14,
  body: 16,
  subtitle: 18,
  title: 24,
  display: 26,
  metric: 44,
} as const;

export const elevation = {
  card: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 2,
  },
  raised: {
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
} as const;

export const minimumTouchTarget = 44;
