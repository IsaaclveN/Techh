import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type StatTileProps = {
  label: string;
  value: string;
  hint?: string;
  icon?: IconName;
  large?: boolean;
  onHero?: boolean;
};

export function StatTile({ label, value, hint, icon, large = false, onHero = false }: StatTileProps) {
  const theme = useTheme();
  const textColor = onHero ? { color: theme.colors.onHero } : null;

  return (
    <View
      accessibilityLabel={`${label}: ${value}`}
      accessible
      style={[
        styles.tile,
        {
          backgroundColor: onHero ? theme.colors.heroOverlay : theme.colors.surfaceMuted,
          borderRadius: theme.radii.lg,
        },
      ]}
    >
      <View style={styles.labelRow}>
        {icon ? (
          <View
            style={[
              styles.chip,
              { backgroundColor: onHero ? theme.colors.heroOverlay : theme.colors.primarySurface },
            ]}
          >
            <MaterialCommunityIcons
              color={onHero ? theme.colors.onHero : theme.colors.primaryText}
              name={icon}
              size={14}
            />
          </View>
        ) : null}
        <AppText
          muted={!onHero}
          style={onHero ? { color: theme.colors.onHeroMuted } : null}
          variant="caption"
        >
          {label}
        </AppText>
      </View>
      <AppText
        adjustsFontSizeToFit
        numberOfLines={1}
        style={textColor}
        variant={large ? 'metric' : 'title'}
      >
        {value}
      </AppText>
      {hint ? (
        <AppText
          muted={!onHero}
          style={onHero ? { color: theme.colors.onHeroMuted } : null}
          variant="caption"
        >
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    gap: 4,
    minWidth: 96,
    padding: 12,
  },
  labelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    alignItems: 'center',
    borderRadius: 10,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
});
