import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput as RNTextInput } from 'react-native';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

const CODE_LENGTH = 6;

type OtpCodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  label?: string;
};

export function OtpCodeInput({
  value,
  onChange,
  error,
  label = 'Verification code',
}: OtpCodeInputProps) {
  const theme = useTheme();
  const inputRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const [isFocused, setIsFocused] = useState(false);
  const activeIndex = Math.min(value.length, CODE_LENGTH - 1);
  const { width: windowWidth } = useWindowDimensions();
  const boxSide = Math.min(46, Math.floor((windowWidth - 40 - 8 * (CODE_LENGTH - 1)) / CODE_LENGTH));

  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityLabel={`${label}, ${value.length} of ${CODE_LENGTH} digits entered`}
        onPress={() => inputRef.current?.focus()}
        style={styles.boxes}
      >
        {Array.from({ length: CODE_LENGTH }).map((_, index) => {
          const digit = value[index] ?? '';
          const isActive = isFocused && index === activeIndex && !digit;
          const borderColor = error
            ? theme.colors.danger
            : isActive || (isFocused && index === activeIndex)
              ? theme.colors.primary
              : theme.colors.border;

          return (
            <View
              key={index}
              style={[
                styles.box,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor,
                  borderRadius: theme.radii.md,
                  borderWidth: isFocused && index === activeIndex ? 2 : error ? 2 : 1,
                  height: Math.min(56, boxSide + 10),
                  width: boxSide,
                },
              ]}
            >
              {digit ? (
                <AppText style={styles.digit}>{digit}</AppText>
              ) : isActive ? (
                <View style={[styles.caret, { backgroundColor: theme.colors.primary }]} />
              ) : null}
            </View>
          );
        })}
        <TextInput
          autoCapitalize="none"
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
          caretHidden
          inputMode="numeric"
          keyboardType="number-pad"
          maxLength={CODE_LENGTH}
          onBlur={() => setIsFocused(false)}
          onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ''))}
          onFocus={() => setIsFocused(true)}
          ref={inputRef}
          style={styles.hiddenInput}
          textContentType="oneTimeCode"
          value={value}
        />
      </Pressable>
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: theme.colors.danger }} variant="label">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  boxes: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    position: 'relative',
  },
  box: {
    alignItems: 'center',
    height: 56,
    justifyContent: 'center',
    width: 46,
  },
  digit: {
    fontSize: 24,
    fontWeight: '700',
  },
  caret: {
    borderRadius: 1,
    height: 22,
    width: 2,
  },
  hiddenInput: {
    height: 1,
    opacity: 0,
    position: 'absolute',
    top: -4,
    width: 1,
  },
});
