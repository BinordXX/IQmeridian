import { resolveSelection, sourceKeys } from './form-selection';
import { SymbolView } from 'expo-symbols';
import { useAuth } from '@/auth/session';
import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  Alert,
  ScrollView,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, card, usePrism } from './prism';

type Form = {
  id: string;
  name: string;
  version: number;
  sourceIds: string[];
  questionCount: number;
  durationSeconds: number | null;
  issues: string[];
  sections: { title: string; available: number; requested: number | null }[];
};
type Settings = {
  assessmentFormId: string | null;
  isEnabled: boolean;
  review: { forms: Form[] };
};

export default function AdminDashboard() {
  const { adminDefault } = useAuth();
  const { p } = usePrism();
  const [data, setData] = useState<Settings>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [detail, setDetail] = useState<string>();
  const read = useCallback(
    async (id?: string) => {
      if (id) await adminDefault(id);
      const next = (await adminDefault()) as unknown as Settings;
      if (
        !Array.isArray(next.review?.forms) ||
        (id && next.assessmentFormId !== id)
      )
        throw Error();
      return next;
    },
    [adminDefault]
  );
  useEffect(() => {
    let live = true;
    void read()
      .then((result) => {
        if (live) setData(result);
      })
      .catch(() => {
        if (live) setError(true);
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [read]);
  function refresh(id?: string) {
    change(undefined);
    setBusy(true);
    setError(false);
    void read(id)
      .then(setData)
      .catch(() => {
        setData(undefined);
        setError(true);
      })
      .finally(() => setBusy(false));
  }
  const [draft, change] = useState<string[]>();
  const forms = data?.review.forms ?? [];
  const current = data?.isEnabled
    ? forms.find((f) => f.id === data.assessmentFormId)
    : undefined;
  const selected = draft ?? sourceKeys(current);
  const target = resolveSelection(forms, selected);
  const ready = target && !target.issues.length && target.id !== current?.id;
  const sources = forms.filter((f) => !f.sourceIds?.length);
  const title = { color: p.title, fontWeight: '700' as const, fontSize: 19 };
  const body = { color: p.body, lineHeight: 22, fontSize: 16 };
  function choose(form: Form) {
    Alert.alert(
      'Change public test?',
      'New attempts will use ' +
        form.name +
        '. Tests already started keep their questions.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => refresh(form.id) },
      ]
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 118 }}
      >
        <Text style={{ color: p.accent, fontWeight: '800' }}>IQMeridian</Text>
        <Text accessibilityRole="header" style={{ ...title, fontSize: 30 }}>
          Assessments
        </Text>

        {busy && <ActivityIndicator color={p.accent} />}
        {error && (
          <Text accessibilityRole="alert" style={{ color: p.danger }}>
            Could not confirm the public test. Refresh to check the current
            setting.
          </Text>
        )}
        {data && (
          <>
            <View style={{ ...card(p), backgroundColor: p.soft }}>
              <Text style={{ color: p.accent, fontWeight: '700' }}>
                PUBLIC TEST
              </Text>
              <Text style={title}>{current?.name ?? 'No active test'}</Text>
              {current && (
                <Text style={body}>
                  {current.questionCount} questions across{' '}
                  {current.sections.length} sections
                  {current.durationSeconds != null
                    ? ' in ' + current.durationSeconds / 60 + ' min'
                    : ''}
                </Text>
              )}
            </View>
            <Text style={title}>Contributing forms</Text>
            <Text style={body}>
              Select the forms that supply questions for new public tests.
            </Text>
            {sources.map((f) => {
              const checked = selected.includes(f.id);
              const locked =
                busy ||
                (!checked &&
                  !!f.issues.length &&
                  !forms.some(
                    (pool) =>
                      pool.sourceIds?.includes(f.id) && !pool.issues.length
                  ));
              const available = f.sections.reduce((n, s) => n + s.available, 0);
              return (
                <View
                  key={f.id}
                  style={{
                    ...card(p),
                    borderColor: checked ? p.accent : p.border,
                  }}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked, disabled: locked }}
                    disabled={locked}
                    accessibilityLabel={f.name}
                    onPress={() =>
                      change(
                        checked
                          ? selected.filter((id) => id !== f.id)
                          : [...selected, f.id]
                      )
                    }
                    style={{
                      flexDirection: 'row',
                      gap: 12,
                      alignItems: 'center',
                      minHeight: 54,
                    }}
                  >
                    <View
                      style={{
                        borderRadius: 7,
                        borderWidth: 2,
                        borderColor: checked ? p.accent : p.outline,
                        width: 26,
                        height: 26,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: checked ? p.action : 'transparent',
                      }}
                    >
                      {checked && (
                        <SymbolView
                          name={{
                            ios: 'checkmark',
                            android: 'check',
                            web: 'check',
                          }}
                          size={19}
                          tintColor={p.onAction}
                        />
                      )}
                    </View>
                    <View style={{ flex: 1, gap: 5 }}>
                      <Text style={title}>{f.name}</Text>
                      <Text style={{ color: p.muted }}>
                        {available} questions / {f.sections.length} sections
                      </Text>
                      {checked && target && !target.issues.length && (
                        <Text style={{ color: p.accent, fontWeight: '700' }}>
                          {target.questionCount / selected.length} per test
                        </Text>
                      )}
                    </View>
                  </Pressable>
                  {f.issues.map((issue, i) => (
                    <Text key={i} style={{ color: p.danger }}>
                      {issue}
                    </Text>
                  ))}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: detail === f.id }}
                    style={{
                      minHeight: 44,
                      justifyContent: 'center',
                      borderTopWidth: 1,
                      borderColor: p.border,
                    }}
                    onPress={() =>
                      setDetail(detail === f.id ? undefined : f.id)
                    }
                  >
                    <Text style={{ color: p.accent, fontWeight: '600' }}>
                      {detail === f.id ? 'Hide sections' : 'Review sections'}
                    </Text>
                  </Pressable>
                  {detail === f.id &&
                    f.sections.map((section, i) => (
                      <Text key={i} style={body}>
                        {section.title} / {section.available} available
                      </Text>
                    ))}
                </View>
              );
            })}
            <View style={card(p)}>
              <Text style={title}>Public test selection</Text>
              <Text
                accessibilityLiveRegion="polite"
                style={{
                  ...body,
                  color: target && !target.issues.length ? p.body : p.danger,
                }}
              >
                {!selected.length
                  ? 'Choose at least one form.'
                  : !target
                    ? 'These forms cannot be combined. Choose a single form or select Reasoning A and B together.'
                    : target.issues.length
                      ? target.issues.join(' ')
                      : target.questionCount +
                        ' questions from ' +
                        selected.length +
                        (selected.length === 1 ? ' form' : ' forms') +
                        (target.durationSeconds
                          ? ' in ' + target.durationSeconds / 60 + ' minutes'
                          : '')}
              </Text>
              <Action
                primary
                label={
                  target && current === target
                    ? 'Current selection'
                    : 'Save selection'
                }
                disabled={busy || !ready}
                onPress={() => {
                  if (ready && target) choose(target);
                }}
              />
              {draft && (
                <Action
                  label="Discard changes"
                  onPress={() => change(undefined)}
                />
              )}
            </View>
          </>
        )}
        <Action label="Refresh" disabled={busy} onPress={() => refresh()} />
      </ScrollView>
    </SafeAreaView>
  );
}
