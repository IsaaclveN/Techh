import { useEffect, useRef, type PropsWithChildren } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';

type ScreenProps = PropsWithChildren<{
  autoScroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}>;

const AUTO_SCROLL_PX_PER_SECOND = 48;
const TOUCH_PAUSE_MS = 5000;
const BOTTOM_DWELL_MS = 2500;
const REWIND_MS = 1600;

export function Screen({ autoScroll = false, children, refreshing = false, onRefresh }: ScreenProps) {
  const theme = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const contentHeightRef = useRef(0);
  const viewHeightRef = useRef(0);
  const offsetRef = useRef(0);
  const holdUntilRef = useRef(0);

  useEffect(() => {
    if (!autoScroll) {
      return;
    }

    let frame = 0;
    let lastTick = Date.now();
    const timers: ReturnType<typeof setTimeout>[] = [];

    const tick = () => {
      const now = Date.now();
      const dt = (now - lastTick) / 1000;
      lastTick = now;

      const maxOffset = Math.max(0, contentHeightRef.current - viewHeightRef.current);

      if (maxOffset > 0 && now >= holdUntilRef.current) {
        offsetRef.current = Math.min(
          maxOffset,
          offsetRef.current + dt * AUTO_SCROLL_PX_PER_SECOND,
        );

        if (offsetRef.current >= maxOffset) {
          scrollRef.current?.scrollTo({ y: maxOffset, animated: false });
          holdUntilRef.current = now + BOTTOM_DWELL_MS;
          timers.push(
            setTimeout(() => {
              offsetRef.current = 0;
              scrollRef.current?.scrollTo({ y: 0, animated: true });
              holdUntilRef.current = Date.now() + REWIND_MS;
            }, BOTTOM_DWELL_MS),
          );
        } else {
          scrollRef.current?.scrollTo({ y: offsetRef.current, animated: false });
        }
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    const keyboardShown = Keyboard.addListener('keyboardDidShow', () => {
      holdUntilRef.current = Number.POSITIVE_INFINITY;
    });
    const keyboardHidden = Keyboard.addListener('keyboardDidHide', () => {
      holdUntilRef.current = Date.now() + TOUCH_PAUSE_MS;
    });

    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      keyboardShown.remove();
      keyboardHidden.remove();
    };
  }, [autoScroll]);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.safeArea}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              gap: theme.spacing.lg,
              paddingHorizontal: theme.spacing.xl,
              paddingBottom: theme.spacing.xxxl,
              paddingTop: theme.spacing.lg,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={(_width, height) => {
            contentHeightRef.current = height;
          }}
          onLayout={(event) => {
            viewHeightRef.current = event.nativeEvent.layout.height;
          }}
          onScroll={(event) => {
            offsetRef.current = event.nativeEvent.contentOffset.y;
          }}
          onScrollBeginDrag={() => {
            holdUntilRef.current = Date.now() + TOUCH_PAUSE_MS;
          }}
          ref={scrollRef}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                colors={[theme.colors.primary]}
                onRefresh={onRefresh}
                refreshing={refreshing}
                tintColor={theme.colors.primary}
              />
            ) : undefined
          }
          scrollEventThrottle={autoScroll ? 50 : 0}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
});
