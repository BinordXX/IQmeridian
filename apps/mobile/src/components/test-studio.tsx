import { Graphics, LibraryImage } from './graphics';
import { useState, useCallback, useEffect, useRef } from 'react';
import {
  Alert,
  BackHandler,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useAuth } from '@/auth/session';
import { Action, card, usePrism } from './prism';
import { Brand } from './brand';
import PublicTest from './admin-dashboard';
import {
  domains,
  editable,
  label,
  draft,
  payload,
  makeForm,
  ready,
  type Item,
  type Form,
  type Section,
} from '@/assessment/authoring';

const forms = '/assessments/forms',
  bank = '/item-bank';
const routes = {
  home: 'Tests',
  graphics: 'Graphics library',
  patterns: 'Visual question',
  bank: 'Question bank',
  edit: 'Question editor',
  forms: 'Assessment forms',
  newForm: 'New practice form',
  public: 'Public test',
  review: 'Review queue',
  preview: 'Question preview',
  form: 'Manage form',
  pick: 'Choose a question',
};
type Page = keyof typeof routes;
type List = { data: Item[]; meta: { total: number; pageCount: number } };
type Step = {
  slot?: number;
  page: Page;
  item?: Item;
  formId?: string;
  section?: Section;
};
const id = encodeURIComponent;
function Diagram({ uri, alt }: { uri?: string; alt: string }) {
  const { p } = usePrism();
  const [failed, fail] = useState(false);
  if (!uri) return null;
  if (uri.startsWith('graphic:'))
    return <LibraryImage key={uri} uri={uri} alt={alt} />;
  if (failed || !/^https:\/\/|^data:image\/(png|jpeg|webp);base64,/i.test(uri))
    return <Text style={{ color: p.danger }}>Image unavailable. {alt}</Text>;
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={alt}
      contentFit="contain"
      onError={() => fail(true)}
      style={{ width: '100%', height: 150 }}
    />
  );
}
export default function Studio() {
  const { user } = useAuth();
  if (!user || !['SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(user.role))
    return null;
  return <Tests key={user.id} />;
}
function useBusyGuard() {
  const lock = useRef(false);
  return {
    acquire: () => {
      if (lock.current) return false;
      lock.current = true;
      return true;
    },
    release: () => {
      lock.current = false;
    },
  };
}
function Tests() {
  const { p } = usePrism();
  const { author, adminDefault } = useAuth();
  const [stack, setStack] = useState<Step[]>([{ page: 'home' }]);
  const { page, item, formId, section } = stack[stack.length - 1];
  const [search, type] = useState(''),
    [query, filter] = useState(''),
    [status, byStatus] = useState(''),
    [domain, byDomain] = useState('');
  const [number, go] = useState(1);
  const [edit, setEdit] = useState(draft());
  const [name, setName] = useState(''),
    [count, setCount] = useState('2'),
    [minutes, setMinutes] = useState('10');
  const [notes, note] = useState('');
  const [answer, choose] = useState('');
  const [revision, reload] = useState(0);
  const [result, set] = useState<{
    key: string;
    value?: unknown;
    error?: string;
  }>();
  const [busy, working] = useState(false);
  const [message, say] = useState('');
  const { acquire, release } = useBusyGuard();

  const selecting = page === 'pick';
  const path =
    page === 'home'
      ? 'overview'
      : page === 'review'
        ? forms + '/items/review-queue'
        : page === 'forms' || page === 'form'
          ? forms
          : page === 'bank' || selecting
            ? bank +
              '?limit=12&page=' +
              number +
              (query ? '&search=' + id(query) : '') +
              (selecting
                ? '&domain=' + section?.domain + '&status=ACTIVE'
                : (domain ? '&domain=' + domain : '') +
                  (status ? '&status=' + status : ''))
            : '';
  const key = path + '#' + revision;
  useEffect(() => {
    if (!path) return;
    let live = true;
    const read = path === 'overview' ? adminDefault() : author(path);
    void read
      .then((value) => {
        if (live) set({ key, value });
      })
      .catch(() => {
        if (live)
          set({
            key,
            error: 'Could not load this view. Check your connection and retry.',
          });
      });
    return () => {
      live = false;
    };
  }, [path, key, adminDefault, author]);
  const data = result?.key === key ? result.value : undefined;
  const back = useCallback(() => {
    if (busy) return true;
    if (stack.length < 2) return false;
    const close = () => {
      setStack((s) => s.slice(0, -1));
      say('');
    };
    if (page === 'edit' || page === 'newForm')
      Alert.alert('Discard this draft?', 'Unsaved changes will be lost.', [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', onPress: close },
      ]);
    else close();
    return true;
  }, [stack.length, page, busy]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }, [back])
  );
  function push(next: Step) {
    if (next.page === 'edit') setEdit(draft(next.item));
    if (next.page === 'newForm') {
      setName('');
      setCount('2');
      setMinutes('10');
    }
    if (next.page === 'preview') {
      choose('');
      note('');
    }
    if (next.page === 'pick' || next.page === 'bank') {
      go(1);
      filter('');
      type('');
      byStatus('');
      byDomain('');
    }
    say('');
    setStack((s) => [...s, next]);
  }
  async function save(
    url: string,
    body: object,
    success: string,
    levels = 1,
    after?: (value: unknown) => Step
  ) {
    if (!acquire()) return;
    working(true);
    say('');
    try {
      const value = await author(url, body);
      const next = after?.(value);
      setStack((s) => [
        ...s.slice(0, s.length - levels),
        ...(next ? [next] : []),
      ]);
      reload((n) => n + 1);
      say(success);
    } catch (e) {
      Alert.alert(
        'Could not confirm this change',
        e instanceof Error
          ? e.message
          : 'Refresh and check before trying again.'
      );
    } finally {
      working(false);
      release();
    }
  }
  function confirm(title: string, body: string, run: () => void) {
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: run },
    ]);
  }
  const heading = { color: p.title, fontSize: 18, fontWeight: '700' as const };
  const body = { color: p.body, lineHeight: 22, fontSize: 15 };
  const small = { color: p.muted, fontSize: 13, lineHeight: 19 };
  function field(
    title: string,
    value: string,
    onChange: (text: string) => void,
    multi = false
  ) {
    return (
      <View style={{ gap: 6 }}>
        <Text style={body}>{title}</Text>
        <TextInput
          accessibilityLabel={title}
          multiline={multi}
          value={value}
          editable={!busy}
          onChangeText={onChange}
          style={{
            ...body,
            color: p.title,
            borderColor: p.outline,
            borderWidth: 1,
            borderRadius: 13,
            padding: 12,
            minHeight: multi ? 90 : 46,
            textAlignVertical: multi ? 'top' : 'center',
          }}
        />
      </View>
    );
  }
  function chips(values: string[], value: string, change: (v: string) => void) {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {values.map((v) => (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ checked: v === value }}
            disabled={busy}
            onPress={() => change(v)}
            style={{
              backgroundColor: v === value ? p.action : p.soft,
              borderRadius: 18,
              paddingHorizontal: 13,
              paddingVertical: 11,
            }}
          >
            <Text
              style={{
                color: v === value ? p.onAction : p.accent,
                fontWeight: '600',
              }}
            >
              {v ? label(v) : 'All'}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }
  function link(title: string, info: string, press: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={press}
        style={({ pressed }) => ({
          ...card(p),
          opacity: pressed ? 0.7 : 1,
          flexDirection: 'row',
          alignItems: 'center',
        })}
      >
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={heading}>{title}</Text>
          <Text style={small}>{info}</Text>
        </View>
        <SymbolView
          name={{
            ios: 'chevron.right',
            android: 'chevron_right',
            web: 'chevron_right',
          }}
          tintColor={p.accent}
          size={19}
        />
      </Pressable>
    );
  }
  function preview(q: Item) {
    return (
      <View style={card(p)}>
        <Text style={{ color: p.accent, fontWeight: '700' }}>
          {label(q.domain)} / {label(q.difficulty || 'Unrated')}
        </Text>
        <Text style={heading}>{q.prompt}</Text>
        {q.stimulus?.kind === 'image' ? (
          <Diagram
            uri={q.stimulus.content}
            alt={q.stimulus.altText || 'Question diagram'}
          />
        ) : q.stimulus?.content ? (
          <Text style={body}>{q.stimulus.content}</Text>
        ) : null}
        {Array.isArray(q.options) &&
          q.options.map((o, i) =>
            o && typeof o === 'object' && typeof o.text === 'string' ? (
              <Pressable
                key={i}
                accessibilityRole="radio"
                accessibilityState={{ checked: answer === o.optionId }}
                onPress={() => choose(o.optionId)}
                style={{
                  padding: 14,
                  borderWidth: 1,
                  borderRadius: 15,
                  borderColor: answer === o.optionId ? p.accent : p.border,
                  backgroundColor: answer === o.optionId ? p.soft : p.canvas,
                }}
              >
                <Text style={body}>
                  {o.label} {o.text}
                </Text>
                <Diagram uri={o.imageUrl} alt={o.text} />
              </Pressable>
            ) : null
          )}
        {answer !== '' && typeof q.correctAnswer === 'string' && (
          <Text style={body}>
            {answer === q.correctAnswer
              ? 'Correct'
              : 'Correct answer: ' + q.correctAnswer}
          </Text>
        )}
      </View>
    );
  }
  function editor() {
    function build() {
      try {
        return payload(edit, item);
      } catch (e) {
        Alert.alert('Check your draft', String((e as Error).message));
        return null;
      }
    }
    return (
      <>
        <View style={card(p)}>
          <Text style={heading}>Section</Text>
          {item ? (
            <Text style={body}>{label(edit.domain)}</Text>
          ) : (
            chips(domains, edit.domain, (v) => setEdit({ ...edit, domain: v }))
          )}
          <Text style={heading}>Difficulty</Text>
          {chips(['EASY', 'MEDIUM', 'HARD'], edit.difficulty, (v) =>
            setEdit({ ...edit, difficulty: v })
          )}
          {field(
            'Question',
            edit.prompt,
            (v) => setEdit({ ...edit, prompt: v }),
            true
          )}
          <Action
            label="Choose diagram from library"
            onPress={() => push({ page: 'graphics', slot: -1 })}
          />
          {edit.imageUrl.startsWith('data:') ||
          edit.imageUrl.startsWith('graphic:') ? (
            <Diagram uri={edit.imageUrl} alt={edit.imageAlt} />
          ) : (
            field('Diagram URL (optional HTTPS)', edit.imageUrl, (v) =>
              setEdit({ ...edit, imageUrl: v })
            )
          )}
          {!!edit.imageUrl && (
            <>
              {!edit.imageUrl.startsWith('data:') &&
                field('Diagram description', edit.imageAlt, (v) =>
                  setEdit({ ...edit, imageAlt: v })
                )}
              <Action
                label="Remove diagram"
                onPress={() => setEdit({ ...edit, imageUrl: '', imageAlt: '' })}
              />
            </>
          )}
        </View>
        <View style={card(p)}>
          <Text style={heading}>Answer options</Text>
          {edit.options.map((o, i) => {
            function update(patch: Partial<typeof o>) {
              setEdit({
                ...edit,
                options: edit.options.map((a, j) =>
                  i === j ? { ...a, ...patch } : a
                ),
              });
            }
            return (
              <View key={i} style={{ gap: 6 }}>
                {field('Answer ' + o.label, o.text, (v) => update({ text: v }))}
                <Action
                  label={'Choose image for ' + o.label}
                  onPress={() => push({ page: 'graphics', slot: i })}
                />
                {o.imageUrl?.startsWith('graphic:') ? (
                  <>
                    <Diagram uri={o.imageUrl} alt={o.text} />
                    <Action
                      label="Remove image"
                      onPress={() => update({ imageUrl: '' })}
                    />
                  </>
                ) : (
                  field(
                    'Image URL for ' + o.label + ' (optional HTTPS)',
                    o.imageUrl ?? '',
                    (v) => update({ imageUrl: v })
                  )
                )}
              </View>
            );
          })}
          <Text style={heading}>Correct answer</Text>
          {chips(['A', 'B', 'C', 'D'], edit.correctAnswer, (v) =>
            setEdit({ ...edit, correctAnswer: v })
          )}
          {field(
            'Explanation for reviewers',
            edit.itemRationale,
            (v) => setEdit({ ...edit, itemRationale: v }),
            true
          )}
        </View>
        <Action
          label="Preview question"
          onPress={() => {
            const q = build();
            if (q)
              push({
                page: 'preview',
                item: {
                  ...q,
                  id: '',
                  status: 'DRAFT',
                  reviewStatus: 'NOT_REVIEWED',
                  stimulus: edit.imageUrl
                    ? {
                        kind: 'image',
                        content: edit.imageUrl,
                        altText: edit.imageAlt,
                      }
                    : item?.stimulus?.kind === 'image'
                      ? undefined
                      : item?.stimulus,
                },
              });
          }}
        />
        <Action
          label="Save draft"
          busy={busy}
          primary
          onPress={() => {
            const q = build();
            if (q)
              void save(
                item ? bank + '/' + id(item.id) : bank,
                q,
                'Draft saved.',
                item ? 2 : 1,
                (v) => ({ page: 'preview', item: v as Item })
              );
          }}
        />
      </>
    );
  }

  async function attach(q: Item, step: Step) {
    if (!acquire()) return;
    working(true);
    try {
      const all = (await author(forms)) as Form[];
      const form = all.find(
        (f) => f.id === step.formId && f.formStatus === 'DRAFT'
      );
      if (!form || !step.section || step.section.domain !== q.domain)
        throw Error('Reload the form to check the section.');
      const mapping = form.items.find((m) => m.itemId === q.id);
      if (mapping) {
        if (
          mapping.status === 'ACTIVE' ||
          mapping.sectionId !== step.section.id
        )
          throw Error('This question already belongs to the form.');
        await author(forms + '/form-items/' + id(mapping.id) + '/status', {
          status: 'ACTIVE',
        });
      } else
        await author(forms + '/' + id(form.id) + '/items', {
          sectionId: step.section.id,
          itemId: q.id,
          orderIndex: Math.max(0, ...form.items.map((m) => m.orderIndex)) + 1,
        });
      setStack((s) => s.slice(0, -2));
      reload((n) => n + 1);
      say('Question added.');
    } catch (e) {
      Alert.alert('Check form assignment', (e as Error).message);
    } finally {
      release();
      working(false);
    }
  }
  function details(q: Item) {
    const links = q.formMappings?.filter((m) => m.status === 'ACTIVE') ?? [];
    const assigned = !!q.sourceAssignmentId;
    const review = stack[stack.length - 2]?.page === 'review';
    function action(verb: string) {
      if ((verb === 'reject' || verb === 'request-changes') && !notes.trim())
        return Alert.alert('Enter a reason for the author.');
      const title =
        verb === 'approve'
          ? 'Approve and add to the assigned form?'
          : label(verb.replace('-', ' ')) + '?';
      confirm(
        title,
        q.prompt,
        () =>
          void save(
            forms + '/items/' + id(q.id) + '/review/' + verb,
            { reviewNotes: notes, reason: notes, activate: verb === 'approve' },
            'Review updated.'
          )
      );
    }
    return (
      <>
        {preview(q)}
        {stack[stack.length - 2]?.page === 'pick' && (
          <Action
            primary
            label="Add to this section"
            onPress={() => void attach(q, stack[stack.length - 2])}
          />
        )}
        {!!q.id && (
          <View style={card(p)}>
            <Text style={heading}>
              {label(q.status)} / {label(q.reviewStatus || 'NOT_REVIEWED')}
            </Text>
            <Text selectable style={body}>
              Answer key:{' '}
              {typeof q.correctAnswer === 'string'
                ? q.correctAnswer
                : (JSON.stringify(q.correctAnswer) ?? 'Unavailable')}
            </Text>
            {!!q.itemRationale && <Text style={body}>{q.itemRationale}</Text>}
            {links.map((m, i) => (
              <Text key={i} style={small}>
                {m.form.name}
              </Text>
            ))}
            {review && (
              <>
                <Text style={body}>{q.assignedForm?.name}</Text>
                {field('Review notes', notes, note, true)}
                {q.reviewStatus === 'SUBMITTED_FOR_REVIEW' && (
                  <Action
                    label="Start review"
                    onPress={() => action('start')}
                  />
                )}
                <Action
                  label="Request changes"
                  onPress={() => action('request-changes')}
                />
                <Action label="Reject" onPress={() => action('reject')} />
                <Action
                  primary
                  label="Approve and activate"
                  onPress={() => action('approve')}
                />
              </>
            )}
            {!assigned &&
              q.status === 'DRAFT' &&
              (editable(q) ? (
                <>
                  <Action
                    label="Edit draft"
                    onPress={() => push({ page: 'edit', item: q })}
                  />
                  <Action
                    primary
                    label="Activate question"
                    onPress={() =>
                      confirm(
                        'Activate this question?',
                        'Active questions can be assigned to forms and cannot be edited in place.',
                        () =>
                          void save(
                            bank + '/' + id(q.id) + '/activate',
                            {},
                            'Question activated.'
                          )
                      )
                    }
                  />
                </>
              ) : (
                <Text style={small}>
                  Use web administration for this question format.
                </Text>
              ))}
            {stack[stack.length - 2]?.page === 'bank' &&
              !assigned &&
              ['DRAFT', 'ACTIVE'].includes(q.status) &&
              (links.length ? (
                <Text style={small}>
                  Remove active mappings before retirement. Published tests must
                  keep their questions.
                </Text>
              ) : (
                <Action
                  label="Retire question"
                  onPress={() =>
                    confirm(
                      'Retire this question?',
                      'This removes it from future selection. Its record is retained.',
                      () =>
                        void save(
                          bank + '/' + id(q.id) + '/retire',
                          {},
                          'Question retired.'
                        )
                    )
                  }
                />
              ))}
          </View>
        )}
      </>
    );
  }
  function manage(f: Form) {
    const draftForm = f.formStatus === 'DRAFT';
    const combined = f.versionLabel === 'practice-six-ab-v1';
    const url = forms + '/' + id(f.id);
    return (
      <>
        <View style={{ ...card(p), backgroundColor: p.soft }}>
          <Text style={heading}>
            {f.name} / v{f.version}
          </Text>
          <Text style={body}>
            {label(f.formStatus)} / {f.deliveryItemCount} questions per test
          </Text>
          {!combined && (
            <Action
              label="Create next version"
              onPress={() =>
                confirm(
                  'Create a draft version?',
                  'Copies the sections and configuration. Select questions for the new version separately.',
                  () =>
                    void save(
                      url + '/versions',
                      {},
                      'Draft version created.',
                      1,
                      (v) => ({ page: 'form', formId: (v as Form).id })
                    )
                )
              }
            />
          )}
        </View>
        {f.sections.map((s) => {
          const rows = f.items.filter(
            (m) => m.sectionId === s.id && m.status === 'ACTIVE'
          );
          return (
            <View key={s.id} style={card(p)}>
              <Text style={heading}>{s.title}</Text>
              <Text style={small}>
                {rows.length} active / {s.deliveryItemCount || 'All'} per test
              </Text>
              {rows.map((m) => (
                <View
                  key={m.id}
                  style={{
                    gap: 6,
                    borderTopWidth: 1,
                    borderColor: p.border,
                    paddingTop: 10,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      push({
                        page: 'preview',
                        item: {
                          ...m.item,
                          formMappings: [{ status: 'ACTIVE', form: f }],
                        },
                      })
                    }
                  >
                    <Text style={body}>{m.item.prompt}</Text>
                  </Pressable>
                  {draftForm && (
                    <Action
                      label="Remove from section"
                      onPress={() =>
                        confirm(
                          'Remove from draft?',
                          m.item.prompt,
                          () =>
                            void save(
                              forms + '/form-items/' + id(m.id) + '/status',
                              { status: 'INACTIVE' },
                              'Question removed.',
                              0
                            )
                        )
                      }
                    />
                  )}
                </View>
              ))}
              {draftForm && (
                <Action
                  label="Add active question"
                  onPress={() =>
                    push({ page: 'pick', section: s, formId: f.id })
                  }
                />
              )}
            </View>
          );
        })}
        {draftForm && (
          <>
            <Text style={body}>
              {ready(f)
                ? 'Publishing makes this form available for selection. The current public test stays unchanged.'
                : 'Fill every section quota with active questions before publication.'}
            </Text>
            <Action
              primary
              label="Publish form"
              disabled={!ready(f)}
              onPress={() =>
                confirm(
                  'Publish this form?',
                  f.name,
                  () =>
                    void save(
                      url + '/publication',
                      { formStatus: 'PUBLIC' },
                      'Form published.',
                      0
                    )
                )
              }
            />
          </>
        )}
      </>
    );
  }
  function render() {
    if (page === 'patterns')
      return (
        <Graphics
          design={(value) => {
            setEdit(value);
            setStack((s) => [...s.slice(0, -1), { page: 'edit' }]);
          }}
        />
      );
    if (page === 'graphics') {
      const slot = stack[stack.length - 1].slot;
      if (slot === undefined) return <Graphics />;
      return (
        <Graphics
          select={(uri, alt) => {
            setEdit((old) =>
              slot === -1
                ? { ...old, imageUrl: uri, imageAlt: alt }
                : {
                    ...old,
                    options: old.options.map((o, i) =>
                      i === slot
                        ? { ...o, imageUrl: uri, text: o.text || alt }
                        : o
                    ),
                  }
            );
            setStack((old) => old.slice(0, -1));
          }}
        />
      );
    }
    if (page === 'edit') return editor();
    if (page === 'preview' && item) return details(item);
    if (page === 'newForm')
      return (
        <View style={card(p)}>
          <Text style={heading}>Six-section reasoning practice</Text>
          {field('Form name', name, setName)}
          {field('Questions per section', count, setCount)}
          {field('Shared duration in minutes', minutes, setMinutes)}
          <Text style={body}>
            Each domain draws randomly from its active questions. This practice
            form is excluded from rankings.
          </Text>
          <Action
            primary
            busy={busy}
            label="Create draft form"
            onPress={() => {
              try {
                void save(
                  forms,
                  makeForm(name, count, minutes),
                  'Form created.',
                  1,
                  (v) => ({ page: 'form', formId: (v as Form).id })
                );
              } catch (e) {
                Alert.alert('Check form settings', (e as Error).message);
              }
            }}
          />
        </View>
      );
    if (!data && page !== 'home')
      return result?.key === key && result.error ? (
        <>
          <Text style={body}>{result.error}</Text>
          <Action label="Retry" onPress={() => reload((n) => n + 1)} />
        </>
      ) : (
        <ActivityIndicator color={p.accent} />
      );
    if (page === 'home') {
      const info = data as
        | {
            review?: {
              inventory: { status: string; count: number }[];
              forms: unknown[];
            };
            assessmentForm?: { name: string };
            isEnabled: boolean;
          }
        | undefined;
      const inventory = info?.review?.inventory;
      return (
        <>
          {inventory ? (
            <View style={{ ...card(p), backgroundColor: p.soft }}>
              <Text style={{ color: p.accent, fontWeight: '700' }}>
                QUESTION BANK
              </Text>
              <View style={{ flexDirection: 'row' }}>
                {['ACTIVE', 'DRAFT', 'RETIRED'].map((s) => (
                  <View style={{ flex: 1 }} key={s}>
                    <Text style={{ ...heading, fontSize: 27 }}>
                      {inventory
                        .filter((r) => r.status === s)
                        .reduce((n, r) => n + r.count, 0)}
                    </Text>
                    <Text style={body}>{label(s)}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : result?.key === key ? (
            <Text style={body}>Inventory unavailable. Refresh to retry.</Text>
          ) : (
            <ActivityIndicator />
          )}
          <Action
            primary
            label="Create question"
            onPress={() => push({ page: 'edit' })}
          />
          {link(
            'Visual question',
            'Matrices, sequences, rotations and missing patterns',
            () => push({ page: 'patterns' })
          )}
          {link(
            'Graphics library',
            'Upload, preview, reuse or archive images',
            () => push({ page: 'graphics' })
          )}
          {link('Question bank', 'Search, preview and manage questions', () =>
            push({ page: 'bank' })
          )}
          {link(
            'Assessment forms',
            'Build sections, assign questions and publish versions',
            () => push({ page: 'forms' })
          )}
          {link(
            'Public test',
            info?.isEnabled && info.assessmentForm
              ? info.assessmentForm.name
              : 'Choose contributing forms',
            () => push({ page: 'public' })
          )}
          {link('Review queue', 'Review submissions from researchers', () =>
            push({ page: 'review' })
          )}
        </>
      );
    }
    if (page === 'review') {
      const queue = (data as Item[]).filter((q) =>
        ['SUBMITTED_FOR_REVIEW', 'REVIEW_IN_PROGRESS'].includes(q.reviewStatus)
      );
      return queue.length ? (
        queue.map((q) => (
          <View key={q.id}>
            {link(q.prompt, label(q.reviewStatus || 'NOT_REVIEWED'), () =>
              push({ page: 'preview', item: q })
            )}
          </View>
        ))
      ) : (
        <Text style={body}>No questions awaiting review.</Text>
      );
    }
    if (page === 'forms' || page === 'form') {
      const all = data as Form[];
      if (page === 'form') {
        const f = all.find((a) => a.id === formId);
        return f ? manage(f) : <Text style={body}>Form unavailable.</Text>;
      }
      return (
        <>
          <Action
            primary
            label="Create form"
            onPress={() => push({ page: 'newForm' })}
          />
          {all.map((f) => (
            <View key={f.id}>
              {link(
                f.name + ' / v' + f.version,
                label(f.formStatus) +
                  ' / ' +
                  f.sections.length +
                  ' sections / ' +
                  f.deliveryItemCount +
                  ' questions',
                () => push({ page: 'form', formId: f.id })
              )}
            </View>
          ))}
        </>
      );
    }
    const list = data as List;
    return (
      <>
        <View style={card(p)}>
          {selecting ? (
            <Text style={heading}>{section?.title}</Text>
          ) : (
            <>
              <Text style={heading}>Status</Text>
              {chips(
                ['', 'DRAFT', 'ACTIVE', 'RETIRED', 'UNDER_REVIEW'],
                status,
                (v) => {
                  go(1);
                  byStatus(v);
                }
              )}
              <Text style={heading}>Section</Text>
              {chips(['', ...domains], domain, (v) => {
                go(1);
                byDomain(v);
              })}
            </>
          )}
          {field('Search question text', search, type)}
          <Action
            label="Search"
            primary
            onPress={() => {
              go(1);
              filter(search.trim());
              reload((n) => n + 1);
            }}
          />
        </View>
        <Text style={body}>{list.meta.total} questions</Text>
        {list.data.map((q) => (
          <View key={q.id}>
            {link(q.prompt, label(q.domain) + ' / ' + label(q.status), () =>
              push({ page: 'preview', item: q })
            )}
          </View>
        ))}
        {number > 1 && (
          <Action
            label="Previous page"
            onPress={() => {
              go(number - 1);
            }}
          />
        )}
        {number < list.meta.pageCount && (
          <Action
            label="Next page"
            onPress={() => {
              go(number + 1);
            }}
          />
        )}
      </>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
      <View style={{ paddingHorizontal: 18, paddingVertical: 6 }}>
        {page === 'home' ? (
          <Brand compact />
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={back}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ color: p.accent, fontSize: 16, fontWeight: '700' }}>
              {'\u2039 ' + routes[stack[stack.length - 2].page]}
            </Text>
          </Pressable>
        )}
      </View>
      {page === 'public' ? (
        <PublicTest />
      ) : (
        <ScrollView
          key={page + '-' + number + '-' + stack.length}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ padding: 18, paddingBottom: 122, gap: 14 }}
        >
          <Text style={{ ...heading, fontSize: 29 }}>{routes[page]}</Text>
          {!!message && (
            <Text accessibilityLiveRegion="polite" style={{ color: p.accent }}>
              {message}
            </Text>
          )}
          <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: 14 }}>
            {render()}
          </View>
          {busy ? (
            <ActivityIndicator />
          ) : (
            !!path && (
              <Action label="Refresh" onPress={() => reload((n) => n + 1)} />
            )
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
