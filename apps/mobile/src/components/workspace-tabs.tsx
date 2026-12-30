import { Pressable, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePrism } from '@/components/prism';
export function WorkspaceTabs({ children }: { children: ReactNode }) {
  const { p } = usePrism();
  const inset = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: p.canvas },
      }}
      tabBar={({ state, descriptors, emitter, navigateToTab }) => (
        <View
          style={{
            position: 'absolute',
            left: 10,
            right: 10,
            bottom: Math.max(10, inset.bottom),
            alignItems: 'center',
          }}
        >
          <View
            accessibilityRole="tablist"
            style={{
              width: '100%',
              maxWidth: 580,
              backgroundColor: p.surface,
              borderWidth: 1,
              borderColor: p.border,
              borderRadius: 36,
              overflow: 'hidden',
              padding: 5,
              flexDirection: 'row',
            }}
          >
            {state.routes.map((route, index) => {
              const focused = state.index === index;
              const { options } = descriptors[route.key];
              const color = focused ? p.accent : p.body;
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  accessibilityLabel={options.title}
                  onLongPress={() =>
                    emitter.emit({ type: 'tabLongPress', target: route.key })
                  }
                  onPress={() => {
                    const e = emitter.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!focused && !e.defaultPrevented)
                      navigateToTab(route.key);
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 56,
                    borderRadius: 28,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    backgroundColor: focused ? p.soft : 'transparent',
                    opacity: pressed ? 0.68 : 1,
                  })}
                >
                  {options.tabBarIcon?.({ focused, color, size: 23 })}
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.25}
                    style={{
                      color,
                      fontSize: 11,
                      fontWeight: focused ? '800' : '600',
                    }}
                  >
                    {options.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    >
      {children}
    </Tabs>
  );
}
