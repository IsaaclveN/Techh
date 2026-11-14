import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/useTheme';

export function AssistantBubble() {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityLabel="Open HealthSync assistant"
      accessibilityRole="button"
      onPress={() => router.push('/assistant' as never)}
      style={({ pressed }) => [
        styles.bubble,
        {
          backgroundColor: theme.colors.primary,
          opacity: pressed ? 0.85 : 1,
          shadowColor: theme.colors.primary,
        },
      ]}
    >
      <MaterialCommunityIcons color={theme.colors.onPrimary} name="chat-processing" size={26} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignItems: 'center',
    borderRadius: 28,
    bottom: 20,
    elevation: 6,
    height: 56,
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    width: 56,
  },
});
