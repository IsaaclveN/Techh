import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type SegmentedControlProps<T extends string> = {
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  accessibilityLabel: string;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const isTight = width > 0 && width / options.length < 104;

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole="radiogroup"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceMuted,
          borderRadius: theme.radii.lg,
        },
      ]}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        const textColor = isSelected ? theme.colors.onPrimary : theme.colors.text;

        return (
          <Pressable
            accessibilityLabel={option.label}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected, disabled }}
            disabled={disabled}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: isSelected ? theme.colors.primary : 'transparent',
                borderRadius: theme.radii.md,
                opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
              },
              isTight ? styles.optionTight : null,
            ]}
          >
            {option.icon && !isTight ? (
              <MaterialCommunityIcons color={textColor} name={option.icon} size={20} />
            ) : null}
            <AppText
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              numberOfLines={1}
              style={{ color: textColor, flexShrink: 1, fontWeight: '700' }}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
  },
  option: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
  },
  optionTight: {
    paddingHorizontal: 4,
  },
});
