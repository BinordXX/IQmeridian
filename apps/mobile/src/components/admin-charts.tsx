import { useState } from 'react';
import { Text, View, Pressable } from 'react-native';
import { card, usePrism } from './prism';
export type Day = { day: string; joined: number; completed: number };
function date(day: string) {
  return new Date(day + 'T00:00:00Z').toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
export function ActivityChart({
  days,
  full = false,
}: {
  days: Day[];
  full?: boolean;
}) {
  const { p, dark } = usePrism();
  const [range, change] = useState(7);
  const [selected, select] = useState<number>();
  const recent = days.slice(-range);
  const size = range === 30 ? 5 : 1;
  const groups = Array.from(
    { length: Math.ceil(recent.length / size) },
    (_, i) => {
      const block = recent.slice(i * size, i * size + size);
      const first = date(block[0].day);
      return {
        label: first,
        period:
          size === 1
            ? first
            : first + ' to ' + date(block[block.length - 1].day),
        joined: block.reduce((n, d) => n + d.joined, 0),
        completed: block.reduce((n, d) => n + d.completed, 0),
      };
    }
  );
  const peak = Math.max(1, ...groups.flatMap((g) => [g.joined, g.completed]));
  const colors = [p.accent, dark ? '#B89BFF' : '#6541BF'];
  const focus = selected === undefined ? undefined : groups[selected];
  return (
    <View style={card(p)}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 19, color: p.title, fontWeight: '800' }}>
          Activity
        </Text>
        {full ? (
          <View style={{ flexDirection: 'row' }}>
            {[7, 30].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityState={{ selected: n === range }}
                onPress={() => {
                  change(n);
                  select(undefined);
                }}
                style={{
                  backgroundColor: n === range ? p.soft : 'transparent',
                  padding: 12,
                  borderRadius: 18,
                }}
              >
                <Text
                  style={{
                    color: n === range ? p.accent : p.body,
                    fontWeight: '700',
                  }}
                >
                  {n}D
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={{ color: p.muted }}>Last 7 days</Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['joined', 'completed'] as const).map((k, i) => (
          <View key={k} style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: colors[i], fontWeight: '700' }}>
              {i ? 'Completed tests' : 'Registrations'}
            </Text>
            <Text style={{ fontWeight: '800', fontSize: 24, color: p.title }}>
              {focus ? focus[k] : recent.reduce((n, d) => n + d[k], 0)}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <View style={{ height: 138, justifyContent: 'space-between' }}>
          <Text style={{ color: p.muted, fontSize: 11 }}>{peak}</Text>
          <Text style={{ color: p.muted, fontSize: 11 }}>0</Text>
        </View>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {[0, 0.5, 1].map((y) => (
            <View
              key={y}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: y * 136,
                borderTopColor: p.border,
                borderTopWidth: 1,
              }}
            />
          ))}
          {groups.map((g, i) => (
            <Pressable
              key={g.period}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === i }}
              accessibilityLabel={
                g.period +
                ', ' +
                g.joined +
                ' registrations, ' +
                g.completed +
                ' completions'
              }
              onPress={() => select(selected === i ? undefined : i)}
              style={{
                flex: 1,
                alignItems: 'center',
                gap: 8,
                opacity: focus && selected !== i ? 0.5 : 1,
              }}
            >
              <View
                style={{
                  height: 136,
                  width: '100%',
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                {[g.joined, g.completed].map((v, j) => (
                  <View
                    key={j}
                    style={{
                      width: '30%',
                      maxWidth: 24,
                      height: v ? Math.max(3, (136 * v) / peak) : 0,
                      backgroundColor: colors[j],
                      borderTopLeftRadius: 5,
                      borderTopRightRadius: 5,
                    }}
                  />
                ))}
              </View>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{ color: p.body, fontSize: 11 }}
              >
                {g.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text style={{ color: p.muted, fontSize: 12 }}>
        {focus
          ? focus.period + ' UTC  /  Tap again for totals'
          : (size === 1 ? 'Daily' : 'Five-day totals') +
            ' in UTC  /  Tap a group for details'}
      </Text>
    </View>
  );
}
export function CompletionMix({ values }: { values: number[] }) {
  const { p, dark } = usePrism();
  const total = values.reduce((a, b) => a + b, 0);
  const colors = [p.accent, dark ? '#B89BFF' : '#6541BF', p.muted];
  return (
    <View style={{ gap: 12 }}>
      {total > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            height: 18,
            borderRadius: 10,
            overflow: 'hidden',
          }}
        >
          {values.map((v, i) =>
            v > 0 ? (
              <View key={i} style={{ flex: v, backgroundColor: colors[i] }} />
            ) : null
          )}
        </View>
      ) : (
        <Text style={{ color: p.body }}>No completed tests yet.</Text>
      )}
      {['Personal', 'Company campaigns', 'Other'].map((label, i) => (
        <View
          key={label}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
        >
          <View
            style={{
              width: 9,
              height: 9,
              borderRadius: 5,
              backgroundColor: colors[i],
            }}
          />
          <Text style={{ color: p.body, flex: 1 }}>{label}</Text>
          <Text style={{ color: p.title, fontWeight: '700' }}>
            {values[i]}{' '}
            {total ? '  (' + Math.round((values[i] * 100) / total) + '%)' : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}
