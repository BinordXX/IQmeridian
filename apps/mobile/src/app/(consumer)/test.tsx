import { themed, usePrism, Action, card } from '@/components/prism';
import { Brand } from '@/components/brand';
import { useCallback, useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  BackHandler,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useAuth } from '@/auth/session';
import { Failure } from '@/auth/client';
import { Result } from '@/components/consumer-dashboard';
import {
  choices,
  nextTest,
  testDetails,
  createAttempt,
  openAttempt,
  remaining,
  firstUnanswered,
  saveAnswer,
  submitAttempt,
  type Attempt,
  type Choice,
} from '@/assessment/delivery';

function errorText(error: unknown, fallback: string) {
  return error instanceof Failure ? error.message : fallback;
}
function Graphic({ uri, alt }: { uri: string; alt: string }) {
  const s = useStyles();
  const [failed, setFailed] = useState(false);
  if (failed || !/^https:\/\/|^data:image\//i.test(uri))
    return <Text style={s.warning}>Image unavailable. {alt}</Text>;
  return (
    <Image
      accessibilityLabel={alt}
      source={{ uri }}
      contentFit="contain"
      style={{ width: '100%', height: 180 }}
      onError={() => setFailed(true)}
    />
  );
}
function Runner({
  initial,
  complete,
}: {
  initial: Attempt;
  complete: (id: string) => void;
}) {
  const s = useStyles();
  const { p } = usePrism();
  const { assessmentRequest: send } = useAuth();
  const [attempt, setAttempt] = useState(initial);
  const [index, setIndex] = useState(() => firstUnanswered(initial));
  const [seconds, setSeconds] = useState(() => remaining(initial.deadline));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const [error, setError] = useState('');
  const [review, setReview] = useState(false);
  const lock = useRef(false);
  const items = attempt.sections.flatMap((section) => section.items);
  const item = items[index];
  const section = attempt.sections.find((group) => group.items.includes(item))!;
  const nextSection = attempt.sections.find((group) =>
    group.items.includes(items[index + 1])
  );
  const selected = attempt.answers[item.itemId];
  const answered = items.filter(
    (q) => attempt.answers[q.itemId] !== undefined
  ).length;

  useEffect(() => {
    const tick = () => setSeconds(remaining(attempt.deadline));
    const interval = setInterval(tick, 500);
    const sub = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [attempt.deadline]);

  // Resume lets NestJS decide whether the deadline passed. A device clock
  // change must never cause a premature submission.
  const [retry, setRetry] = useState(0);
  const [timeoutError, setTimeoutError] = useState(false);
  useEffect(() => {
    if (seconds > 0 || busy) return;
    let active = true;
    openAttempt(send, attempt.id)
      .then((result) => {
        if (!active) return;
        if (result.completed) complete(result.id);
        else {
          const left = remaining(result.attempt.deadline);
          if (!left) {
            setTimeoutError(true);
            return;
          }
          setAttempt(result.attempt);
          setSeconds(left);
        }
      })
      .catch(() => {
        if (active) setTimeoutError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt.id, busy, seconds, send, complete, retry]);

  async function choose(value: string) {
    if (lock.current || !remaining(attempt.deadline)) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const answers = await saveAnswer(send, attempt, item, value);
      setAttempt({ ...attempt, answers });
      setFailed(undefined);
    } catch (e) {
      setFailed(value);
      setError(
        errorText(e, 'The answer was not confirmed. Retry before moving on.')
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function submit() {
    if (lock.current || failed !== undefined || !remaining(attempt.deadline))
      return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      complete(await submitAttempt(send, attempt.id));
    } catch (e) {
      setError(errorText(e, 'Submission was not confirmed. Please retry.'));
      lock.current = false;
      setBusy(false);
    }
  }
  const time =
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  if (!seconds)
    return (
      <View style={s.card}>
        <Text style={s.heading}>Checking the deadline</Text>
        <Text style={s.body}>
          Only answers saved before time ran out can count.
        </Text>
        {timeoutError ? (
          <Action
            label="Retry server check"
            onPress={() => {
              setTimeoutError(false);
              setRetry((n) => n + 1);
            }}
          />
        ) : (
          <ActivityIndicator color={p.accent} />
        )}
      </View>
    );
  const blocked = busy || failed !== undefined;
  const stimulus = item.stimulus;
  return (
    <>
      <View style={s.row}>
        <Text style={s.label}>
          {answered} of {items.length} saved
        </Text>
        <Text style={[s.heading, seconds < 60 && s.warning]}>{time}</Text>
      </View>
      <View style={s.track}>
        <View
          style={[
            s.progress,
            { width: ((100 * answered) / items.length + '%') as `${number}%` },
          ]}
        />
      </View>
      <ScrollView
        key={review ? 'review' : item.itemId}
        contentContainerStyle={s.content}
      >
        {review ? (
          <View style={s.card}>
            <Text style={s.heading}>Submit your assessment?</Text>
            <Text style={s.body}>
              {items.length - answered} unanswered. Once submitted, your answers
              cannot be changed.
            </Text>
            {!!error && (
              <Text accessibilityRole="alert" style={s.warning}>
                {error}
              </Text>
            )}
            <Action
              primary
              label={busy ? 'Submitting...' : 'Confirm submission'}
              disabled={busy}
              onPress={submit}
            />
            <Action
              label="Return to questions"
              disabled={busy}
              onPress={() => {
                setReview(false);
                setError('');
              }}
            />
          </View>
        ) : (
          <>
            <Text style={s.label}>
              {section.title} / {section.items.indexOf(item) + 1} /{' '}
              {section.items.length}
            </Text>
            {!!section.instructions && (
              <Text style={s.body}>{section.instructions}</Text>
            )}
            {stimulus &&
              (stimulus.kind === 'image' ||
              /^(https:\/\/|data:image\/)/.test(stimulus.content) ? (
                <Graphic
                  uri={stimulus.content}
                  alt={stimulus.altText ?? 'Question diagram'}
                />
              ) : (
                <View style={s.card}>
                  <Text selectable style={s.body}>
                    {stimulus.content}
                  </Text>
                </View>
              ))}
            <Text accessibilityRole="header" style={s.heading}>
              {item.prompt}
            </Text>
            {item.options.map((option) => {
              const checked = (failed ?? selected) === option.optionId;
              return (
                <Pressable
                  key={option.optionId}
                  accessibilityRole="radio"
                  accessibilityState={{ checked, disabled: busy }}
                  disabled={busy}
                  onPress={() => void choose(option.optionId)}
                  style={[s.card, checked && s.selected]}
                >
                  <Text style={s.body}>
                    {checked ? '\u25CF  ' : '\u25CB  '}
                    {option.label === option.text
                      ? option.text
                      : option.label + '   ' + option.text}
                  </Text>
                  {option.imageUrl && (
                    <Graphic
                      uri={option.imageUrl}
                      alt={option.text || option.label}
                    />
                  )}
                </Pressable>
              );
            })}
            <Text
              accessibilityLiveRegion="polite"
              style={error ? s.warning : s.body}
            >
              {error ||
                (busy
                  ? 'Saving...'
                  : selected !== undefined
                    ? 'Answer saved'
                    : 'Choose one answer or skip this question.')}
            </Text>
            {failed !== undefined && (
              <Action
                label="Retry save"
                disabled={busy}
                onPress={() => void choose(failed)}
              />
            )}
            {nextSection && nextSection !== section && (
              <Text style={s.body}>
                Next section: {nextSection.title}. The timer continues.
              </Text>
            )}
            <Action
              primary
              disabled={blocked}
              label={
                index === items.length - 1
                  ? 'Review submission'
                  : nextSection !== section
                    ? 'Continue to next section'
                    : 'Next question'
              }
              onPress={() =>
                index === items.length - 1
                  ? setReview(true)
                  : setIndex(index + 1)
              }
            />
            {section.items.indexOf(item) > 0 && (
              <Action
                label="Previous question"
                disabled={blocked}
                onPress={() => setIndex(index - 1)}
              />
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}

export default function TestScreen() {
  const s = useStyles();
  const { p } = usePrism();
  const inset = useSafeAreaInsets();
  const { assessmentRequest: send } = useAuth();
  const [choice, setChoice] = useState<Choice | null>();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState<Attempt>();
  const [completed, setCompleted] = useState('');
  const [error, setError] = useState('');
  const [reload, refresh] = useState(0);
  const lock = useRef(false);
  const focused = useRef(false);
  const back = useCallback(() => {
    if (lock.current) return;
    if (ready) {
      setReady(false);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.navigate('/home');
  }, [ready]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
      return () => sub.remove();
    }, [back])
  );
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      let live = true;
      setError('');
      setChoice(undefined);
      setReady(false);
      setCompleted('');
      setAttempt(undefined);
      choices(send)
        .then((rows) => {
          if (live) setChoice(nextTest(rows) ?? null);
        })
        .catch(() => {
          if (live)
            setError(
              reload > 0
                ? 'Still unable to connect. Check your connection and try again.'
                : 'Could not check test availability. Please try again.'
            );
        });
      return () => {
        live = false;
        focused.current = false;
      };
    }, [send, reload])
  );
  async function begin() {
    if (!choice || lock.current || (!choice.active && !ready)) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const id = choice.id ?? (await createAttempt(send));
      const result = await openAttempt(send, id, !choice.active);
      if (!focused.current) return;
      setReady(false);
      if (result.completed) setCompleted(result.id);
      else setAttempt(result.attempt);
    } catch (e) {
      setError(
        errorText(
          e,
          'Could not open your test. Check your connection and retry.'
        )
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function leave() {
    Alert.alert(
      'Leave this test?',
      'The timer will keep running. Only answers marked as saved will be kept.',
      [
        { text: 'Keep going', style: 'cancel' },
        {
          text: 'Leave test',
          onPress: () => {
            setAttempt(undefined);
            refresh((n) => n + 1);
            router.navigate('/home');
          },
        },
      ]
    );
  }
  const practice =
    choice?.practice ?? choice?.title.startsWith('Development practice (');
  const notice = practice ? (
    <Text style={s.body}>
      Practice scores are uncalibrated estimates and do not affect your rank.
    </Text>
  ) : null;
  const rules = ready
    ? [
        [
          'Find a quiet spot',
          'Set aside uninterrupted time and turn off distractions.',
        ],
        [
          'Check your connection',
          'Keep your device online so each answer can be saved.',
        ],
        [
          'Start when you are ready',
          'The countdown begins when you start. It continues if you leave the app.',
        ],
      ]
    : [
        [
          'Choose one answer',
          'Select the best answer for each question. You can change your choice within the current section.',
        ],
        [
          'Check your progress',
          'Wait for each answer to save. Review skipped questions before moving to the next section.',
        ],
        [
          'Watch the clock',
          'Submit before time runs out. At the deadline, only saved answers count.',
        ],
      ];
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <View style={s.row}>
        <Action label="Back" disabled={busy} onPress={back} />
        <Brand compact />
      </View>
      <ScrollView
        key={completed || (ready ? 'ready' : 'instructions')}
        contentContainerStyle={[
          s.content,
          { paddingBottom: 110 + inset.bottom },
        ]}
      >
        {completed ? (
          <>
            <Text style={s.title}>Test complete</Text>
            {notice}
            <Result id={completed} />
            <Action
              primary
              label="View history"
              onPress={() =>
                router.navigate({
                  pathname: '/history',
                  params: { view: 'list' },
                })
              }
            />
          </>
        ) : error ? (
          <View style={s.card}>
            <Text accessibilityRole="alert" style={s.warning}>
              {error}
            </Text>
            <Action label="Check again" onPress={() => refresh((n) => n + 1)} />
          </View>
        ) : choice === undefined ? (
          <ActivityIndicator
            accessibilityLabel="Checking test availability"
            color={p.accent}
          />
        ) : choice === null ? (
          <View style={s.card}>
            <Text style={s.heading}>No test available right now</Text>
            <Text style={s.body}>
              Check back later or review your previous results in Insights.
            </Text>
            <Action label="Refresh" onPress={() => refresh((n) => n + 1)} />
          </View>
        ) : choice.active ? (
          <>
            <Text style={s.title}>Continue your test</Text>
            <View style={s.card}>
              <Text style={s.heading}>Your test is in progress</Text>
              <Text style={s.body}>
                Resume to check the time remaining and continue from your saved
                answers. If time has expired, we will check your result.
              </Text>
            </View>
            {notice}
            <Action
              primary
              busy={busy}
              label="Resume test"
              onPress={() => void begin()}
            />
          </>
        ) : (
          <>
            <Text style={s.label}>{ready ? 'STEP 2 OF 2' : 'STEP 1 OF 2'}</Text>
            <View style={s.track}>
              <View style={[s.progress, { width: ready ? '100%' : '50%' }]} />
            </View>
            <Text accessibilityRole="header" style={s.title}>
              {ready ? 'Ready to begin?' : 'Test instructions'}
            </Text>
            <Text style={s.body}>{testDetails(choice)}</Text>
            <View style={s.card}>
              {rules.map(([title, description], i) => (
                <View
                  key={title}
                  style={{ flexDirection: 'row', gap: 12, paddingVertical: 5 }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 16,
                      backgroundColor: p.soft,
                    }}
                  >
                    <Text style={s.label}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[s.heading, { fontSize: 17 }]}>{title}</Text>
                    <Text style={s.body}>{description}</Text>
                  </View>
                </View>
              ))}
            </View>
            {notice}
            <Action
              primary
              busy={busy}
              label={ready ? 'Start timed test' : 'Continue'}
              onPress={() => {
                if (ready) void begin();
                else {
                  setReady(true);
                }
              }}
            />
          </>
        )}
      </ScrollView>
      {(busy || (attempt && !completed)) && (
        <Modal
          animationType="slide"
          onRequestClose={() => {
            if (!busy) leave();
          }}
        >
          {busy || !attempt ? (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: p.canvas,
              }}
            >
              <ActivityIndicator color={p.accent} />
              <Text style={s.body}>Opening your test...</Text>
            </View>
          ) : (
            <SafeAreaView style={s.safe}>
              <View style={s.row}>
                <Action label="Leave test" onPress={leave} />
                <Brand compact />
              </View>
              <Runner initial={attempt} complete={setCompleted} />
            </SafeAreaView>
          )}
        </Modal>
      )}
    </SafeAreaView>
  );
}
const useStyles = themed((p) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: p.canvas,
      paddingHorizontal: 20,
      gap: 12,
    },
    content: {
      gap: 14,
      paddingVertical: 12,
      paddingBottom: 40,
      width: '100%',
      maxWidth: 620,
      alignSelf: 'center',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
    },
    title: { color: p.title, fontSize: 30, fontWeight: '900' },
    heading: {
      color: p.title,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '800',
    },
    card: card(p),
    selected: { backgroundColor: p.soft, borderColor: p.action },
    label: { color: p.accent, fontWeight: '800', fontSize: 16 },
    body: { color: p.body, fontSize: 16, lineHeight: 24 },
    warning: { color: p.danger, fontSize: 16, lineHeight: 23 },
    track: { backgroundColor: p.border, height: 5, borderRadius: 4 },
    progress: { height: 5, backgroundColor: p.action, borderRadius: 4 },
  })
);
