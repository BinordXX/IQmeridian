import { Scores, Rankings } from './scores';
import { publicDetails } from '@/auth/account';
import {
  useSafeAreaInsets,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import {
  Image,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AccountSettings, Avatar } from './account-settings';
import { SymbolView } from 'expo-symbols';
import { themed, usePrism, Action, card } from '@/components/prism';
import { Brand } from '@/components/brand';
import { useCallback, useEffect, useState } from 'react';
import {
  Failure,
  historyError,
  type Assessment,
  type Summary,
  type User,
} from '@/auth/client';
import { useAuth } from '@/auth/session';
import { assessmentTitle } from '@/assessment/delivery';

export function Result({ id }: { id: string }) {
  const s = useStyles();
  const { p } = usePrism();
  const { summary } = useAuth();
  const [result, setResult] = useState<Summary>();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    summary(id)
      .then((value) => {
        if (active) setResult(value);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [id, summary, attempt]);
  if (failed)
    return (
      <>
        <Text style={s.body}>Could not load this result.</Text>
        <Action
          label="Retry result"
          onPress={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        />
      </>
    );
  if (!result) return <ActivityIndicator color={p.accent} />;
  if ('message' in result) return <Text style={s.body}>{result.message}</Text>;
  return (
    <View style={s.detail}>
      {result.metrics.map(([label, value]) => (
        <View key={label} style={s.row}>
          <Text style={s.body}>{label}</Text>
          <Text style={s.value}>{value}</Text>
        </View>
      ))}
    </View>
  );
}
function Entry({ item }: { item: Assessment }) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const complete = item.status === 'COMPLETED';
  return (
    <View style={s.card}>
      <Text style={s.caption}>
        {item.status.replaceAll('_', ' ')} /{' '}
        {new Date(item.date).toLocaleDateString()}
      </Text>
      <Text style={s.heading}>{assessmentTitle(item.name)}</Text>
      {complete && (
        <Action
          label={open ? 'Close result' : 'View result'}
          onPress={() => setOpen(!open)}
        />
      )}
      {open && complete && <Result id={item.id} />}
    </View>
  );
}

function Updates({ close }: { close: () => void }) {
  const { history, dashboard } = useAuth();
  const s = useStyles();
  const { p } = usePrism();
  const [data, setData] = useState<{ resume: boolean; items: Assessment[] }>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;

    Promise.all([dashboard(), history(1)])
      .then(([stats, page]) => {
        if (live)
          setData({
            resume: stats.resume,
            items: page.items
              .filter((item) => item.status === 'COMPLETED')
              .slice(0, 3),
          });
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [dashboard, history, retry]);
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.heading}>
        Assessment updates
      </Text>
      {failed ? (
        <>
          <Text accessibilityRole="alert" style={s.body}>
            Could not load updates.
          </Text>
          <Action
            label="Retry"
            onPress={() => {
              setFailed(false);
              setRetry((n) => n + 1);
            }}
          />
        </>
      ) : !data ? (
        <ActivityIndicator
          accessibilityLabel="Loading updates"
          color={p.accent}
        />
      ) : (
        <>
          {data.resume && (
            <Action
              label="Resume test"
              onPress={() => {
                close();
                router.navigate('/test');
              }}
            />
          )}
          {!data.resume && !data.items.length && (
            <Text style={s.muted}>No recent updates.</Text>
          )}
          {data.items.map((item) => (
            <View key={item.id} style={{ gap: 4 }}>
              <Text style={s.body}>{assessmentTitle(item.name)}</Text>
              <Text style={s.muted}>
                Completed {new Date(item.date).toLocaleDateString()}
              </Text>
            </View>
          ))}
          {data.items.length > 0 && (
            <Action
              label="View history"
              onPress={() => {
                close();
                router.navigate({
                  pathname: '/history',
                  params: { view: 'list' },
                });
              }}
            />
          )}
        </>
      )}
      <Action label="Close updates" onPress={close} />
    </View>
  );
}
function ConsumerHeader({ user, page }: { user: User; page: string }) {
  const [open, setOpen] = useState(false);
  const { p } = usePrism();

  const { account } = useAuth();
  const [photo, setPhoto] = useState<string>();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (page === 'home')
        account('/leaderboard/me/profile')
          .then((info) => {
            if (live) setPhoto(publicDetails(info).details.avatarUrl);
          })
          .catch(() => {
            if (live) setPhoto(undefined);
          });
      return () => {
        live = false;
        setOpen(false);
      };
    }, [account, page])
  );
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          {page === 'home' ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open profile"
              onPress={() => router.navigate('/profile')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <Avatar size={44} name={user.name || user.email} url={photo} />
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  fontSize: 21,
                  fontWeight: '800',
                  color: p.title,
                }}
              >
                {user.name?.trim()
                  ? 'Hi, ' + user.name.trim().split(/\s+/)[0]
                  : 'Welcome'}
              </Text>
              <Image
                accessibilityLabel="IQMeridian"
                style={{ width: 34, height: 32 }}
                resizeMode="contain"
                source={require('../../assets/prism/symbol-on-dark.png')}
              />
            </Pressable>
          ) : (
            <Brand compact />
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel="Assessment updates"
          onPress={() => setOpen((value) => !value)}
          style={{
            height: 48,
            width: 48,
            borderRadius: 24,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: open ? p.soft : p.canvas,
          }}
        >
          <SymbolView
            name={{
              ios: open ? 'bell.fill' : 'bell',
              android: 'notifications',
              web: 'notifications',
            }}
            size={24}
            tintColor={open ? p.accent : p.title}
          />
        </Pressable>
      </View>
      {open && <Updates close={() => setOpen(false)} />}
    </>
  );
}
function History() {
  const s = useStyles();
  const { p } = usePrism();
  const { history } = useAuth();
  const [request, setRequest] = useState({ page: 1 });
  const [data, setData] = useState<Awaited<ReturnType<typeof history>>>();
  const [error, setError] = useState('');
  function load(page: number) {
    setError('');
    setData(undefined);
    setRequest({ page });
  }
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setError('');
      setData(undefined);
      history(request.page)
        .then((value) => {
          if (active) setData(value);
        })
        .catch((reason: unknown) => {
          if (active) setError(historyError(reason));
        });
      return () => {
        active = false;
      };
    }, [history, request])
  );
  if (error)
    return (
      <View style={s.card}>
        <Text style={s.body} accessibilityRole="alert">
          {error}
        </Text>
        <Action label="Retry" onPress={() => load(request.page)} />
      </View>
    );
  if (!data)
    return (
      <ActivityIndicator
        accessibilityLabel="Loading history"
        color={p.accent}
      />
    );
  return (
    <>
      <View style={s.row}>
        <Text style={s.heading}>{'Assessments (' + data.total + ')'}</Text>
        <Action label="Refresh" onPress={() => load(1)} />
      </View>
      {!data.items.length && (
        <View style={s.card}>
          <Text style={s.heading}>No assessments here yet</Text>
          <Text style={s.body}>Start a test from Home.</Text>
        </View>
      )}
      {data.items.map((item) => (
        <Entry key={item.id} item={item} />
      ))}
      {(data.pages > 1 || request.page > 1) && (
        <View style={s.row}>
          <Action
            label="Previous"
            disabled={request.page === 1}
            onPress={() => load(request.page - 1)}
          />
          <Text style={s.body}>Page {request.page}</Text>
          <Action
            label="Next"
            disabled={request.page >= data.pages}
            onPress={() => load(request.page + 1)}
          />
        </View>
      )}
    </>
  );
}
export function Profile({ user }: { user: User }) {
  const s = useStyles();
  const { updateName } = useAuth();
  const [name, setName] = useState(user.name ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save() {
    setBusy(true);
    setMessage('');
    try {
      await updateName(name);
      setName(name.trim());
      setMessage('Name saved.');
    } catch (e) {
      setMessage(
        e instanceof Failure ? e.message : 'Unable to save your name.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <View style={s.card}>
        <Text style={s.caption}>PERSONAL DETAILS</Text>
        <Text style={s.body}>{user.email}</Text>
        <Text style={s.heading}>Full name</Text>
        <TextInput
          style={s.input}
          editable={!busy}
          accessibilityLabel="Full name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={80}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setMessage('');
          }}
        />
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={s.body}>
            {message}
          </Text>
        )}
        <Action
          primary
          label={busy ? 'Saving...' : 'Save name'}
          disabled={busy || name.trim() === user.name}
          onPress={save}
        />
      </View>
    </>
  );
}
export function ConsumerDashboard({
  page,
}: {
  page: 'home' | 'history' | 'profile' | 'rankings';
}) {
  const s = useStyles();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { view } = useLocalSearchParams<{ view?: string }>();
  if (!user || user.role !== 'CONSUMER') return null;
  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        key={user.id}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[s.wrap, { paddingBottom: 110 + insets.bottom }]}
      >
        {page !== 'profile' && <ConsumerHeader user={user} page={page} />}
        {page === 'home' ? (
          <Scores />
        ) : page === 'profile' ? (
          <AccountSettings user={user}>
            <Profile user={user} />
          </AccountSettings>
        ) : page === 'rankings' ? (
          <>
            <Text style={s.title}>Rankings</Text>
            <Rankings />
          </>
        ) : (
          <>
            <Text style={s.title}>Insights</Text>
            <View style={s.row}>
              <Action
                label="Score trend"
                primary={view === 'scores'}
                onPress={() => router.setParams({ view: 'scores' })}
              />
              <Action
                label="Test history"
                primary={view !== 'scores'}
                onPress={() => router.setParams({ view: 'list' })}
              />
            </View>
            {view !== 'scores' ? <History /> : <Scores full />}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const useStyles = themed((p) =>
  StyleSheet.create({
    muted: { color: p.muted, fontSize: 14, lineHeight: 20 },
    safe: { flex: 1, backgroundColor: p.canvas },
    wrap: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 48,
      gap: 16,
      width: '100%',
      maxWidth: 600,
      alignSelf: 'center',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
    },
    brand: { color: p.accent, fontSize: 20, fontWeight: '900' },
    title: {
      fontSize: 34,
      fontWeight: '900',
      letterSpacing: -1,
      color: p.title,
    },
    heading: { fontSize: 19, color: p.title, fontWeight: '800' },
    body: { color: p.body, fontSize: 16, lineHeight: 23 },
    card: card(p),
    caption: {
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 1,
      color: p.accent,
    },
    link: { fontWeight: '800', color: p.accent, fontSize: 15 },
    detail: {
      gap: 14,
      backgroundColor: p.canvas,
      borderRadius: 14,
      padding: 14,
    },
    value: { color: p.title, fontSize: 16, fontWeight: '800' },
    input: {
      color: p.title,
      fontSize: 16,
      minHeight: 52,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: p.canvas,
      borderWidth: 1,
      borderColor: p.outline,
    },
  })
);
