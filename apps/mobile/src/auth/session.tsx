import { Action, usePrism } from '@/components/prism';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import {
  AppState,
  Platform,
  ActivityIndicator,
  View,
  Text,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { api, createClient, Failure, validUser, type User } from './client';

function storageKey() {
  return 'iqmeridian.refresh.' + api.replace(/[^a-zA-Z0-9._-]/g, '_');
}
const client = createClient();
const native = Platform.OS !== 'web';
const Auth = createContext<{
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  notice: string;
  assessmentRequest: typeof client.authorized;
  author: typeof client.author;
  adminDefault: typeof client.adminDefault;
  account: typeof client.account;
  dashboard: typeof client.dashboard;
  history: typeof client.history;
  summary: typeof client.summary;
  updateName: (name: string) => Promise<void>;
} | null>(null);
export function useAuth() {
  return useContext(Auth)!;
}
async function remove() {
  client.clear();
  if (native) await SecureStore.deleteItemAsync(storageKey());
}
export function Provider({ children }: { children: ReactNode }) {
  const { p } = usePrism();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'remove' | 'sync' | null>(null);
  const [notice, setNotice] = useState('');
  // Queue sign-out if a foreground session check is still in flight.
  const lock = useRef({ busy: false, signOutRequested: false });
  async function logout() {
    if (lock.current.busy) {
      lock.current.signOutRequested = true;
      setLoading(true);
      return;
    }
    lock.current.busy = true;
    setLoading(true);
    setUser(null);
    setError(null);
    setNotice('');
    try {
      if (client.session()) await client.authorized('logout', {});
      else
        setNotice('Signed out locally. The server could not confirm sign-out.');
    } catch {
      setNotice('Signed out locally. The server could not confirm sign-out.');
    } finally {
      try {
        await remove();
      } catch {
        setError('remove');
      }
      lock.current.busy = false;
      setLoading(false);
    }
  }
  async function sync() {
    if (lock.current.busy) return;
    lock.current.busy = true;
    setError(null);
    try {
      const active = client.session();
      if (active) {
        const { user: profile } = await client.authorized('me');
        if (!validUser(profile) || profile.id !== active.user.id)
          throw new Failure('Inactive session', 401);
        setUser(profile);
      } else if (native) {
        const token = await SecureStore.getItemAsync(storageKey());
        if (token) setUser((await client.refresh(token)).user);
      }
    } catch (e) {
      if (e instanceof Failure && [401, 403].includes(e.status)) {
        setUser(null);
        setNotice('Your session ended. Sign in again.');
        try {
          await remove();
        } catch {
          setError('remove');
        }
      } else setError('sync');
    } finally {
      lock.current.busy = false;
      if (lock.current.signOutRequested) {
        lock.current.signOutRequested = false;
        void logout();
      } else setLoading(false);
    }
  }
  useEffect(() => {
    const initial = setTimeout(() => void sync(), 0);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && client.session()) void sync();
    });
    const timer = setInterval(() => {
      const session = client.session();
      if (
        session &&
        AppState.currentState === 'active' &&
        Date.parse(session.accessTokenExpiresAt) <= Date.now() + 30000
      )
        void sync();
    }, 15000);
    return () => {
      clearTimeout(initial);
      subscription.remove();
      clearInterval(timer);
    };
    // The client and the operation lock are stable across renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function login(email: string, password: string) {
    if (lock.current.busy) throw new Failure('Please wait and retry.');
    lock.current.busy = true;
    try {
      const session = await client.login(email, password);
      try {
        if (native)
          await SecureStore.setItemAsync(storageKey(), session.refreshToken, {
            keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          });
      } catch {
        await client.authorized('logout', {}).catch(() => undefined);
        client.clear();
        throw new Failure(
          'Unable to save this session securely. Unlock your device and retry.'
        );
      }
      setNotice('');
      setUser(session.user);
    } finally {
      lock.current.busy = false;
    }
  }
  async function updateName(name: string) {
    if (lock.current.busy) throw new Failure('Please wait and retry.');
    lock.current.busy = true;
    try {
      setUser(await client.updateName(name));
    } finally {
      lock.current.busy = false;
      if (lock.current.signOutRequested) {
        lock.current.signOutRequested = false;
        void logout();
      }
    }
  }
  if (loading || error)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: p.canvas,
          justifyContent: 'center',
          padding: 32,
          gap: 16,
        }}
      >
        {loading ? (
          <ActivityIndicator
            accessibilityLabel="Restoring your session"
            color={p.accent}
          />
        ) : (
          <>
            <Text style={{ color: p.title }}>
              {error === 'remove'
                ? 'Could not clear the saved session. Unlock your device and try again.'
                : 'Unable to check your session. Check your connection and retry.'}
            </Text>
            {error === 'sync' && (
              <Action
                label="Retry"
                onPress={() => {
                  setLoading(true);
                  void sync();
                }}
              />
            )}
            <Action
              label={error === 'remove' ? 'Retry sign-out' : 'Sign out'}
              onPress={logout}
            />
          </>
        )}
      </View>
    );
  return (
    <Auth.Provider
      value={{
        user,
        login,
        logout,
        notice,
        assessmentRequest: client.authorized,
        author: client.author,
        adminDefault: client.adminDefault,
        account: client.account,
        dashboard: client.dashboard,
        history: client.history,
        summary: client.summary,
        updateName,
      }}
    >
      {children}
    </Auth.Provider>
  );
}
