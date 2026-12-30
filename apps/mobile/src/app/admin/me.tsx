import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback, useState, useEffect } from 'react';
import { useAuth } from '@/auth/session';
import { AccountSettings } from '@/components/account-settings';
import { Profile } from '@/components/consumer-dashboard';
export default function Me() {
  const { user } = useAuth();
  const { panel } = useLocalSearchParams<{ panel?: string }>();
  const [focused, set] = useState(false);
  useFocusEffect(
    useCallback(() => {
      set(true);
      return () => set(false);
    }, [])
  );
  useEffect(() => {
    if (focused && panel === 'notifications')
      router.setParams({ panel: 'profile' });
  }, [focused, panel]);
  if (!user || !focused) return null;
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ padding: 18, paddingBottom: 112, gap: 16 }}
      >
        <AccountSettings
          key={user.id}
          user={user}
          initialAlerts={panel === 'notifications'}
        >
          <Profile user={user} />
        </AccountSettings>
      </ScrollView>
    </SafeAreaView>
  );
}
