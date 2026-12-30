import test from 'node:test';
import assert from 'node:assert/strict';
import {
  choices,
  nextTest,
  testDetails,
  assessmentTitle,
  createAttempt,
  openAttempt,
  saveAnswer,
  firstUnanswered,
  remaining,
  submitAttempt,
} from '../src/assessment/delivery.ts';

test('published practice titles retain timing and other form names stay intact', () => {
  assert.equal(
    assessmentTitle('Development practice (12 questions, 10 minutes)'),
    'Reasoning practice (12 questions, 10 minutes)'
  );
  assert.equal(assessmentTitle('Spatial reasoning'), 'Spatial reasoning');
});

const item = {
  itemId: 'question',
  prompt: 'Pick one',
  options: [{ optionId: 'a' }, { optionId: 'b' }],
};
const sample = {
  sessionId: 'session',
  status: 'active',
  timing: {
    serverNow: '2020-01-01T10:00:00Z',
    sectionExpiresAt: '2020-01-01T10:01:00Z',
  },
  sections: [{ items: [item] }, { items: [{ ...item, itemId: 'another' }] }],
};
const available = {
  availability: 'AVAILABLE',
  assessmentFormId: 'form',
  assessmentForm: { name: 'Sample' },
};
test('default, start, save, resume and finalise use the consumer endpoints', async () => {
  const replies = [
    ['/sessions?view=attempts', undefined, { data: [] }],
    ['/consumer/assessment/default', undefined, available],
    ['/sessions/consumer', {}, { id: 'session' }],
    ['/sessions/session/start', {}, sample],
    ['/responses/sessions/session', undefined, []],
    [
      '/responses/sessions/session/items/question',
      { answer: 'b' },
      { itemId: 'question', answer: 'b' },
    ],
    ['/sessions/session/resume', {}, sample],
    [
      '/responses/sessions/session',
      undefined,
      [{ itemId: 'question', answer: 'b' }],
    ],
    [
      '/sessions/session/finalise',
      {},
      { sessionId: 'session', status: 'completed' },
    ],
  ];
  const send = async (path, body) => {
    const [p, b, result] = replies.shift();
    assert.equal(path, p);
    assert.deepEqual(body, b);
    return result;
  };
  assert.equal((await choices(send))[0].title, 'Sample');
  const id = await createAttempt(send);
  const { attempt } = await openAttempt(send, id, true);
  assert.equal(firstUnanswered(attempt), 0);
  assert.ok(remaining(attempt.deadline) > 55);
  assert.deepEqual(await saveAnswer(send, attempt, item, 'b'), {
    question: 'b',
  });
  const resumed = await openAttempt(send, id);
  assert.equal(firstUnanswered(resumed.attempt), 1);
  assert.equal(await submitAttempt(send, id), id);
  assert.equal(replies.length, 0);
});
test('existing attempt replaces a duplicate new choice', async () => {
  const list = await choices(async (path) =>
    path.startsWith('/sessions')
      ? { data: [{ ...available, id: 'session', status: 'IN_PROGRESS' }] }
      : available
  );
  assert.equal(list.length, 1);
  assert.equal(list[0].active, true);
});
test('unconfigured form shows no tests, network failures remain retryable', async () => {
  const send = async (path) => {
    if (path.startsWith('/sessions')) return { data: [] };
    throw { status: 404 };
  };
  assert.deepEqual(await choices(send), []);
  await assert.rejects(
    choices(async () => {
      throw Error('offline');
    }),
    /offline/
  );
});
test('completed session never requests saved answers and early submission must be confirmed', async () => {
  const completed = await openAttempt(
    async () => ({ sessionId: 'session', status: 'completed' }),
    'session'
  );
  assert.deepEqual(completed, { id: 'session', completed: true });
  await assert.rejects(
    submitAttempt(async () => sample, 'session'),
    /confirmed/
  );
});
test('expired, invalid, and unacknowledged choices cannot become saved answers', async () => {
  const attempt = { deadline: Date.now() + 50000, answers: {}, id: 'session' };
  const send = async () => ({ itemId: 'other', answer: 'b' });
  await assert.rejects(saveAnswer(send, attempt, item, 'x'), /unavailable/);
  await assert.rejects(saveAnswer(send, attempt, item, 'b'), /Unconfirmed/);
  await assert.rejects(
    saveAnswer(send, { ...attempt, deadline: 0 }, item, 'a'),
    /unavailable/
  );
  assert.deepEqual(attempt.answers, {});
  assert.equal(remaining(100, 101), 0);
});
test('a missing deadline or wrong session cannot start delivery', async () => {
  await assert.rejects(
    openAttempt(async () => ({ ...sample, timing: {} }), 'session'),
    /deadline/
  );
  await assert.rejects(
    openAttempt(async () => sample, 'other'),
    /Unexpected/
  );
});

test('preparation reads availability without starting and prefers an active attempt', async () => {
  const calls = [];
  const list = await choices(async (path, body) => {
    assert.equal(body, undefined);
    calls.push(path);
    return calls.length === 1
      ? { data: [] }
      : {
          ...available,
          assessmentForm: { name: 'Reasoning', deliveryItemCount: 12 },
        };
  });
  assert.deepEqual(calls, [
    '/sessions?view=attempts',
    '/consumer/assessment/default',
  ]);
  assert.equal(nextTest(list).questionCount, 12);
  const idle = { ...list[0], id: 'idle' },
    active = { ...idle, active: true, id: 'running' };
  assert.equal(nextTest([...list, idle, active]), active);
  assert.equal(nextTest([...list, idle]), idle);
  assert.equal(nextTest([]), undefined);
});

test('uses server timing and count despite an outdated form title', async () => {
  const data = {
    ...available,
    assessmentForm: { name: 'Old (12 questions, 10 minutes)' },
    delivery: { questionCount: 8, durationSeconds: 305, practice: true },
  };
  const [item] = await choices(async (path) =>
    path.includes('attempts') ? { data: [] } : data
  );
  assert.equal(testDetails(item), '8 questions | 5 min 5 sec');
  assert.equal(item.practice, true);
  assert.equal(
    testDetails({ ...item, durationSeconds: null }),
    '8 questions | Timed'
  );
  await assert.rejects(
    choices(async (path) =>
      path.includes('attempts')
        ? { data: [] }
        : { ...data, delivery: { ...data.delivery, durationSeconds: -1 } }
    )
  );
});
