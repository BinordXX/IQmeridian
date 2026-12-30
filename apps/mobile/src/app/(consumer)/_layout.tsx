import { WorkspaceTabs } from '@/components/workspace-tabs';
import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
export const unstable_settings = { initialRouteName: 'home' };
export default function ConsumerTabs() {
  return (
    <WorkspaceTabs>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'house', android: 'home', web: 'home' }}
              tintColor={color}
              size={23}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Insights',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'chart.bar.fill',
                android: 'bar_chart',
                web: 'bar_chart',
              }}
              tintColor={color}
              size={23}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="test"
        options={{
          title: 'Test',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'scope',
                android: 'my_location',
                web: 'my_location',
              }}
              tintColor={color}
              size={23}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="rankings"
        options={{
          title: 'Rankings',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'trophy',
                android: 'emoji_events',
                web: 'emoji_events',
              }}
              tintColor={color}
              size={23}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Me',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'person', android: 'person', web: 'person' }}
              tintColor={color}
              size={23}
            />
          ),
        }}
      />
    </WorkspaceTabs>
  );
}
