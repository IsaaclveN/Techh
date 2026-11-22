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
import { AnimatedTabBar } from '@/components/AnimatedTabBar';
import { colors } from '@/theme/tokens';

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
    const iconColor = typeof color === 'string' ? color : colors.light.muted;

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
        animation: 'fade',
        headerShown: false,
      }}
      tabBar={(props) => <AnimatedTabBar {...props} />}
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
