import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

export type BarChartDatum = {
  key: string;
  label: string;
  value: number;
  highlighted?: boolean;
  accessibilityLabel: string;
};

const CHART_HEIGHT = 96;

export function BarChart({ data }: { data: BarChartDatum[] }) {
  const theme = useTheme();
  const maximum = Math.max(...data.map((datum) => datum.value), 0);

  return (
    <View accessibilityRole="summary" style={styles.container}>
      {data.map((datum) => {
        const fraction = maximum > 0 ? datum.value / maximum : 0;
        const barHeight = datum.value > 0 ? Math.max(6, fraction * CHART_HEIGHT) : 4;

        return (
          <View
            accessibilityLabel={datum.accessibilityLabel}
            accessible
            key={datum.key}
            style={styles.column}
          >
            <View style={styles.track}>
              <View
                style={{
                  backgroundColor:
                    datum.value > 0
                      ? datum.highlighted
                        ? theme.colors.primary
                        : theme.colors.accent
                      : theme.colors.border,
                  borderRadius: theme.radii.pill,
                  height: barHeight,
                  width: '100%',
                }}
              />
            </View>
            <AppText
              muted={!datum.highlighted}
              style={datum.highlighted ? { fontWeight: '700' } : null}
              variant="caption"
            >
              {datum.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
  },
  column: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  track: {
    height: CHART_HEIGHT,
    justifyContent: 'flex-end',
    width: '100%',
  },
});
