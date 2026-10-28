import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { InlineMessage } from '@/components/InlineMessage';

type ErrorStateProps = {
  message: string;
  onRetry: () => void;
  isRetrying?: boolean;
};

export function ErrorState({ message, onRetry, isRetrying = false }: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <InlineMessage message={message} />
      <AppButton
        loading={isRetrying}
        onPress={onRetry}
        title="Retry"
        variant="secondary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
});
