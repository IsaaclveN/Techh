import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type SectionHeaderProps = {
  title: string;
  caption?: string;
  action?: ReactNode;
};

export function SectionHeader({ title, caption, action }: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.accent, { backgroundColor: theme.colors.accent }]} />
      <View style={styles.text}>
        <AppText accessibilityRole="header" variant="subtitle">
          {title}
        </AppText>
        {caption ? (
          <AppText muted variant="caption">
            {caption}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  accent: {
    alignSelf: 'stretch',
    borderRadius: 2,
    minHeight: 20,
    width: 4,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
