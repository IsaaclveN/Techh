import { useContext } from 'react';
import { useColorScheme } from 'react-native';

import { ThemePreferenceContext } from './ThemeProvider';
import {
  colors,
  elevation,
  minimumTouchTarget,
  radii,
  spacing,
  typography,
} from './tokens';

export function useTheme() {
  const systemScheme = useColorScheme();
  const preference = useContext(ThemePreferenceContext)?.preference ?? 'system';
  const mode =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  return {
    mode,
    colors: colors[mode],
    spacing,
    radii,
    typography,
    elevation,
    minimumTouchTarget,
  };
}
