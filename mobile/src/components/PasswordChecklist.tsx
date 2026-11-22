import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type PasswordChecklistProps = {
  password: string;
  confirmation?: string;
};

type Rule = {
  label: string;
  met: boolean;
};

export function PasswordChecklist({ password, confirmation }: PasswordChecklistProps) {
  const theme = useTheme();

  const rules: Rule[] = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    {
      label: 'Uppercase & lowercase letters',
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    { label: 'At least one number', met: /\d/.test(password) },
    { label: 'At least one symbol (!@#$%...)', met: /[^A-Za-z0-9]/.test(password) },
  ];

  if (confirmation !== undefined) {
    rules.push({
      label: 'Passwords match',
      met: confirmation.length > 0 && confirmation === password,
    });
  }

  return (
    <View style={styles.container}>
      {rules.map((rule) => (
        <View key={rule.label} style={styles.row}>
          <MaterialCommunityIcons
            color={rule.met ? theme.colors.success : theme.colors.muted}
            name={rule.met ? 'check-circle' : 'checkbox-blank-circle-outline'}
            size={16}
          />
          <AppText
            style={rule.met ? { color: theme.colors.success } : null}
            muted={!rule.met}
            variant="caption"
          >
            {rule.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});
