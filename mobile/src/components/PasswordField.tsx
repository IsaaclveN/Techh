import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Pressable, type TextInputProps } from 'react-native';

import { TextField } from '@/components/TextField';
import { useTheme } from '@/theme/useTheme';

type PasswordFieldProps = Omit<TextInputProps, 'secureTextEntry'> & {
  label: string;
  error?: string;
  icon?: ComponentProps<typeof MaterialCommunityIcons>['name'];
};

export function PasswordField(props: PasswordFieldProps) {
  const theme = useTheme();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      {...props}
      accessory={
        <Pressable
          accessibilityLabel={isVisible ? 'Hide password' : 'Show password'}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setIsVisible((visible) => !visible)}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: theme.minimumTouchTarget,
            minWidth: theme.minimumTouchTarget,
          }}
        >
          <MaterialCommunityIcons
            color={theme.colors.muted}
            name={isVisible ? 'eye-off-outline' : 'eye-outline'}
            size={22}
          />
        </Pressable>
      }
      autoCapitalize="none"
      secureTextEntry={!isVisible}
    />
  );
}
