import { ActivityChart, CompletionMix, type Day } from './admin-charts';
import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { useAuth } from '@/auth/session';

import { Brand } from './brand';
import { Action, card, usePrism } from './prism';

type Platform = {
  activity: Day[];
  accounts: number;
  active: number;
  joined: number;
  companies: number;
  completed: number;
  personal: number;
  companyTests: number;
  recent: number;
  requests: number;
  roles: { role: string; count: number }[];
  candidates: number;
  employees: number;
  campaigns: number;
};
type Named = { id: string; name: string };
type Company = Pick<Platform, 'candidates' | 'employees' | 'campaigns'> & {
  companies: Named[];
  current: Named;
  latest: (Named & { status: string })[];
};
type Directory = {
  data: (Named & {
    email: string;
    role: string;
    status: string;
    createdAt: string;
    organisation?: Named | null;
  })[];
  meta: { total: number; pageCount: number };
};
type Page = 'index' | 'analytics' | 'users' | 'company';
function human(value: string) {
  return value[0] + value.slice(1).replaceAll('_', ' ').toLowerCase();
}
function useRead<T>(path: string) {
  const { assessmentRequest } = useAuth();
  const [revision, set] = useState(0);
  const [result, save] = useState<{ key: string; data?: T }>();
  const key = path + ':' + revision;
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void assessmentRequest(path)
        .then((response) => {
          if (live) save({ key, data: response as unknown as T });
        })
        .catch(() => {
          if (live) save({ key });
        });
      return () => {
        live = false;
      };
    }, [assessmentRequest, path, key])
  );
  return {
    data: result?.key === key ? result.data : undefined,
    failed: result?.key === key && !result.data,
    reload: () => set((n) => n + 1),
  };
}
export function StaffPage({ page }: { page: Page }) {
  const { user } = useAuth();
  return <Workspace key={user?.id} page={page} />;
}
function Workspace({ page }: { page: Page }) {
  const { user, logout } = useAuth();
  const { p } = usePrism();
  const [company, setCompany] = useState('');
  const [input, write] = useState('');
  const [search, submit] = useState('');
  const [number, go] = useState(1);
  const [expanded, open] = useState('');
  const employer = page === 'company';
  const path = employer
    ? '/workspaces/company' +
      (company ? '?organisationId=' + encodeURIComponent(company) : '')
    : page === 'users'
      ? '/users?limit=12&page=' +
        number +
        '&search=' +
        encodeURIComponent(search)
      : '/workspaces/platform';
  const { data, failed, reload } = useRead<unknown>(path);
  const heading = { color: p.title, fontWeight: '800' as const, fontSize: 19 };
  const body = { color: p.body, fontSize: 15, lineHeight: 22 };
  function row(label: string, value: string | number) {
    return (
      <View
        key={label}
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 10,
          alignItems: 'center',
        }}
      >
        <Text style={{ ...body, flex: 1 }}>{label}</Text>
        <Text style={{ ...heading, fontSize: 16 }}>{value}</Text>
      </View>
    );
  }
  function tiles(a: string, x: number, b: string, y: number) {
    return (
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[a, b].map((label, i) => (
          <View
            key={label}
            style={{
              ...card(p),
              flex: 1,
              backgroundColor: i ? p.soft : p.action,
              borderWidth: 0,
            }}
          >
            <Text
              style={{ fontWeight: '700', color: i ? p.title : p.onAction }}
            >
              {label}
            </Text>
            <Text
              style={{
                ...heading,
                fontSize: 32,
                color: i ? p.title : p.onAction,
              }}
            >
              {(i ? y : x).toLocaleString()}
            </Text>
          </View>
        ))}
      </View>
    );
  }
  function signOut() {
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', onPress: logout },
    ]);
  }
  function content() {
    if (failed)
      return (
        <Text accessibilityRole="alert" style={{ color: p.danger }}>
          Unable to load this view. Check your connection and access, then
          refresh.
        </Text>
      );
    if (!data) return <ActivityIndicator color={p.accent} />;
    if (employer) {
      const d = data as Company;
      return (
        <>
          <Text style={heading}>{d.current.name}</Text>
          {d.companies
            .filter((c) => c.id !== d.current.id)
            .map((c) => (
              <Action
                key={c.id}
                label={'Switch to ' + c.name}
                onPress={() => setCompany(c.id)}
              />
            ))}
          {tiles(
            'Active candidates',
            d.candidates,
            'Active employees',
            d.employees
          )}
          <View style={card(p)}>
            {row('Active campaigns', d.campaigns)}
            <Text style={heading}>Recent campaigns</Text>
            {!d.latest.length && <Text style={body}>No campaigns yet.</Text>}
            {d.latest.map((c) => (
              <View key={c.id}>{row(c.name, human(c.status))}</View>
            ))}
          </View>
        </>
      );
    }
    if (page === 'users') {
      const d = data as Directory;
      return (
        <>
          <Text style={body}>{d.meta.total} accounts</Text>
          {d.data.map((u) => (
            <Pressable
              key={u.id}
              accessibilityRole="button"
              accessibilityState={{ expanded: expanded === u.id }}
              onPress={() => open(expanded === u.id ? '' : u.id)}
              style={card(p)}
            >
              <Text style={heading}>{u.name || u.email}</Text>
              <Text style={body}>
                {human(u.role)} / {human(u.status)}
              </Text>
              {expanded === u.id && (
                <>
                  <Text selectable style={body}>
                    {u.email}
                  </Text>
                  {u.organisation && (
                    <Text style={body}>{u.organisation.name}</Text>
                  )}
                  <Text style={body}>
                    Joined {new Date(u.createdAt).toLocaleDateString()}
                  </Text>
                </>
              )}
            </Pressable>
          ))}
          {number > 1 && (
            <Action label="Previous" onPress={() => go(number - 1)} />
          )}
          {number < d.meta.pageCount && (
            <Action label="Next" onPress={() => go(number + 1)} />
          )}
        </>
      );
    }
    const d = data as Platform;
    if (!Array.isArray(d.activity))
      return (
        <Text style={body}>
          Activity data is unavailable. Refresh to try again.
        </Text>
      );
    if (page === 'analytics')
      return (
        <>
          <ActivityChart days={d.activity} full />
          <View style={card(p)}>
            <Text style={heading}>All-time completions</Text>
            {row('Total', d.completed)}
            <CompletionMix
              values={[
                d.personal,
                d.companyTests,
                d.completed - d.personal - d.companyTests,
              ]}
            />
          </View>
          <View style={card(p)}>
            <Text style={heading}>Company activity</Text>
            {row('Organisations', d.companies)}
            {row('Active campaigns', d.campaigns)}
            {row('Active candidates', d.candidates)}
            {row('Active employees', d.employees)}
          </View>
          <View style={card(p)}>
            <Text style={heading}>Accounts by role</Text>
            {d.roles.map((r) => (
              <View key={r.role} style={{ gap: 5 }}>
                {row(human(r.role), r.count)}
                <View style={{ backgroundColor: p.soft, borderRadius: 6 }}>
                  <View
                    style={{
                      height: 6,
                      backgroundColor: p.accent,
                      borderRadius: 6,
                      width: ((100 * r.count) / Math.max(1, d.accounts) +
                        '%') as `${number}%`,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        </>
      );
    return (
      <>
        {tiles('Accounts', d.accounts, 'Companies', d.companies)}

        <View style={{ ...card(p), flexDirection: 'row', padding: 12, gap: 4 }}>
          {(
            [
              ['Tests', '/admin/assessments', 'doc.text', 'description'],
              ['Users', '/admin/users', 'person.2', 'group'],
              ['Analytics', '/admin/analytics', 'chart.bar.fill', 'bar_chart'],
              ['Profile', '/admin/me', 'person', 'person'],
            ] as const
          ).map(([label, path, ios, android]) => (
            <Pressable
              key={path}
              accessibilityRole="button"
              onPress={() => router.navigate(path)}
              style={({ pressed }) => ({
                alignItems: 'center',
                flex: 1,
                gap: 7,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <View
                style={{
                  backgroundColor: p.soft,
                  borderRadius: 23,
                  width: 46,
                  height: 46,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <SymbolView
                  name={{ ios, android, web: android }}
                  tintColor={p.accent}
                  size={22}
                />
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ color: p.body, fontSize: 13, fontWeight: '600' }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <ActivityChart days={d.activity} />
        <View style={card(p)}>
          {row('Active accounts', d.active)}
          {row('Completed tests', d.completed)}
          {row('Active campaigns', d.campaigns)}
        </View>
        <View style={card(p)}>
          <Text style={heading}>Company access</Text>
          {row('Pending requests', d.requests)}
        </View>
      </>
    );
  }

  function find() {
    go(1);
    open('');
    submit(input.trim());
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 18,
          gap: 16,
          paddingBottom: employer ? 30 : 115,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Brand compact />
          {!employer && (
            <Pressable
              accessibilityLabel="Notification preferences"
              accessibilityRole="button"
              style={{ padding: 12 }}
              onPress={() => router.navigate('/admin/me?panel=notifications')}
            >
              <SymbolView
                name={{ ios: 'bell', android: 'notifications' }}
                tintColor={p.title}
                size={23}
              />
            </Pressable>
          )}
        </View>
        <Text accessibilityRole="header" style={{ ...heading, fontSize: 29 }}>
          {
            {
              index: 'Hello, ' + (user?.name?.split(' ')[0] || 'Admin'),
              company: 'Company overview',
              users: 'Users',
              analytics: 'Analytics',
            }[page]
          }
        </Text>
        <Text style={{ ...body, color: p.accent }}>
          {human(user?.role || 'Staff')}
        </Text>
        {page === 'users' && (
          <View style={card(p)}>
            <TextInput
              style={{
                ...body,
                padding: 10,
                backgroundColor: p.canvas,
                borderRadius: 10,
              }}
              placeholderTextColor={p.muted}
              placeholder="Name or email"
              accessibilityLabel="Search users"
              autoCapitalize="none"
              returnKeyType="search"
              value={input}
              onChangeText={write}
              onSubmitEditing={find}
            />
            <Action label="Search" primary onPress={find} />
          </View>
        )}
        {content()}
        <Action label="Refresh" onPress={reload} />
        {employer && <Action label="Sign out" onPress={signOut} />}
      </ScrollView>
    </SafeAreaView>
  );
}
