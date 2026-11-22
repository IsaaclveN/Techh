import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  accessory?: ReactNode;
  icon?: ComponentProps<typeof MaterialCommunityIcons>['name'];
};

export function TextField({
  label,
  error,
  hint,
  accessory,
  icon,
  style,
  onBlur,
  onFocus,
  ...props
}: TextFieldProps) {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const borderColor = error
    ? theme.colors.danger
    : isFocused
      ? theme.colors.primary
      : theme.colors.border;

  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.colors.surface,
            borderColor,
            borderRadius: theme.radii.md,
            borderWidth: isFocused || error ? 2 : 1,
          },
        ]}
      >
        {icon ? (
          <MaterialCommunityIcons
            color={isFocused ? theme.colors.primaryText : theme.colors.muted}
            name={icon}
            size={20}
            style={styles.icon}
          />
        ) : null}
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          placeholderTextColor={theme.colors.placeholder}
          style={[styles.input, { color: theme.colors.text }, icon ? styles.inputWithIcon : null, style]}
        />
        {accessory}
      </View>
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: theme.colors.danger }} variant="label">
          {error}
        </AppText>
      ) : hint ? (
        <AppText muted variant="caption">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  inputRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 52,
  },
  icon: {
    marginLeft: 14,
  },
  inputWithIcon: {
    paddingLeft: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
});
