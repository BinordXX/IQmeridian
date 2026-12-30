import assert from 'node:assert/strict';
import test from 'node:test';
process.env.EXPO_PUBLIC_API_URL = 'https://api.invalid/';
const { createClient, emailToken, submitAction, validateSession } =
  await import('../src/auth/client.ts');

function session(seconds = 300) {
  return {
    user: {
      id: 'one',
      email: 'test@example.invalid',
      name: null,
      role: 'CONSUMER',
      status: 'ACTIVE',
    },
    accessToken: 'first',
    refreshToken: 'refresh',
    accessTokenExpiresAt: new Date(Date.now() + seconds * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
  };
}
function mock(t, respond) {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.ok(url.startsWith('https://api.invalid/auth/'));
    return respond(url.split('/').pop(), init);
  });
}
test('accepts web and app links only for the requested flow', () => {
  for (const prefix of [
    'https://example.invalid/',
    'exp://host:8081/--/',
    'iqmeridian://',
  ]) {
    assert.equal(
      emailToken(prefix + 'verify-email?token=a%2Bb', 'verify-email'),
      'a+b'
    );
    assert.equal(
      emailToken(prefix + 'reset-password?token=a', 'verify-email'),
      ''
    );
    assert.equal(
      emailToken(prefix + 'verify-email?token=a&token=b', 'verify-email'),
      ''
    );
  }
});
test('rejects inactive, expired and malformed sessions', () => {
  for (const value of [
    session(-10),
    { ...session(), accessToken: {} },
    { ...session(), user: { ...session().user, status: 'PENDING' } },
  ])
    assert.throws(() => validateSession(value), { status: 401 });
});
test('registration requires the API verification response', async (t) => {
  mock(t, () => Response.json({ status: 'ok' }));
  await assert.rejects(submitAction('register', {}), /Unexpected/);
});
test('concurrent requests share a refresh and use the new bearer', async (t) => {
  let count = 0;
  mock(t, (path, init) => {
    if (path === 'login') return Response.json(session(20));
    if (path === 'refresh') {
      count++;
      assert.deepEqual(JSON.parse(init.body), { refreshToken: 'refresh' });
      return Response.json({ ...session(), accessToken: 'second' });
    }
    assert.equal(init.headers.Authorization, 'Bearer second');
    return Response.json({ user: session().user });
  });
  const client = createClient();
  await client.login('', '');
  await Promise.all([client.authorized('me'), client.authorized('me')]);
  assert.equal(count, 1);
});
test('401 retries once and 403 never refreshes', async (t) => {
  let status = 401;
  const calls = [];
  mock(t, (path) => {
    calls.push(path);
    return path === 'me'
      ? Response.json({}, { status })
      : Response.json(session());
  });
  const client = createClient();
  await client.login('', '');
  await assert.rejects(client.authorized('me'), { status });
  status = 403;
  await assert.rejects(client.authorized('me'), { status });
  assert.deepEqual(calls, ['login', 'me', 'refresh', 'me', 'me']);
});
test('clearing a session prevents a delayed refresh from restoring access', async (t) => {
  mock(t, () => Response.json(session()));
  const client = createClient();
  const pending = client.refresh('refresh');
  client.clear();
  await assert.rejects(pending, { status: 401 });
  assert.equal(client.session(), null);
});
test('login, profile and current-session logout use the NestJS contract', async (t) => {
  const calls = [];
  mock(t, (path, init) => {
    calls.push([
      path,
      init.method,
      init.headers.Authorization,
      init.body && JSON.parse(init.body),
    ]);
    if (path === 'login') return Response.json(session());
    if (path === 'me') return Response.json({ user: session().user });
    return Response.json({ status: 'ok', revokedScope: 'current_session' });
  });
  const client = createClient();
  const email = session().user.email;
  const password = crypto.randomUUID();
  await client.login(email, password);
  assert.deepEqual((await client.authorized('me')).user, session().user);
  await client.authorized('logout', {});
  client.clear();
  await assert.rejects(client.authorized('me'), { status: 401 });
  assert.deepEqual(calls, [
    ['login', 'POST', undefined, { email, password }],
    ['me', 'GET', 'Bearer first', undefined],
    ['logout', 'POST', 'Bearer first', {}],
  ]);
});
test('reset links decode the full token and reject verification links', () => {
  for (const base of [
    'https://example.invalid/',
    'exp://host:8081/--/',
    'iqmeridian://',
  ]) {
    assert.equal(
      emailToken(base + 'reset-password?token=a%2Bb%3D', 'reset-password'),
      'a+b='
    );
    assert.equal(
      emailToken(base + 'verify-email?token=a', 'reset-password'),
      ''
    );
  }
});
test('Expo Go uses the private Metro host with the NestJS port in development', async () => {
  const { resolveApi } = await import('../src/auth/client.ts');
  for (const host of ['192.168.1.24', '10.0.0.2', '172.31.0.1']) {
    assert.equal(
      resolveApi('', true, host + ':8081'),
      'http://' + host + ':3001'
    );
    assert.equal(resolveApi(undefined, false, host + ':8081'), '');
  }
  assert.equal(
    resolveApi(' https://api.example.invalid/v1/ ', true, '192.168.1.24:8081'),
    'https://api.example.invalid/v1'
  );
});
test('missing configuration never infers an API from a public or ambiguous host', async () => {
  const { resolveApi } = await import('../src/auth/client.ts');
  for (const host of [
    undefined,
    'localhost:8081',
    'example.invalid',
    '172.32.0.1:8081',
    '10.0.0.999',
    '010.0.0.1',
    '192.168.0.1@other.invalid',
    '8.8.8.8:8081',
  ])
    assert.equal(resolveApi(undefined, true, host), '');
});
test('history reads only display fields, and hidden results never expose scores', async (t) => {
  let visible = false;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/auth/login')) return Response.json(session());
    assert.equal(init.headers.Authorization, 'Bearer first');
    if (url.endsWith('/sessions?view=history&limit=8&page=2'))
      return Response.json({
        data: [
          {
            id: 'a',
            status: 'COMPLETED',
            createdAt: '2026-01-01',
            assessmentForm: { name: 'Reasoning' },
            responses: [1],
          },
        ],
        meta: { page: 2, total: 9, pageCount: 2 },
      });
    assert.equal(url, 'https://api.invalid/sessions/a/candidate-summary');
    return Response.json({
      visibility: visible ? 'summary' : 'hidden',
      reason: 'policy_hidden',
      iqScore: 100,
      iqPercentile: 0,
    });
  });
  const c = createClient();
  await c.login('', '');
  assert.deepEqual(await c.history(2), {
    items: [
      { id: 'a', name: 'Reasoning', status: 'COMPLETED', date: '2026-01-01' },
    ],
    total: 9,
    pages: 2,
  });
  assert.deepEqual(await c.summary('a'), {
    message: 'This result is not available to view.',
  });
  visible = true;
  assert.deepEqual(await c.summary('a'), {
    metrics: [
      ['IQ score', '100'],
      ['Percentile', '0'],
    ],
  });
});
test('profile updates patch only the trimmed name and reject an invalid name', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/auth/login')) return Response.json(session());
    assert.equal(url, 'https://api.invalid/account/profile');
    assert.equal(init.method, 'PATCH');
    assert.deepEqual(JSON.parse(init.body), { name: 'Test User' });
    return Response.json({ user: { ...session().user, name: 'Test User' } });
  });
  const c = createClient();
  await c.login('', '');
  await assert.rejects(c.updateName(' '));
  await c.updateName(' Test User ');
  assert.equal(c.session().user.name, 'Test User');
});
test('other roles cannot load consumer data', async (t) => {
  mock(t, () =>
    Response.json({
      ...session(),
      user: { ...session().user, role: 'CANDIDATE' },
    })
  );
  const c = createClient();
  await c.login('', '');
  await assert.rejects(c.history(1), { status: 403 });
  await assert.rejects(c.summary('a'), { status: 403 });
});

test('history distinguishes API version, access and network failures', async () => {
  const { historyError, Failure } = await import('../src/auth/client.ts');
  assert.match(
    historyError(new Failure('property view should not exist', 400)),
    /API needs an update/
  );
  assert.match(historyError(new Failure('', 401)), /session has expired/);
  assert.match(historyError(new Failure('', 403)), /cannot access/);
  assert.equal(
    historyError(new Failure('Cannot reach IQMeridian.')),
    'Cannot reach IQMeridian.'
  );
});

test('Expo Go discovers the LAN server when the app manifest has no host', async () => {
  const { developmentApi } = await import('../src/auth/client.ts');
  const expected = 'http://192.168.1.12:3001';
  assert.equal(
    developmentApi({
      expoConfig: null,
      expoGoConfig: { debuggerHost: '192.168.1.12:8081' },
    }),
    expected
  );
  assert.equal(
    developmentApi({ experienceUrl: 'exp://192.168.1.12:8081/--/login' }),
    expected
  );
  assert.equal(
    developmentApi({
      expoConfig: { hostUri: '192.168.1.12:8081' },
      expoGoConfig: { debuggerHost: '10.0.0.9:8081' },
    }),
    expected
  );
  for (const experienceUrl of [
    'exp://10.0.0.2:8081@other.invalid',
    'exp://example.invalid:8081',
    'exp://8.8.8.8:8081',
    'exp://127.0.0.1:8081',
  ])
    assert.equal(developmentApi({ experienceUrl }), '');
});
test('transport failures remain distinct from server login rejection', async (t) => {
  const { ConnectionFailure } = await import('../src/auth/client.ts');
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Network request failed');
  });
  await assert.rejects(createClient().login('', ''), ConnectionFailure);
});

test('the native Metro origin works without any Expo manifest address', async () => {
  const { developmentApi, setDevelopmentHost } =
    await import('../src/auth/client.ts');
  assert.equal(
    developmentApi({}, 'http://192.168.1.22:8081'),
    'http://192.168.1.22:3001'
  );
  assert.equal(
    developmentApi(
      { expoConfig: { hostUri: '10.0.0.4:8081' } },
      'http://192.168.1.22:8081'
    ),
    'http://10.0.0.4:3001'
  );
  for (const value of [
    null,
    'file:///main.jsbundle',
    'https://tunnel.invalid',
    'http://192.168.1.22:8081@other.invalid',
    'http://8.8.8.8:8081',
  ])
    assert.equal(developmentApi({}, value), '');
  assert.equal(setDevelopmentHost('192.168.1.22'), false);
});
test('dashboard keeps practice values separate from empty and malformed results', async (t) => {
  let result = null;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/auth/login')) return Response.json(session());
    assert.equal(init.headers.Authorization, 'Bearer first');
    assert.ok(url.endsWith('/sessions?view=dashboard'));
    return Response.json({ total: 2, resume: true, result });
  });
  const c = createClient();
  await c.login('', '');
  assert.deepEqual(await c.dashboard(), {
    total: 2,
    resume: true,
    result: null,
  });
  result = {
    score: 110,
    date: '2026-12-29',
    practice: true,
    average: 103.25,
    count: 2,
  };
  assert.deepEqual((await c.dashboard()).result, result);
  result.best = 110;
  result.trend = [
    { score: 96.5, date: '2026-12-20' },
    { score: 110, date: result.date },
  ];
  assert.deepEqual((await c.dashboard()).result, result);
  result.trend[0].score = null;
  await assert.rejects(c.dashboard(), /scores/);
  result.trend = [];
  result.score = null;
  await assert.rejects(c.dashboard(), /scores/);
});
