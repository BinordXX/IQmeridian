import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useAuth } from '@/auth/session';
import { card, Action, usePrism } from './prism';
import { publicDetails } from '@/auth/account';
type Stats = Awaited<ReturnType<ReturnType<typeof useAuth>['dashboard']>>;
type Point = { score: number; date: string };
export function useStats(enabled = true) {
  const { dashboard } = useAuth();
  const [stats, set] = useState<Stats>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      let live = true;
      if (attempt) fail(false);
      dashboard()
        .then((value) => {
          if (live) {
            set(value);
            fail(false);
          }
        })
        .catch(() => {
          if (live) {
            set(undefined);
            fail(true);
          }
        });
      return () => {
        live = false;
      };
    }, [dashboard, attempt, enabled])
  );
  return { stats, failed, retry: () => retry((n) => n + 1) };
}
function Chart({ points, full }: { points: Point[]; full: boolean }) {
  const { p } = usePrism();
  const [width, setWidth] = useState(0);
  const values = points.map((item) => item.score);
  const min = Math.floor(Math.min(...values) / 5) * 5 - 5;
  const max = Math.ceil(Math.max(...values) / 5) * 5 + 5;
  const step = (width - 36) / (points.length - 1);
  const y = (score: number) => (108 * (max - score)) / (max - min);
  return (
    <View style={card(p)}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ color: p.title, fontSize: 19, fontWeight: '800' }}>
          Score trend
        </Text>
        {!full && (
          <Pressable
            hitSlop={10}
            accessibilityRole="link"
            onPress={() =>
              router.navigate({
                pathname: '/history',
                params: { view: 'scores' },
              })
            }
          >
            <Text style={{ color: p.accent, fontWeight: '700' }}>
              View all {'\u203a'}
            </Text>
          </Pressable>
        )}
      </View>
      <Text style={{ color: p.muted }}>
        Last {points.length} comparable attempts
      </Text>
      <View
        style={{ flexDirection: 'row', gap: 6, paddingVertical: 8 }}
        accessible
        accessibilityLabel={points
          .map(
            (a) => new Date(a.date).toLocaleDateString() + ' score ' + a.score
          )
          .join(', ')}
      >
        <View style={{ width: 36 }}>
          {[0, 1, 2].map((i) => (
            <Text
              key={i}
              style={{
                position: 'absolute',
                top: i * 54 - 8,
                color: p.muted,
                fontSize: 12,
              }}
            >
              {(max - (i * (max - min)) / 2).toFixed(1).replace(/\.0$/, '')}
            </Text>
          ))}
        </View>
        <View
          style={{ flex: 1, height: 142 }}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                top: i * 54,
                height: 1,
                width: '100%',
                backgroundColor: p.border,
              }}
            />
          ))}
          {width > 36 &&
            points.map((point, i) => {
              const x = 18 + i * step,
                top = y(point.score);
              const dy = i ? top - y(values[i - 1]) : 0;
              const length = Math.hypot(step, dy);
              return (
                <View key={i} style={{ position: 'absolute', left: x, top: 0 }}>
                  {i > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        left: -(step + length) / 2,
                        top: top - dy / 2 - 1.5,
                        height: 3,
                        width: length,
                        backgroundColor: p.accent,
                        transform: [{ rotate: Math.atan2(dy, step) + 'rad' }],
                      }}
                    />
                  )}
                  <View
                    style={{
                      position: 'absolute',
                      top: top - 5,
                      left: -5,
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor:
                        i === points.length - 1 ? p.surface : p.accent,
                      borderWidth: 3,
                      borderColor: p.accent,
                    }}
                  />
                  <Text
                    style={{
                      position: 'absolute',
                      top: 120,
                      left: -18,
                      width: 36,
                      textAlign: 'center',
                      fontSize: 12,
                      color: p.muted,
                    }}
                  >
                    #{i + 1}
                  </Text>
                </View>
              );
            })}
        </View>
      </View>
      {full &&
        points.map((pt, i) => (
          <Text key={i} style={{ color: p.body }}>
            #{i + 1} {new Date(pt.date).toLocaleDateString()} {pt.score}
          </Text>
        ))}
    </View>
  );
}
const links = [
  ['History', 'clock', 'history', '/history'],
  ['Practice', 'scope', 'my_location', '/test'],
  ['Insights', 'chart.bar.fill', 'bar_chart', '/history'],
  ['Rankings', 'trophy', 'emoji_events', '/rankings'],
] as const;
export function Scores({ full = false }: { full?: boolean }) {
  const { p } = usePrism();
  const { stats, failed, retry } = useStats();
  const [hidden, hide] = useState(false);
  const result = stats?.result;
  const points = result?.trend ?? [];
  const diff =
    points.length > 1 && result
      ? Number((result.score - points[points.length - 2].score).toFixed(1))
      : null;
  const ink = '#061326';
  const label = { color: ink, fontSize: 15, fontWeight: '700' } as const;
  const number = {
    color: ink,
    fontSize: 50,
    fontWeight: '900',
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  } as const;
  const date = result ? new Date(result.date).toLocaleDateString() : null;
  const mask = (v?: number) => (hidden ? '•••' : (v ?? '—'));
  return (
    <>
      {failed ? (
        <Action label="Retry loading scores" onPress={retry} />
      ) : !stats ? (
        <ActivityIndicator color={p.accent} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {[true, false].map((latest) => (
              <View
                key={String(latest)}
                style={{
                  flexGrow: latest ? 1.3 : 1,
                  flexBasis: 126,
                  backgroundColor: latest ? '#2DE9F4' : '#98DCFF',
                  borderRadius: 20,
                  padding: 15,
                  gap: 6,
                  overflow: 'hidden',
                  justifyContent: 'space-between',
                }}
              >
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    right: -25,
                    bottom: -30,
                    width: 90,
                    height: 100,
                    backgroundColor: '#006BBF19',
                    transform: [{ rotate: '35deg' }],
                  }}
                />
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[label, { flex: 1 }]}>
                    {latest
                      ? result?.practice
                        ? 'Latest IQ estimate'
                        : 'Latest IQ score'
                      : result?.practice
                        ? 'Practice average'
                        : 'Average IQ'}
                  </Text>
                  {latest && (
                    <Pressable
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={
                        hidden ? 'Show scores' : 'Hide scores'
                      }
                      onPress={() => hide(!hidden)}
                    >
                      <SymbolView
                        name={{
                          ios: hidden ? 'eye.slash' : 'eye',
                          android: hidden ? 'visibility_off' : 'visibility',
                          web: hidden ? 'visibility_off' : 'visibility',
                        }}
                        size={21}
                        tintColor={ink}
                      />
                    </Pressable>
                  )}
                </View>
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={{ ...number, fontVariant: ['tabular-nums'] }}
                >
                  {mask(
                    latest
                      ? result?.score
                      : result
                        ? Number(result.average.toFixed(1))
                        : undefined
                  )}
                </Text>
                <Text style={label}>
                  {latest
                    ? hidden
                      ? 'Score hidden'
                      : diff === null
                        ? (date ?? 'Awaiting result')
                        : (diff > 0 ? '↑ ' : diff < 0 ? '↓ ' : '') +
                          Math.abs(diff) +
                          ' points'
                    : result?.best !== undefined
                      ? 'Best  ' + mask(result.best)
                      : stats.total + ' completed'}
                </Text>
              </View>
            ))}
          </View>
          <Text style={{ color: p.muted, fontSize: 14 }}>
            {result
              ? (result.practice
                  ? 'Practice scores • Uncalibrated'
                  : 'Personal scores') +
                ' · ' +
                result.count +
                ' comparable ' +
                (result.count === 1 ? 'attempt' : 'attempts')
              : stats.total
                ? 'No IQ score available yet'
                : 'Complete a test to see your score.'}
          </Text>
        </>
      )}
      {!full && (
        <>
          <Action
            primary
            label={
              stats?.resume
                ? 'Resume test'
                : stats?.total
                  ? 'Take another test'
                  : 'Take a test'
            }
            onPress={() => router.navigate('/test')}
          />
          <View
            style={[
              card(p),
              { flexDirection: 'row', paddingHorizontal: 4, gap: 0 },
            ]}
          >
            {links.map(([text, ios, android, route]) => (
              <Pressable
                key={text}
                accessibilityRole="link"
                onPress={() =>
                  router.navigate(
                    text === 'History'
                      ? { pathname: '/history', params: { view: 'list' } }
                      : text === 'Insights'
                        ? { pathname: '/history', params: { view: 'scores' } }
                        : route
                  )
                }
                style={{ flex: 1, alignItems: 'center', gap: 8 }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: p.canvas,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SymbolView
                    name={{ ios, android, web: android }}
                    tintColor={p.accent}
                    size={25}
                  />
                </View>
                <Text
                  style={{ color: p.title, fontSize: 13, textAlign: 'center' }}
                >
                  {text}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {!hidden && points.length >= 2 && <Chart points={points} full={full} />}
      {!hidden && result && points.length < 2 && (
        <Text style={{ color: p.muted }}>
          Your trend appears after two comparable results.
        </Text>
      )}
      {!full && result && (
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            router.navigate({ pathname: '/history', params: { view: 'list' } })
          }
          style={[card(p), { flexDirection: 'row', alignItems: 'center' }]}
        >
          <SymbolView
            name={{ ios: 'scope', android: 'my_location', web: 'my_location' }}
            size={24}
            tintColor={p.accent}
          />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: p.title }}>
              Latest {result.practice ? 'practice ' : ''}result
            </Text>
            <Text style={{ color: p.muted }}>{date}</Text>
          </View>
          <Text style={{ fontWeight: '800', color: p.title, fontSize: 18 }}>
            {mask(result.score)} ›
          </Text>
        </Pressable>
      )}
    </>
  );
}
export function Rankings() {
  const { account } = useAuth();
  const { p } = usePrism();
  const [rows, setRows] =
    useState<
      { entryId: string; rank: number; displayName: string; iqScore: number }[]
    >();
  const [me, setMe] = useState<ReturnType<typeof publicDetails>>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (attempt) fail(false);
      Promise.all([
        account('/leaderboard?limit=50'),
        account('/leaderboard/me/profile'),
      ])
        .then(([data, info]) => {
          const entries = (data as { entries: unknown }).entries;
          if (
            !Array.isArray(entries) ||
            entries.some(
              (x) =>
                typeof x?.entryId !== 'string' ||
                typeof x.displayName !== 'string' ||
                !Number.isFinite(x.rank) ||
                !Number.isFinite(x.iqScore)
            )
          )
            throw Error();
          if (live) {
            setMe(publicDetails(info));
            setRows(entries);
            fail(false);
          }
        })
        .catch(() => {
          if (live) fail(true);
        });
      return () => {
        live = false;
      };
    }, [account, attempt])
  );
  if (error)
    return (
      <Action
        label="Retry loading rankings"
        onPress={() => retry((n) => n + 1)}
      />
    );
  if (!me || !rows) return <ActivityIndicator color={p.accent} />;
  return (
    <>
      <View style={card(p)}>
        <Text style={{ color: p.accent, fontWeight: '800', fontSize: 21 }}>
          {me.rank
            ? 'Your rank  #' + me.rank
            : !me.joined
              ? 'Participation off'
              : 'Unranked'}
        </Text>
        <Text style={{ color: p.body }}>
          Rankings use eligible scores only. Practice scores are excluded.
        </Text>
        <Action
          label="Manage participation"
          onPress={() => router.navigate('/profile')}
        />
      </View>
      <View style={card(p)}>
        <Text style={{ color: p.title, fontSize: 18, fontWeight: '800' }}>
          Global leaderboard
        </Text>
        {!rows.length && (
          <Text style={{ color: p.body }}>No public rankings yet.</Text>
        )}
        {rows.map((r) => (
          <View
            key={r.entryId}
            style={{ flexDirection: 'row', gap: 12, paddingVertical: 10 }}
          >
            <Text style={{ color: p.accent }}>#{r.rank}</Text>
            <Text style={{ flex: 1, color: p.title }}>{r.displayName}</Text>
            <Text style={{ color: p.title, fontWeight: '800' }}>
              {r.iqScore}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}
