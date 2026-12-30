import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fields,
  changes,
  publicDetails,
  photoUrl,
  preferences,
  sessions,
  passwordBody,
  confirmed,
} from '../src/auth/account.ts';
process.env.EXPO_PUBLIC_API_URL = 'https://api.invalid';
const { createClient } = await import('../src/auth/client.ts');
const empty = Object.fromEntries(Object.keys(fields).map((k) => [k, null]));
test('public edits omit personal data, clear removed fields and preserve privacy flags', () => {
  const profile = {
    ...empty,
    bio: 'Hello',
    email: 'private',
    publicProfileEnabled: true,
  };
  const data = publicDetails({
    profile,
    leaderboard: {
      optIn: false,
      eligible: true,
      rank: null,
      publicProfileVisible: false,
    },
  });
  assert.equal(data.visible, false);
  assert.equal(data.enabled, true);
  assert.equal('email' in data.details, false);
  assert.deepEqual(
    changes({ ...data.details, bio: '', location: ' Lagos ' }, data.details),
    { bio: null, location: 'Lagos' }
  );
  assert.throws(() =>
    changes({ ...data.details, profileSlug: 'bad user' }, data.details)
  );
  assert.throws(() => publicDetails({ profile, leaderboard: {} }));
});
test('photo links require trusted URL structure and uploaded assets use the web origin', () => {
  assert.equal(
    photoUrl('/uploads/leaderboard-profiles/a.png', 'https://web.invalid'),
    'https://web.invalid/uploads/leaderboard-profiles/a.png'
  );
  for (const url of [
    'file:///local',
    'http://host/a',
    'https://secret@host/a',
    '//evil.test',
    '/uploads/leaderboard-profiles/../a',
  ])
    assert.equal(photoUrl(url, 'https://web.invalid'), undefined);
});
test('expired and revoked sessions are excluded and security inputs fail closed', () => {
  const row = {
    id: 'id',
    isCurrent: true,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 360000).toISOString(),
    status: 'ACTIVE',
  };
  assert.equal(
    sessions({
      items: [
        row,
        { ...row, status: 'REVOKED' },
        { ...row, expiresAt: '2000-01-01' },
      ],
    }).length,
    1
  );
  assert.throws(() => preferences({ securityAlerts: 'true' }));
  assert.throws(() => confirmed({}));
  assert.throws(() => passwordBody('a', 'b', 'b'));
  assert.throws(() => passwordBody('a', 'x'.repeat(12), 'y'.repeat(12)));
});
function mock(t, role = 'CONSUMER') {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/auth/login'))
      return Response.json({
        user: {
          id: 'one',
          name: null,
          email: 'user@example.invalid',
          role,
          status: 'ACTIVE',
        },
        accessToken: 'access',
        refreshToken: 'refresh',
        accessTokenExpiresAt: new Date(Date.now() + 600000).toISOString(),
        refreshTokenExpiresAt: new Date(Date.now() + 1200000).toISOString(),
      });
    assert.equal(init.headers.Authorization, 'Bearer access');
    calls.push([new URL(url).pathname, init.method]);
    if (url.endsWith('/change-password'))
      return Response.json(
        { message: 'Current password is incorrect.' },
        { status: 401 }
      );
    return Response.json({ status: 'ok' });
  });
  return calls;
}
test('account methods match NestJS and incorrect password does not replay or refresh', async (t) => {
  const calls = mock(t);
  const c = createClient();
  await c.login('', '');
  for (const path of [
    '/leaderboard/me',
    '/leaderboard/me/profile',
    '/account/notification-preferences',
    '/account/sessions/x/revoke',
  ])
    await c.account(path, {});
  await c.account('/account/sessions');
  await c.account('/account/sessions/revoke-others', {});
  await assert.rejects(c.account('change-password', {}), /incorrect/);
  assert.deepEqual(calls, [
    ['/leaderboard/me', 'PATCH'],
    ['/leaderboard/me/profile', 'PATCH'],
    ['/account/notification-preferences', 'PATCH'],
    ['/account/sessions/x/revoke', 'PATCH'],
    ['/account/sessions', 'GET'],
    ['/account/sessions/revoke-others', 'POST'],
    ['/auth/change-password', 'POST'],
  ]);
});
test('non-consumers cannot use the consumer settings client', async (t) => {
  const calls = mock(t, 'CANDIDATE');
  const c = createClient();
  await c.login('', '');
  await assert.rejects(c.account('/leaderboard/me/profile'), { status: 403 });
  assert.deepEqual(calls, []);
});

for (const role of [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'CONSUMER',
  'RESEARCHER',
]) {
  test('public assessment controls for ' + role, async (t) => {
    const calls = mock(t, role),
      c = createClient();
    await c.login('', '');
    if (role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN') {
      await c.adminDefault();
      await c.adminDefault('combined');
      const path = '/internal/consumer-assessment/default';
      assert.deepEqual(calls, [
        [path, 'GET'],
        [path, 'PATCH'],
      ]);
    } else {
      await assert.rejects(c.adminDefault('combined'), /Administrator/);
      assert.deepEqual(calls, []);
    }
  });
}

test('admin checkboxes resolve exact source sets and exclude unsupported combinations', async () => {
  const { sourceKeys, resolveSelection } =
    await import('../src/components/form-selection.ts');
  const forms = ['a', 'b', 'legacy', 'pool'].map((id) => ({
    id,
    sourceIds: id === 'pool' ? ['a', 'b'] : [],
    issues: [],
  }));
  assert.deepEqual(sourceKeys(forms[3]), ['a', 'b']);
  assert.equal(resolveSelection(forms, ['b', 'a']).id, 'pool');
  assert.equal(resolveSelection(forms, ['b']).id, 'b');
  for (const ids of [[], ['a', 'legacy'], ['a', 'a'], ['pool']])
    assert.equal(resolveSelection(forms, ids), undefined);
});
test('administrator self-service excludes consumer leaderboard operations', async (t) => {
  const calls = mock(t, 'SUPER_ADMIN');
  const c = createClient();
  await c.login('', '');
  await c.account('/account/profile');
  await c.account('/account/sessions/device-1/revoke', {});
  await assert.rejects(c.account('/leaderboard/me/profile'), { status: 403 });
  assert.deepEqual(calls, [
    ['/account/profile', 'GET'],
    ['/account/sessions/device-1/revoke', 'PATCH'],
  ]);
});
