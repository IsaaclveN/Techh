import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  Animated,
  Appearance,
  Easing,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import ViewShot, {
  captureRef,
  releaseCapture,
  type ViewShotRef,
} from 'react-native-view-shot';

export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_PREFERENCE_KEY = 'healthsync.theme.preference';
const FADE_DURATION_MS = 1100;

type TapOrigin = { x: number; y: number };

type ThemePreferenceContextValue = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference, origin?: TapOrigin) => void;
};

export const ThemePreferenceContext =
  createContext<ThemePreferenceContextValue | null>(null);

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [preference, setPreferenceState] = useState<ThemePreference>('light');
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const shotRef = useRef<ViewShotRef>(null);
  const [fade] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let isActive = true;

    SecureStore.getItemAsync(THEME_PREFERENCE_KEY)
      .then((stored) => {
        if (isActive && isThemePreference(stored)) {
          setPreferenceState(stored);
        }
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    try {
      Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
    } catch {
      // Some Android versions do not support overriding the color scheme.
    }
  }, [preference]);

  const applyPreference = useCallback((nextPreference: ThemePreference) => {
    setPreferenceState(nextPreference);
    SecureStore.setItemAsync(THEME_PREFERENCE_KEY, nextPreference).catch(
      () => undefined,
    );
  }, []);

  const setPreference = useCallback(
    (nextPreference: ThemePreference) => {
      captureRef(shotRef, { format: 'jpg', quality: 0.7 })
        .then((oldUri) => {
          applyPreference(nextPreference);
          setSnapshot(oldUri);
          fade.setValue(1);

          Animated.timing(fade, {
            toValue: 0,
            duration: FADE_DURATION_MS,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
          }).start(() => {
            setSnapshot(null);
            releaseCapture(oldUri);
          });
        })
        .catch(() => applyPreference(nextPreference));
    },
    [applyPreference, fade],
  );

  const value = useMemo(
    () => ({ preference, setPreference }),
    [preference, setPreference],
  );

  return (
    <ThemePreferenceContext.Provider value={value}>
      <View style={styles.container}>
        <ViewShot ref={shotRef} style={styles.container}>
          {children}
        </ViewShot>
        {snapshot ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { opacity: fade }]}
          >
            <Image
              source={{ uri: snapshot }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          </Animated.View>
        ) : null}
      </View>
    </ThemePreferenceContext.Provider>
  );
}

export function useThemePreference(): ThemePreferenceContextValue {
  const context = useContext(ThemePreferenceContext);

  if (!context) {
    throw new Error('useThemePreference must be used within a ThemeProvider.');
  }

  return context;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
