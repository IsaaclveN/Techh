import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { FadeIn } from '@/components/FadeIn';
import { useTheme } from '@/theme/useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon,
  title,
  description,
  actionTitle,
  onAction,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <FadeIn style={styles.container}>
      <View style={[styles.ring, { borderColor: theme.colors.primarySurface }]}>
        <View style={[styles.iconCircle, { backgroundColor: theme.colors.primarySurface }]}>
          <MaterialCommunityIcons color={theme.colors.primaryText} name={icon} size={30} />
        </View>
      </View>
      <View style={styles.copy}>
        <AppText style={styles.centered} variant="subtitle">
          {title}
        </AppText>
        <AppText muted style={styles.centered}>
          {description}
        </AppText>
      </View>
      {actionTitle && onAction ? (
        <View style={styles.action}>
          <AppButton onPress={onAction} title={actionTitle} />
        </View>
      ) : null}
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 8,
    paddingVertical: 20,
  },
  ring: {
    alignItems: 'center',
    borderRadius: 44,
    borderWidth: 6,
    height: 88,
    justifyContent: 'center',
    width: 88,
  },
  iconCircle: {
    alignItems: 'center',
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  copy: {
    gap: 6,
    maxWidth: 300,
  },
  centered: {
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
  },
});
