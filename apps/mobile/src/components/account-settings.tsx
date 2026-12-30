import { SymbolView } from 'expo-symbols';
import { Brand } from './brand';
import { useStats } from './scores';
import {
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useCallback,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Action, AppearancePicker, card, usePrism } from './prism';
import { useAuth } from '@/auth/session';
import { type User } from '@/auth/client';
import {
  fields,
  keys,
  changes,
  photoUrl,
  publicDetails,
  notifications,
  preferenceKeys,
  preferences,
  sessions,
  passwordBody,
  confirmed,
  httpsUrl,
  type Details,
  type Preferences,
} from '@/auth/account';

const web = process.env.EXPO_PUBLIC_WEB_URL;
const profilePath = '/leaderboard/me/profile';
const prefsPath = '/account/notification-preferences';
const icons = {
  personal: ['person', 'person'],
  public: ['globe', 'public'],
  privacy: ['shield', 'shield'],
  security: ['lock', 'lock'],
  devices: ['iphone', 'smartphone'],
  alerts: ['bell', 'notifications'],
  appearance: ['moon', 'dark_mode'],
} as const;
const labels = {
  personal: 'Personal details',
  public: 'Public profile',
  privacy: 'Privacy and rankings',
  security: 'Change password',
  devices: 'Signed-in devices',
  alerts: 'Notification preferences',
  appearance: 'Appearance',
};
type Section = keyof typeof labels;
type Public = ReturnType<typeof publicDetails>;
type Device = ReturnType<typeof sessions>[number];
function confirm(
  title: string,
  message: string,
  action: string,
  run: () => void
) {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, onPress: run },
  ]);
}
export function Avatar({
  name,
  url,
  size = 64,
}: {
  name: string;
  url?: string;
  size?: number;
}) {
  const { p } = usePrism();
  const [failed, setFailed] = useState('');
  const uri = url && photoUrl(url, web);
  return (
    <View
      style={{
        height: size,
        width: size,
        borderRadius: size / 2,
        backgroundColor: p.soft,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {uri && uri !== failed ? (
        <Image
          source={{ uri }}
          accessibilityLabel="Profile photo"
          cachePolicy="memory"
          style={{ width: size, height: size }}
          onError={() => setFailed(uri)}
        />
      ) : (
        <Text
          style={{ fontSize: size * 0.4, color: p.accent, fontWeight: '800' }}
        >
          {Array.from(name)[0]?.toUpperCase()}
        </Text>
      )}
    </View>
  );
}
function useSettingsSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const lock = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function save(task: () => Promise<void>, success: string) {
    if (lock.current || !active.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await task();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save your changes.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { busy, error, setError, message, setMessage, save };
}
export function AccountSettings({
  user,
  children,
  initialAlerts = false,
}: {
  initialAlerts?: boolean;
  user: User;
  children: ReactNode;
}) {
  const { account, logout } = useAuth();
  const { p } = usePrism();
  const admin = user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN';
  const { stats } = useStats(!admin);
  const [year, setYear] = useState<number>();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      account('/account/profile')
        .then((value) => {
          const info = (value as { user: { id: string; createdAt: string } })
            .user;
          const joined = new Date(info.createdAt).getFullYear();
          if (live && info.id === user.id && Number.isFinite(joined))
            setYear(joined);
        })
        .catch(() => {
          if (live) setYear(undefined);
        });
      return () => {
        live = false;
      };
    }, [account, user.id])
  );
  const [request, load] = useState<{ section?: Section }>(
    initialAlerts ? { section: 'alerts' } : {}
  );
  const { section } = request;

  const [profile, setProfile] = useState<Public>();
  const [draft, setDraft] = useState<Details>();
  const [devices, setDevices] = useState<Device[]>();
  const [alerts, setAlerts] = useState<Preferences>();
  const [passwords, setPasswords] = useState(['', '', '']);
  const { busy, error, setError, message, setMessage, save } =
    useSettingsSave();
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  function open(next?: Section) {
    setPasswords(['', '', '']);
    load({ section: next });
  }
  useFocusEffect(
    useCallback(
      () => () => {
        setPasswords(['', '', '']);
        load({});
      },
      []
    )
  );
  const apply = useCallback((value: unknown) => {
    const result = publicDetails(value);
    setProfile(result);
    setDraft(result.details);
    setPreview(false);
  }, []);
  useFocusEffect(
    useCallback(() => {
      const { section } = request;
      let live = true;
      setError('');
      setMessage('');
      const fetchData = async () => {
        if (section === 'devices') {
          const data = sessions(await account('/account/sessions'));
          if (live) setDevices(data);
        } else if (section === 'alerts') {
          const data = preferences(await account(prefsPath));
          if (live) setAlerts(data);
        } else if (
          !admin &&
          (!section || section === 'public' || section === 'privacy')
        ) {
          const data = await account(profilePath);
          if (live) apply(data);
        }
      };
      setLoading(true);
      fetchData()
        .catch(() => {
          if (!live) return;
          if (section === 'alerts') setAlerts(undefined);
          else if (section === 'devices') setDevices(undefined);
          else setProfile(undefined);
          setError(
            'Could not load these settings. Check your connection and retry.'
          );
        })
        .finally(() => {
          if (live) setLoading(false);
        });
      return () => {
        live = false;
      };
    }, [admin, account, apply, request, setError, setMessage])
  );
  const body = { color: p.body, fontSize: 16, lineHeight: 23 };
  const heading = { color: p.title, fontWeight: '800', fontSize: 18 } as const;
  function input(
    label: string,
    value: string,
    onChangeText: (v: string) => void,
    maxLength: number,
    secure = false,
    multiline = false
  ) {
    return (
      <View key={label} style={{ gap: 6 }}>
        <Text style={{ color: p.title, fontWeight: '700' }}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          value={value}
          editable={!busy}
          secureTextEntry={secure}
          autoCorrect={false}
          autoCapitalize="none"
          multiline={multiline}
          maxLength={maxLength}
          onChangeText={(v) => {
            setMessage('');
            setError('');
            onChangeText(v);
          }}
          style={{
            backgroundColor: p.canvas,
            color: p.title,
            minHeight: multiline ? 100 : 50,
            borderColor: p.outline,
            borderWidth: 1,
            borderRadius: 12,
            padding: 12,
            fontSize: 16,
          }}
        />
      </View>
    );
  }
  function toggle(join: boolean) {
    if (!profile) return;
    const next = !(join ? profile.joined : profile.enabled);
    const action = join
      ? next
        ? 'Join leaderboard'
        : 'Leave leaderboard'
      : next
        ? 'Enable public profile'
        : 'Hide public profile';
    confirm(
      action,
      next
        ? join
          ? 'Your display name, eligible score, performance band, percentile and rank may be public. An enabled profile can appear alongside them.'
          : 'Your profile details and photo may be visible to anyone once you are ranked.'
        : join
          ? 'Your ranking and linked profile will leave the public leaderboard. Your saved profile preference stays unchanged.'
          : 'Your profile and photo will be hidden. Your name and eligible score can still appear on the leaderboard.',
      action,
      () =>
        void save(async () => {
          if (join) {
            const data = await account('/leaderboard/me', { optIn: next });
            if (
              (data as { preferences?: { optIn?: boolean } })?.preferences
                ?.optIn !== next
            )
              throw new Error('Reload to confirm leaderboard participation.');
            setProfile(undefined);
            apply(await account(profilePath));
          } else
            apply(await account(profilePath, { publicProfileEnabled: next }));
        }, 'Privacy settings saved.')
    );
  }
  function editor(info: Public, form: Details) {
    function commit() {
      void save(async () => {
        const patch = changes(form, info.details);
        if (!Object.keys(patch).length) throw new Error('No changes to save.');
        apply(await account(profilePath, patch));
      }, 'Profile saved.');
    }
    return (
      <>
        <Text style={body}>
          Your display name can appear on the leaderboard. Other details are
          shared when your public profile is visible.
        </Text>
        <Action
          label={preview ? 'Close preview' : 'Preview public details'}
          onPress={() => setPreview(!preview)}
        />
        {preview && (
          <View
            style={{
              gap: 8,
              padding: 14,
              backgroundColor: p.canvas,
              borderRadius: 12,
            }}
          >
            <Avatar
              name={form.displayName || 'IQMeridian'}
              url={form.avatarUrl}
            />
            <Text style={heading}>
              {form.displayName || 'IQMeridian member'}
            </Text>
            {(
              [
                'profileSlug',
                'headline',
                'bio',
                'location',
                'quote',
                'websiteUrl',
              ] as const
            ).map((k) =>
              form[k] ? (
                <Text style={body} key={k}>
                  {k === 'profileSlug' ? '@' : ''}
                  {form[k]}
                </Text>
              ) : null
            )}
            <Text style={body}>
              When ranked, your eligible score and rank may also appear.
            </Text>
          </View>
        )}
        {keys.map((key) => (
          <View key={key} style={{ gap: 6 }}>
            {input(
              fields[key][0],
              form[key],
              (v) => setDraft({ ...form, [key]: v }),
              fields[key][1],
              false,
              key === 'bio'
            )}
            {key === 'profileSlug' && (
              <Text style={body}>
                Your profile link uses lowercase letters, numbers and hyphens.
              </Text>
            )}
            {key === 'avatarUrl' && (
              <>
                <Text style={body}>
                  Use a public HTTPS image link. The image host can see image
                  requests.
                </Text>
                {!!form.avatarUrl && (
                  <Action
                    label="Remove photo"
                    disabled={busy}
                    onPress={() => {
                      setDraft({ ...form, avatarUrl: '' });
                      setMessage('Save your profile to remove the photo.');
                    }}
                  />
                )}
              </>
            )}
          </View>
        ))}
        <Action
          primary
          label="Save profile"
          busy={busy}
          onPress={() =>
            info.joined
              ? confirm(
                  'Save public changes?',
                  'Changes to visible details take effect immediately.',
                  'Save',
                  commit
                )
              : commit()
          }
        />
      </>
    );
  }
  function content() {
    if (section === 'security')
      return (
        <>
          <Text style={body}>
            Use 12 to 128 characters. Changing your password signs out other
            devices.
          </Text>
          {['Current password', 'New password', 'Confirm new password'].map(
            (label, i) =>
              input(
                label,
                passwords[i],
                (v) =>
                  setPasswords(passwords.map((old, j) => (j === i ? v : old))),
                128,
                true
              )
          )}
          <Action
            primary
            busy={busy}
            label="Change password"
            onPress={() =>
              void save(async () => {
                const data = passwordBody(
                  passwords[0],
                  passwords[1],
                  passwords[2]
                );
                confirmed(await account('change-password', data));
                setPasswords(['', '', '']);
              }, 'Password changed. Other sessions have been signed out.')
            }
          />
        </>
      );
    if (section === 'devices' && devices) {
      function revoke(device?: Device) {
        const action = device
          ? 'Sign out device'
          : 'Sign out all other devices';
        confirm(
          action,
          'You will stay signed in on this device.',
          action,
          () =>
            void save(async () => {
              confirmed(
                await account(
                  device
                    ? '/account/sessions/' +
                        encodeURIComponent(device.id) +
                        '/revoke'
                    : '/account/sessions/revoke-others',
                  {}
                )
              );
              setDevices((old) =>
                old?.filter((row) =>
                  device ? row.id !== device.id : row.current
                )
              );
            }, 'Session access revoked.')
        );
      }
      return (
        <>
          <Text style={body}>
            Active sessions among your 25 most recent sign-ins.
          </Text>
          {devices.map((device) => (
            <View key={device.id} style={{ gap: 8 }}>
              <Text style={heading}>
                {device.current ? 'This device' : device.label}
              </Text>
              <Text style={body}>
                {new Date(device.created).toLocaleString()}
              </Text>
              {!device.current && (
                <Action
                  label="Sign out device"
                  disabled={busy}
                  onPress={() => revoke(device)}
                />
              )}
            </View>
          ))}
          <Action
            label="Sign out all other devices"
            busy={busy}
            onPress={() => revoke()}
          />
        </>
      );
    }
    if (section === 'alerts' && alerts)
      return (
        <>
          {preferenceKeys.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="switch"
              accessibilityState={{ checked: alerts[key] }}
              disabled={busy}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 48,
              }}
              onPress={() => {
                setMessage('');
                setAlerts({ ...alerts, [key]: !alerts[key] });
              }}
            >
              <Text style={[body, { flex: 1 }]}>{notifications[key]}</Text>
              <Text style={{ color: p.accent, fontWeight: '800' }}>
                {alerts[key] ? 'On' : 'Off'}
              </Text>
            </Pressable>
          ))}
          <Action
            label="Save preferences"
            primary
            busy={busy}
            onPress={() =>
              void save(async () => {
                const data = await account(prefsPath, alerts);
                setAlerts(
                  preferences((data as { preferences: unknown }).preferences)
                );
              }, 'Preferences saved.')
            }
          />
        </>
      );
    if (profile && section === 'public' && draft) return editor(profile, draft);
    if (profile && section === 'privacy') {
      const url =
        web && httpsUrl(web) && profile.visible && profile.details.profileSlug
          ? new URL(
              '/leaderboard/profile/' +
                encodeURIComponent(profile.details.profileSlug),
              web
            ).href
          : undefined;
      return (
        <>
          <Text style={heading}>
            {profile.joined
              ? 'Leaderboard participation on'
              : 'Leaderboard participation off'}
          </Text>
          <Text style={body}>
            {profile.rank
              ? 'Rank #' + profile.rank
              : profile.eligible
                ? 'Your account has an eligible result.'
                : 'An eligible score is required for ranking. Practice scores are excluded.'}
          </Text>
          <Action
            disabled={busy}
            label={profile.joined ? 'Leave leaderboard' : 'Join leaderboard'}
            onPress={() => toggle(true)}
          />
          <Text style={heading}>
            {profile.visible
              ? 'Profile is public'
              : profile.enabled
                ? 'Profile enabled, awaiting ranking'
                : 'Profile hidden'}
          </Text>
          <Text style={body}>
            Public profiles require leaderboard participation and a qualifying
            rank. Edit your display name and photo in Public profile.
          </Text>
          <Action
            disabled={busy}
            label={
              profile.enabled ? 'Hide public profile' : 'Enable public profile'
            }
            onPress={() => toggle(false)}
          />
          {url && (
            <Action
              label="Share public profile"
              onPress={() =>
                void Share.share({ message: url }).catch(() =>
                  setError('Unable to share this link.')
                )
              }
            />
          )}
        </>
      );
    }
    return null;
  }
  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Brand compact />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Appearance settings"
          style={{ padding: 10 }}
          onPress={() => open('appearance')}
        >
          <SymbolView
            name={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
            size={24}
            tintColor={p.title}
          />
        </Pressable>
      </View>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            admin ? 'Edit personal details' : 'Edit public profile'
          }
          onPress={() => open(admin ? 'personal' : 'public')}
        >
          <Avatar
            size={96}
            name={user.name || user.email}
            url={profile?.details.avatarUrl}
          />
          <View
            style={{
              position: 'absolute',
              right: -2,
              bottom: 0,
              backgroundColor: p.action,
              padding: 7,
              borderRadius: 18,
            }}
          >
            <SymbolView
              name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
              size={18}
              tintColor={p.onAction}
            />
          </View>
        </Pressable>
        <Text style={[heading, { fontSize: 25, textAlign: 'center' }]}>
          {user.name || user.email}
        </Text>
        {!!profile?.details.profileSlug && (
          <Text style={body}>@{profile.details.profileSlug}</Text>
        )}
        {admin && (
          <>
            <Text style={{ color: p.accent, fontWeight: '700' }}>
              {user.role === 'SUPER_ADMIN'
                ? 'Super administrator'
                : 'Platform administrator'}
            </Text>
            <Text selectable style={body}>
              {user.email}
            </Text>
          </>
        )}
        {!!year && (
          <Text
            style={{
              color: p.body,
              borderColor: p.border,
              borderWidth: 1,
              borderRadius: 16,
              paddingHorizontal: 14,
              paddingVertical: 6,
            }}
          >
            Member since {year}
          </Text>
        )}
      </View>
      {stats && (
        <View style={[card(p), { flexDirection: 'row' }]}>
          {[stats.total, stats.result?.best].map((value, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                alignItems: 'center',
                borderLeftWidth: i,
                borderColor: p.border,
                gap: 4,
              }}
            >
              <Text style={[heading, { fontSize: 23 }]}>
                {value ?? '\u2014'}
              </Text>
              <Text style={{ color: p.muted, textAlign: 'center' }}>
                {i === 0
                  ? 'Tests completed'
                  : stats.result?.practice
                    ? 'Practice best'
                    : 'Personal best'}
              </Text>
            </View>
          ))}
        </View>
      )}
      {!section && !!error && (
        <>
          <Action label="Reload profile" onPress={() => open()} />
          <Text accessibilityRole="alert" style={body}>
            {error}
          </Text>
        </>
      )}

      {[
        (admin
          ? ['personal', 'security', 'devices']
          : ['personal', 'public', 'privacy']) as Section[],
        (admin
          ? ['alerts', 'appearance']
          : ['security', 'devices', 'alerts', 'appearance']) as Section[],
      ].map((group) => (
        <View key={group[0]} style={[card(p), { gap: 0, paddingVertical: 2 }]}>
          {group.map((key, i) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              disabled={busy}
              onPress={() => open(key)}
              style={{
                flexDirection: 'row',
                gap: 13,
                minHeight: 56,
                alignItems: 'center',
                borderColor: p.border,
                borderTopWidth: i ? 0.5 : 0,
              }}
            >
              <View
                style={{
                  backgroundColor: p.soft,
                  borderRadius: 10,
                  padding: 7,
                }}
              >
                <SymbolView
                  name={{
                    ios: icons[key][0],
                    android: icons[key][1],
                    web: icons[key][1],
                  }}
                  size={20}
                  tintColor={p.accent}
                />
              </View>
              <Text
                style={{
                  color: p.title,
                  flex: 1,
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                {labels[key]}
              </Text>
              <SymbolView
                name={{
                  ios: 'chevron.right',
                  android: 'chevron_right',
                  web: 'chevron_right',
                }}
                size={17}
                tintColor={p.muted}
              />
            </Pressable>
          ))}
        </View>
      ))}
      {section && (
        <Modal
          animationType="slide"
          onRequestClose={() => {
            if (!busy) open();
          }}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                paddingHorizontal: 16,
                paddingVertical: 10,
              }}
            >
              <Action label="Back" disabled={busy} onPress={() => open()} />
              <Text style={[heading, { flex: 1 }]}>{labels[section]}</Text>
            </View>
            <ScrollView
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 16 }}
            >
              {section === 'personal' ? (
                children
              ) : section === 'appearance' ? (
                <AppearancePicker />
              ) : (
                <View style={card(p)}>
                  {loading ? <ActivityIndicator color={p.accent} /> : content()}
                  {!!error && (
                    <Text accessibilityRole="alert" style={{ color: p.danger }}>
                      {error}
                    </Text>
                  )}
                  {!!error && section !== 'security' && (
                    <Action
                      label="Reload settings"
                      onPress={() => open(section)}
                    />
                  )}
                  {!!message && (
                    <Text accessibilityLiveRegion="polite" style={body}>
                      {message}
                    </Text>
                  )}
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() =>
          confirm(
            'Sign out of IQMeridian?',
            'Any active assessment timer will continue while you are signed out.',
            'Sign out',
            () => void logout()
          )
        }
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 48,
          paddingHorizontal: 10,
        }}
      >
        <SymbolView
          name={{
            ios: 'rectangle.portrait.and.arrow.right',
            android: 'logout',
            web: 'logout',
          }}
          tintColor={p.danger}
          size={20}
        />
        <Text style={{ color: p.danger, fontSize: 17, fontWeight: '700' }}>
          Sign out
        </Text>
      </Pressable>
    </>
  );
}
