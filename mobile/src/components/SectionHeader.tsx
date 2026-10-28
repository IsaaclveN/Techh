import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';

export function SectionHeader({ title, caption }: { title: string; caption?: string }) {
  return (
    <View style={styles.container}>
      <AppText accessibilityRole="header" variant="subtitle">
        {title}
      </AppText>
      {caption ? (
        <AppText muted variant="caption">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
  },
});
