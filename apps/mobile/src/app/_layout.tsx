import { PrismProvider, usePrism } from '@/components/prism';
import { useState } from 'react';
import {
  Button,
  Platform,
  KeyboardAvoidingView,
  Text,
  TextInput,
} from 'react-native';
import { api, setDevelopmentHost } from '@/auth/client';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Provider, useAuth } from '@/auth/session';
function Routes() {
  const { p } = usePrism();
  const { user } = useAuth();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: p.canvas },
      }}
    >
      <Stack.Protected guard={!user}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="verify-email" />
        <Stack.Screen name="reset-password" />
      </Stack.Protected>
      <Stack.Protected guard={user?.role === 'CONSUMER'}>
        <Stack.Screen name="(consumer)" />
        <Stack.Screen name="assessment" />
      </Stack.Protected>
      <Stack.Protected
        guard={user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN'}
      >
        <Stack.Screen name="admin" />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="account" />
      </Stack.Protected>
      {/* Keep the starter demo out of the authentication flow. */}
      <Stack.Protected guard={false}>
        <Stack.Screen name="explore" />
      </Stack.Protected>
    </Stack>
  );
}
export default function Layout() {
  return (
    <PrismProvider>
      <Bars />
      <Shell />
    </PrismProvider>
  );
}
function Bars() {
  const { dark } = usePrism();
  return <StatusBar style={dark ? 'light' : 'dark'} />;
}
function Shell() {
  const { p } = usePrism();
  const [ready, setReady] = useState(!!api);
  const [host, setHost] = useState('');
  const [invalid, setInvalid] = useState(false);
  if (__DEV__ && Platform.OS !== 'web' && !ready) {
    return (
      <KeyboardAvoidingView
        behavior="padding"
        style={{
          flex: 1,
          backgroundColor: p.canvas,
          justifyContent: 'center',
          padding: 28,
          gap: 18,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ fontSize: 26, color: p.accent, fontWeight: '800' }}
        >
          Connect to IQMeridian
        </Text>
        <Text style={{ color: p.body, lineHeight: 22 }}>
          Expo could not detect the development server. Enter the private IPv4
          address of your own computer on this Wi-Fi network. The API uses port
          3001.
        </Text>
        <TextInput
          accessibilityLabel="Computer IPv4 address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="192.168.x.x"
          placeholderTextColor={p.muted}
          value={host}
          onChangeText={(value) => {
            setHost(value);
            setInvalid(false);
          }}
          style={{
            color: p.title,
            borderColor: p.outline,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
            fontSize: 18,
          }}
        />
        {invalid && (
          <Text accessibilityRole="alert" style={{ color: p.danger }}>
            Enter a valid private IPv4 address.
          </Text>
        )}
        <Button
          title="Use this address"
          onPress={() => {
            if (setDevelopmentHost(host)) setReady(true);
            else setInvalid(true);
          }}
        />
      </KeyboardAvoidingView>
    );
  }
  return (
    <Provider>
      <Routes />
    </Provider>
  );
}
