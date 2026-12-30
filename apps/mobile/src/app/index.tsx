import { themed, usePrism, Action } from '@/components/prism';
import { Brand } from '@/components/brand';
import { Link, router } from 'expo-router';
import { useAuth } from '@/auth/session';
import { api as API_URL } from '@/auth/client';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ConnectionStatus =
  | 'checking'
  | 'connected'
  | 'disconnected'
  | 'unconfigured';

export default function HomeScreen() {
  const styles = useStyles();
  const { p } = usePrism();
  const { notice } = useAuth();
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('checking');

  const [connectionMessage, setConnectionMessage] = useState(
    'Checking IQMeridian services...'
  );

  const checkConnection = useCallback(async () => {
    if (!API_URL) {
      setConnectionStatus('unconfigured');
      setConnectionMessage('Mobile API address has not been configured.');
      return;
    }

    setConnectionStatus('checking');
    setConnectionMessage('Connecting to IQMeridian API...');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`${API_URL}/`, {
        method: 'GET',
        signal: controller.signal,
      });

      const responseText = await response.text();

      if (response.ok && responseText.includes('IQMeridian API is running')) {
        setConnectionStatus('connected');
        setConnectionMessage('Connected.');
      } else {
        setConnectionStatus('disconnected');
        setConnectionMessage(
          `Unexpected API response (HTTP ${response.status}).`
        );
      }
    } catch {
      setConnectionStatus('disconnected');
      setConnectionMessage(
        'Unable to connect. Check your Wi-Fi connection and try again.'
      );
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    if (!__DEV__) return;
    const initial = setTimeout(() => void checkConnection(), 0);
    return () => clearTimeout(initial);
  }, [checkConnection]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Brand stacked />
        <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={styles.heading}>
            Discover your <Text style={{ color: p.accent }}>potential.</Text>
          </Text>
          <Text style={styles.description}>
            Challenge your reasoning, review your results and track your
            progress over time.
          </Text>
        </View>
        <View style={{ gap: 12 }}>
          {!!notice && <Text style={styles.description}>{notice}</Text>}
          <Action
            label="Sign in"
            primary
            onPress={() => router.push('/login')}
          />
          <Link
            href="/register"
            style={{
              color: p.accent,
              fontWeight: '800',
              textAlign: 'center',
              padding: 14,
            }}
          >
            Create account
          </Link>
        </View>

        {__DEV__ &&
          (connectionStatus === 'disconnected' ||
            connectionStatus === 'unconfigured') && (
            <View style={{ gap: 8 }}>
              <Text style={styles.description} accessibilityRole="alert">
                {connectionMessage}
              </Text>
              <Text style={styles.description} selectable>
                {API_URL}
              </Text>
              <Action
                label="Retry connection"
                onPress={() => void checkConnection()}
              />
            </View>
          )}
      </ScrollView>
    </SafeAreaView>
  );
}
const useStyles = themed((p) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: p.canvas,
    },
    container: {
      paddingHorizontal: 22,
      paddingTop: 28,
      flexGrow: 1,
      justifyContent: 'center',
      paddingBottom: 48,
      gap: 34,
      maxWidth: 580,
      width: '100%',
      alignSelf: 'center',
    },

    heading: {
      fontSize: 36,
      fontWeight: '900',
      letterSpacing: -1,
      color: p.title,
      textAlign: 'center',
    },
    description: {
      fontSize: 17,
      lineHeight: 25,
      color: p.body,
      textAlign: 'center',
    },
  })
);
