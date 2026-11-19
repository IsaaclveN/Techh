import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import {
  getUnlockedAchievementIds,
  unseenAchievementIds,
} from '@/activities/achievements';
import { getSeenAchievementIds } from '@/activities/seenAchievements';
import { useActivities } from '@/activities/useActivities';
import { useTheme } from '@/theme/useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

function icon(outline: IconName, filled: IconName) {
  return function TabBarIcon({
    color,
    focused,
    size,
  }: {
    color: ColorValue | null;
    focused: boolean;
    size: number;
  }) {
    const iconColor = typeof color === 'string' ? color : '#4B5563';

    return (
      <MaterialCommunityIcons
        color={iconColor}
        name={focused ? filled : outline}
        size={size + 2}
      />
    );
  };
}

export default function TabsLayout() {
  const theme = useTheme();
  const activitiesQuery = useActivities();
  const seenQuery = useQuery({
    queryFn: getSeenAchievementIds,
    queryKey: ['achievements-seen'],
  });
  const unseenCount = unseenAchievementIds(
    getUnlockedAchievementIds(activitiesQuery.data ?? []),
    seenQuery.data ?? [],
  ).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primaryText,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarLabelStyle: {
          fontFamily: 'PlusJakartaSans_600SemiBold',
          fontSize: 12,
        },
        tabBarStyle: {
          backgroundColor: theme.colors.tabBar,
          borderTopWidth: 0,
          elevation: 12,
          minHeight: 64,
          paddingBottom: 8,
          paddingTop: 6,
          shadowColor: theme.colors.shadow,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: theme.mode === 'light' ? 0.08 : 0.4,
          shadowRadius: 12,
        },
        tabBarItemStyle: {
          minHeight: theme.minimumTouchTarget,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarAccessibilityLabel: 'Home tab',
          tabBarIcon: icon('home-outline', 'home'),
        }}
      />
      <Tabs.Screen
        name="record"
        options={{
          title: 'Record',
          tabBarAccessibilityLabel: 'Record activity tab',
          tabBarIcon: icon('record-circle-outline', 'record-circle'),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarAccessibilityLabel: 'Progress tab',
          tabBarIcon: icon('chart-box-outline', 'chart-box'),
        }}
      />
      <Tabs.Screen
        name="achievements"
        options={{
          title: 'Achievements',
          tabBarAccessibilityLabel: 'Achievements tab',
          tabBarBadge: unseenCount > 0 ? unseenCount : undefined,
          tabBarIcon: icon('trophy-outline', 'trophy'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarAccessibilityLabel: 'Profile tab',
          tabBarIcon: icon('account-circle-outline', 'account-circle'),
        }}
      />
    </Tabs>
  );
}
