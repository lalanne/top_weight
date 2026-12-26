import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { ComponentProps, ComponentType } from 'react';

import { haptics } from '../haptics';
import { CompareScreen } from '../screens/CompareScreen';
import { EvolutionScreen } from '../screens/EvolutionScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { RecordScreen } from '../screens/RecordScreen';
import { TopsScreen } from '../screens/TopsScreen';
import { colors } from '../theme/tokens';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Spec 002, criterion 6: five tabs in the Swift app's order.
export const TABS: { key: string; title: string; icon: IconName; component: ComponentType }[] = [
  { key: 'record', title: 'Record', icon: 'plus-circle', component: RecordScreen },
  { key: 'history', title: 'History', icon: 'history', component: HistoryScreen },
  { key: 'tops', title: 'Tops', icon: 'trophy', component: TopsScreen },
  { key: 'evolution', title: 'Evolution', icon: 'chart-line', component: EvolutionScreen },
  { key: 'compare', title: 'Compare', icon: 'chart-multiple', component: CompareScreen },
];

const Tab = createBottomTabNavigator();

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
      screenListeners={{ tabPress: () => haptics.selection() }}
    >
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.key}
          name={tab.title}
          component={tab.component}
          options={{
            tabBarButtonTestID: `tab-${tab.key}`,
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons name={tab.icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
