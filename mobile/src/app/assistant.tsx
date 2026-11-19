import { useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/api/client';
import { getErrorMessage } from '@/api/errors';
import { AppText } from '@/components/AppText';
import { InlineMessage } from '@/components/InlineMessage';
import { useTheme } from '@/theme/useTheme';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

const SUGGESTIONS = [
  'Gawan mo ako ng goal na 30 min daily',
  'Anong kainin after workout?',
  'Anong workout pwede?',
  'Kumusta streak at level ko?',
];

export default function AssistantScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const idRef = useRef(0);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        'Hi! I can set goals, suggest food and workouts, or check your streak and level. '
        + 'What do you need?',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (text: string) => {
    const trimmed = text.trim();

    if (trimmed.length === 0 || sending) {
      return;
    }

    setError(null);
    setSending(true);
    setInput('');

    idRef.current += 1;
    const userMessage: ChatMessage = {
      id: `u-${idRef.current}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((current) => [...current, userMessage]);

    try {
      const response = await api.post<{
        data: { reply: string; action?: { type?: string } | null };
      }>('/assistant/message', {
        message: trimmed,
      });

      if (response.data.data.action?.type === 'goal_created') {
        void queryClient.invalidateQueries({ queryKey: ['goals'] });
      }

      idRef.current += 1;
      setMessages((current) => [
        ...current,
        { id: `a-${idRef.current}`, role: 'assistant', text: response.data.data.reply },
      ]);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSending(false);
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: theme.colors.border, paddingTop: Math.max(insets.top, 10) },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={[styles.avatar, { backgroundColor: theme.colors.primarySurface }]}>
            <MaterialCommunityIcons color={theme.colors.primary} name="robot-happy-outline" size={22} />
          </View>
          <View style={styles.headerText}>
            <AppText variant="subtitle">HealthSync</AppText>
            <AppText muted variant="caption">
              Your wellness assistant
            </AppText>
          </View>
          <Pressable
            accessibilityLabel="Close assistant"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: theme.colors.surface, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <MaterialCommunityIcons color={theme.colors.muted} name="close" size={20} />
          </Pressable>
        </View>
      </View>
      <FlatList
        contentContainerStyle={styles.list}
        data={messages}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item.id}
        ListFooterComponent={
          sending ? (
            <View style={[styles.bubble, styles.assistantBubble, { backgroundColor: theme.colors.surface }]}>
              <AppText muted variant="caption">
                Typing…
              </AppText>
            </View>
          ) : undefined
        }
        ref={listRef}
        renderItem={({ item }) => (
          <View
            style={[
              styles.bubble,
              item.role === 'user'
                ? [styles.userBubble, { backgroundColor: theme.colors.primary }]
                : [styles.assistantBubble, { backgroundColor: theme.colors.surface }],
            ]}
          >
            <AppText
              style={{
                color: item.role === 'user' ? theme.colors.onPrimary : theme.colors.primaryText,
              }}
            >
              {item.text}
            </AppText>
          </View>
        )}
      />

      {error ? <InlineMessage message={error} /> : null}

      <View style={styles.chips}>
        {SUGGESTIONS.map((suggestion) => (
          <Pressable
            key={suggestion}
            accessibilityRole="button"
            disabled={sending}
            onPress={() => void send(suggestion)}
            style={[styles.chip, { borderColor: theme.colors.border }]}
          >
            <AppText muted variant="caption">
              {suggestion}
            </AppText>
          </Pressable>
        ))}
      </View>

      <View
        style={[
          styles.inputRow,
          { backgroundColor: theme.colors.surface, paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <TextInput
          accessibilityLabel="Message HealthSync assistant"
          onChangeText={setInput}
          onFocus={() => requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))}
          onSubmitEditing={() => void send(input)}
          placeholder="Ask HealthSync…"
          placeholderTextColor={theme.colors.muted}
          style={[styles.input, { color: theme.colors.primaryText }]}
          value={input}
        />
        <Pressable
          accessibilityRole="button"
          disabled={sending || input.trim().length === 0}
          onPress={() => void send(input)}
          style={[
            styles.sendButton,
            {
              backgroundColor: theme.colors.primary,
              opacity: sending || input.trim().length === 0 ? 0.5 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons color={theme.colors.onPrimary} name="send" size={20} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  headerRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  avatar: {
    alignItems: 'center',
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  headerText: { flex: 1 },
  closeButton: {
    alignItems: 'center',
    borderRadius: 999,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  list: { gap: 10, padding: 16, paddingBottom: 24 },
  bubble: { borderRadius: 16, maxWidth: '85%', padding: 12 },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  assistantBubble: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  inputRow: {
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  input: { flex: 1, fontFamily: 'PlusJakartaSans_400Regular', fontSize: 15, paddingVertical: 8 },
  sendButton: { alignItems: 'center', borderRadius: 999, height: 40, justifyContent: 'center', width: 40 },
});
