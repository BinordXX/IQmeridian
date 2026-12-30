import { themed, usePrism, Action, card } from '@/components/prism';
import { Brand } from '@/components/brand';
import { useState } from 'react';
import { Link, router, useLocalSearchParams } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Switch,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from './session';
import {
  api,
  ConnectionFailure,
  emailToken,
  Failure,
  submitAction,
} from './client';

const titles = {
  login: 'Sign in',
  register: 'Create account',
  'verify-email': 'Verify email',
  'forgot-password': 'Send reset link',
  'reset-password': 'Reset password',
  account: 'My account',
};
const web = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/+$/, '');
export default function Screen({ page }: { page: keyof typeof titles }) {
  const s = useStyles();
  const { p } = usePrism();
  const { user, logout, login } = useAuth();
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const [email, setEmail] = useState(
    typeof params.email === 'string' ? params.email : ''
  );
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [token, setToken] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const register = page === 'register',
    reset = page === 'reset-password',
    verify = page === 'verify-email',
    forgot = page === 'forgot-password';
  const value = token ?? (typeof params.token === 'string' ? params.token : '');
  async function submit(resend = false) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    const address = email.trim().toLowerCase();
    try {
      if (page === 'account') return await logout();
      if ((resend || (!verify && !reset)) && !address)
        throw new Failure('Enter your email address.');
      if (resend) {
        await submitAction('resend-email-verification', { email: address });
        setMessage(
          'If verification is pending, check your inbox for a new link.'
        );
        return;
      }
      if (register || reset) {
        if (password.length < 12 || password.length > 128)
          throw new Failure('Use 12 to 128 characters.');
        if (password !== confirm) throw new Failure('Passwords do not match.');
      }
      if (page === 'login') {
        if (password.length > 128)
          throw new Failure('Passwords can contain up to 128 characters.');
        if (!password) throw new Failure('Enter your password.');
        await login(address, password);
      } else if (register) {
        if (!name.trim() || !accepted)
          throw new Failure('Enter your name and accept the terms.');
        await submitAction(page, {
          name: name.trim(),
          email: address,
          password,
        });
        router.replace({
          pathname: '/verify-email',
          params: { email: address },
        });
      } else if (forgot) {
        await submitAction(page, { email: address });
        setMessage(
          'If the account is eligible, a reset link will arrive by email.'
        );
        setDone(true);
      } else {
        const code = emailToken(value, page);
        if (code.length < 20)
          throw new Failure('Paste the complete link from your email.');
        await submitAction(
          page,
          reset
            ? { token: code, password, confirmPassword: confirm }
            : { token: code }
        );
        router.setParams({ token: undefined });
        setToken('');
        setPassword('');
        setConfirm('');
        setMessage(
          reset
            ? 'Password updated. Sign in with your new password.'
            : 'Email verified. You can now sign in.'
        );
        setDone(true);
      }
    } catch (e) {
      if (
        __DEV__ &&
        Platform.OS === 'ios' &&
        e instanceof ConnectionFailure &&
        /^http:\/\/[0-9.]+:3001$/.test(api)
      ) {
        setError(
          e.message +
            ' Check that Local Network is enabled for Expo Go in Settings. Test ' +
            api +
            ' in Safari on the same Wi-Fi.'
        );
        return;
      }
      setError(
        e instanceof Failure
          ? e.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }
  function field(
    label: string,
    text: string,
    change: (s: string) => void,
    kind: 'email' | 'password' | 'token' | 'name'
  ) {
    return (
      <View style={{ gap: 7 }}>
        <Text style={s.label}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          editable={!busy}
          value={text}
          onChangeText={change}
          style={s.input}
          autoCorrect={false}
          autoCapitalize={kind === 'name' ? 'words' : 'none'}
          keyboardType={kind === 'email' ? 'email-address' : 'default'}
          secureTextEntry={kind === 'password' || kind === 'token'}
          autoComplete={
            kind === 'password'
              ? page === 'login'
                ? 'current-password'
                : 'new-password'
              : kind === 'token'
                ? 'off'
                : kind
          }
          maxLength={kind === 'name' ? 120 : kind === 'email' ? 320 : 4096}
        />
      </View>
    );
  }
  function action(label: string, resend = false) {
    return (
      <Action
        label={label}
        onPress={() => void submit(resend)}
        primary={!resend}
        disabled={busy}
        busy={busy && !resend}
      />
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.wrap}
        >
          {user ? (
            <Brand />
          ) : (
            <Link href="/" replace asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Back to IQMeridian"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  minHeight: 44,
                }}
              >
                <Text style={s.link}>{'\u2039'}</Text>
                <Brand />
              </Pressable>
            </Link>
          )}
          <Text accessibilityRole="header" style={s.title}>
            {titles[page]}
          </Text>
          <View style={s.card}>
            {user ? (
              <>
                <Text style={s.label}>{user.name || user.email}</Text>
                <Text style={s.body}>
                  {user.email} · {user.role}
                </Text>
                {action('Sign out')}
              </>
            ) : (
              !done && (
                <>
                  {(verify || reset) && (
                    <>
                      <Text style={s.body}>
                        Copy the full {verify ? 'verification' : 'reset'} link
                        from your email and paste it here. The short email code
                        cannot be used here. If you already completed it in your
                        browser, sign in below.
                      </Text>
                      {field('Email link or token', value, setToken, 'token')}
                    </>
                  )}
                  {register && field('Full name', name, setName, 'name')}
                  {!verify &&
                    !reset &&
                    field('Email', email, setEmail, 'email')}
                  {!verify &&
                    !forgot &&
                    field(
                      register || reset
                        ? 'New password (12–128 characters)'
                        : 'Password',
                      password,
                      setPassword,
                      'password'
                    )}
                  {(register || reset) &&
                    field('Confirm password', confirm, setConfirm, 'password')}
                  {register && (
                    <>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <Switch
                          accessibilityLabel="Accept platform terms"
                          value={accepted}
                          onValueChange={setAccepted}
                        />
                        <Text style={[s.body, { flex: 1 }]}>
                          I accept the platform terms and acknowledge the
                          privacy policy.
                        </Text>
                      </View>
                      {web && (
                        <View style={{ flexDirection: 'row', gap: 20 }}>
                          {['terms', 'privacy'].map((path) => (
                            <Text
                              key={path}
                              accessibilityRole="link"
                              style={s.link}
                              onPress={() =>
                                void Linking.openURL(web + '/' + path).catch(
                                  () => setError('Cannot open this page.')
                                )
                              }
                            >
                              {path === 'terms' ? 'Terms' : 'Privacy'}
                            </Text>
                          ))}
                        </View>
                      )}
                    </>
                  )}
                  {action(titles[page])}
                  {verify && (
                    <>
                      {field(
                        'Need a new link? Enter your email',
                        email,
                        setEmail,
                        'email'
                      )}
                      {action('Resend verification', true)}
                    </>
                  )}
                </>
              )
            )}
            {!!error && (
              <Text
                accessibilityRole="alert"
                style={[s.body, { color: p.danger }]}
              >
                {error}
              </Text>
            )}
            {!!message && (
              <Text accessibilityLiveRegion="polite" style={s.body}>
                {message}
              </Text>
            )}
          </View>
          {!user && !busy && (
            <>
              {page === 'login' ? (
                <>
                  <Link style={s.link} href="/forgot-password">
                    Forgot password?
                  </Link>
                  <Link
                    style={s.link}
                    href={{
                      pathname: '/verify-email',
                      params: { email: email.trim() },
                    }}
                  >
                    Verify email or resend link
                  </Link>
                  <Link style={s.link} href="/register">
                    Create account
                  </Link>
                </>
              ) : (
                <Link style={s.link} replace href="/login">
                  Sign in
                </Link>
              )}
              {forgot && (
                <Link style={s.link} href="/reset-password">
                  I have a reset link
                </Link>
              )}
              {reset && !done && (
                <Link style={s.link} replace href="/forgot-password">
                  Request another link
                </Link>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const useStyles = themed((p) =>
  StyleSheet.create({
    wrap: {
      padding: 24,
      gap: 18,
      maxWidth: 580,
      width: '100%',
      alignSelf: 'center',
      paddingBottom: 48,
    },
    title: {
      fontSize: 36,
      fontWeight: '900',
      letterSpacing: -1,
      color: p.title,
    },
    card: card(p),
    input: {
      backgroundColor: p.canvas,
      color: p.title,
      fontSize: 16,
      borderRadius: 12,
      paddingHorizontal: 14,
      minHeight: 52,
      borderWidth: 1,
      borderColor: p.outline,
    },
    label: { color: p.title, fontWeight: '700', fontSize: 15 },
    body: { color: p.body, lineHeight: 22, fontSize: 15 },
    link: {
      color: p.accent,
      fontWeight: '800',
      fontSize: 16,
      paddingVertical: 10,
    },
  })
);
