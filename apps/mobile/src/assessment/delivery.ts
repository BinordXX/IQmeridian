type Send = (path: string, body?: object) => Promise<unknown>;
// Older published sessions carry the original form name in their snapshots.
export function assessmentTitle(name: string) {
  return name.replace(/^Development practice (?=\()/, 'Reasoning practice ');
}
export type Choice = {
  id?: string;
  title: string;
  active: boolean;
  questionCount?: number;
  durationSeconds?: number | null;
  practice?: boolean;
  formId: string;
};
type Option = {
  optionId: string;
  label: string;
  text: string;
  imageUrl?: string;
};
export type Question = {
  itemId: string;
  prompt: string;
  options: Option[];
  stimulus?: { kind: string; content: string; altText?: string };
};
type Section = {
  sectionId: string;
  title: string;
  instructions: string;
  items: Question[];
};
type Payload = {
  sessionId: string;
  status: string;
  sections: Section[];
  timing: { serverNow: string; sectionExpiresAt: string };
};
export type Attempt = {
  id: string;
  sections: Section[];
  deadline: number;
  answers: Record<string, string>;
};
export type Delivery =
  | { completed: true; id: string }
  | { completed: false; attempt: Attempt };
function identifier(value: string) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(value))
    throw new Error('Invalid assessment identifier.');
  return value;
}
export async function choices(send: Send): Promise<Choice[]> {
  const { data } = (await send('/sessions?view=attempts')) as {
    data: {
      id: string;
      assessmentFormId: string;
      assessmentForm: { name: string };
      practice?: boolean;
      status: string;
    }[];
  };
  const list: Choice[] = data.map((row) => ({
    id: identifier(row.id),
    formId: identifier(row.assessmentFormId),
    title: row.assessmentForm.name,
    ...(row.practice ? { practice: true } : {}),
    active: row.status === 'IN_PROGRESS',
  }));
  try {
    const current = (await send('/consumer/assessment/default')) as {
      availability: string;
      delivery?: {
        questionCount: number;
        durationSeconds: number | null;
        practice: boolean;
      };
      assessmentFormId: string;
      assessmentForm: { name: string; deliveryItemCount?: number };
    };
    if (current.availability === 'AVAILABLE') {
      const meta = current.delivery;
      if (
        meta &&
        (!Number.isSafeInteger(meta.questionCount) ||
          meta.questionCount <= 0 ||
          typeof meta.practice !== 'boolean' ||
          (meta.durationSeconds !== null &&
            (!Number.isSafeInteger(meta.durationSeconds) ||
              meta.durationSeconds <= 0)))
      )
        throw new Error('Invalid test configuration.');
      const formId = identifier(current.assessmentFormId);
      const info = meta
        ? {
            practice: meta.practice,
            questionCount: meta.questionCount,
            durationSeconds: meta.durationSeconds,
          }
        : current.assessmentForm.deliveryItemCount
          ? { questionCount: current.assessmentForm.deliveryItemCount }
          : {};
      const existing = list.filter((row) => row.formId === formId);
      if (existing.length) existing.forEach((row) => Object.assign(row, info));
      else
        list.push({
          formId,
          active: false,
          title: current.assessmentForm.name,
          ...info,
        });
    }
  } catch (error) {
    if ((error as { status?: number })?.status !== 404 && list.length === 0)
      throw error;
  }
  return list;
}

export function testDetails(choice: Choice) {
  const { questionCount: count, durationSeconds: seconds } = choice;
  const timing = seconds
    ? [
        Math.floor(seconds / 60) ? Math.floor(seconds / 60) + ' min' : '',
        seconds % 60 ? (seconds % 60) + ' sec' : '',
      ]
        .filter(Boolean)
        .join(' ')
    : 'Timed';
  return count
    ? count + (count === 1 ? ' question' : ' questions') + ' | ' + timing
    : 'Timed test';
}
// Attempts arrive newest first. Finish running clocks before opening a fresh session.
export function nextTest(list: Choice[]) {
  return (
    list.find((item) => item.active) ?? list.find((item) => item.id) ?? list[0]
  );
}

export async function createAttempt(send: Send) {
  const created = (await send('/sessions/consumer', {})) as { id: string };
  return identifier(created.id);
}

export async function openAttempt(
  send: Send,
  id: string,
  start = false
): Promise<Delivery> {
  const root = '/sessions/' + identifier(id);
  const payload = (await send(
    root + (start ? '/start' : '/resume'),
    {}
  )) as Payload;
  if (payload.sessionId !== id) throw new Error('Unexpected session.');
  if (payload.status === 'completed') return { completed: true, id };
  if (payload.status !== 'active') throw new Error('Session is not active.');
  const duration =
    Date.parse(payload.timing.sectionExpiresAt) -
    Date.parse(payload.timing.serverNow);
  if (!Number.isFinite(duration))
    throw new Error('Missing assessment deadline.');
  const deadline = Date.now() + Math.max(0, duration);
  const sections = payload.sections.filter((section) => section.items.length);
  if (
    !sections.length ||
    sections.some((section) =>
      section.items.some((item) => !item.prompt || !item.options.length)
    )
  )
    throw new Error('Incomplete questions.');
  const saved = (await send('/responses/sessions/' + id)) as {
    itemId: string;
    answer: unknown;
  }[];
  const answers: Record<string, string> = {};
  for (const row of saved) {
    if (typeof row.answer === 'string') answers[row.itemId] = row.answer;
  }
  return { completed: false, attempt: { id, sections, deadline, answers } };
}

export function remaining(deadline: number, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
export function firstUnanswered(attempt: Attempt) {
  const items = attempt.sections.flatMap((section) => section.items);
  const index = items.findIndex(
    (item) =>
      !item.options.some(
        (option) => option.optionId === attempt.answers[item.itemId]
      )
  );
  return index < 0 ? items.length - 1 : index;
}
export async function saveAnswer(
  send: Send,
  attempt: Attempt,
  item: Question,
  answer: string
) {
  if (
    !remaining(attempt.deadline) ||
    !item.options.some((o) => o.optionId === answer)
  )
    throw new Error('Answer unavailable.');
  const saved = (await send(
    '/responses/sessions/' +
      identifier(attempt.id) +
      '/items/' +
      identifier(item.itemId),
    { answer }
  )) as { itemId: string; answer: string };
  if (saved.itemId !== item.itemId || saved.answer !== answer)
    throw new Error('Unconfirmed answer.');
  return { ...attempt.answers, [item.itemId]: answer };
}
export async function submitAttempt(send: Send, id: string) {
  const saved = (await send(
    '/sessions/' + identifier(id) + '/finalise',
    {}
  )) as { sessionId: string; status: string };
  if (saved.sessionId !== id || saved.status !== 'completed')
    throw new Error('Submission was not confirmed.');
  return saved.sessionId;
}
