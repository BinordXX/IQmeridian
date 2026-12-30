import test from 'node:test';
import assert from 'node:assert/strict';
import {
  domains,
  draft,
  editable,
  payload,
  makeForm,
  ready,
} from '../src/assessment/authoring.ts';
process.env.EXPO_PUBLIC_API_URL = 'https://api.invalid';
const { createClient } = await import('../src/auth/client.ts');
test('six domains use the shared deadline, quotas and practice label', () => {
  const f = makeForm('Reasoning', '2', '10');
  assert.equal(f.deliveryItemCount, 12);
  assert.deepEqual(
    f.sections.map((s) => s.domain),
    domains
  );
  assert.ok(
    f.sections.every((s) => s.timeLimitSec === 600 && s.deliveryItemCount === 2)
  );
  assert.match(f.versionLabel, /^practice-six-/);
  assert.throws(() => makeForm('Name', '0', '1'));
  const sections = f.sections.map((s) => ({ ...s, id: s.type }));
  const items = sections.flatMap((s) =>
    [1, 2].map(() => ({
      status: 'ACTIVE',
      sectionId: s.id,
      item: { status: 'ACTIVE', domain: s.domain },
    }))
  );
  assert.equal(ready({ ...f, sections, items }), true);
  items[0].item.domain = 'SPATIAL_REASONING';
  assert.equal(ready({ ...f, sections, items }), false);
});
test('answer keys, distinct options, image descriptions and safe links', () => {
  const d = draft();
  d.prompt = 'Choose the largest number.';
  d.options.forEach((o, i) => (o.text = String(i)));
  assert.throws(() => payload(d), /correct answer/);
  d.correctAnswer = 'D';
  d.imageUrl = 'http://example.invalid/image.png';
  assert.throws(() => payload(d), /HTTPS/);
  d.imageUrl = 'https://example.invalid/image.png';
  assert.throws(() => payload(d), /Describe/);
  d.imageAlt = 'Four numbers';
  const q = payload(d);
  assert.equal(editable(q), true);
  assert.equal(q.correctAnswer, 'D');
  d.options[1].text = '0';
  assert.throws(() => payload(d), /distinct/);
});
for (const role of [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'EMPLOYER_ADMIN',
  'CONSUMER',
  'RESEARCHER',
]) {
  test(role + ' authoring transport and restrictions', async (t) => {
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
      calls.push(init.method);
      return Response.json({ ok: true });
    });
    const client = createClient();
    await client.login('', '');
    if (role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN') {
      await client.author('/item-bank');
      for (const path of [
        '/item-bank',
        '/item-bank/x',
        '/item-bank/x/activate',
        '/item-bank/x/retire',
        '/assessments/forms/f/publication',
        '/assessments/forms/f/items',
        '/assessments/forms/form-items/m/status',
        '/assessments/forms/items/x/review/approve',
      ])
        await client.author(path, {});
      assert.deepEqual(calls, [
        'GET',
        'POST',
        'PATCH',
        'POST',
        'POST',
        'PATCH',
        'POST',
        'PATCH',
        'POST',
      ]);
    } else {
      await assert.rejects(client.author('/item-bank'), { status: 403 });
      assert.deepEqual(calls, []);
    }
  });
}

test('managed diagrams and illustrated answers survive draft edits', () => {
  const url = 'graphic:ca640bca-0003-4114-831b-8491c394de5d';
  const input = draft();
  input.prompt = 'Which tile fits?';
  input.correctAnswer = 'C';
  input.imageUrl = url;
  input.imageAlt = 'Matrix with one gap';
  input.options.forEach((o, i) => {
    o.text = 'Tile ' + i;
    o.imageUrl = url;
  });
  const result = payload(input);
  assert.equal(result.options[1].imageUrl, url);
  assert.equal(result.imageUrl, url);
  input.imageUrl = 'graphic:invalid';
  assert.throws(() => payload(input));
});
test('multipart upload lets fetch set the boundary and retains authorization', async (t) => {
  const { request } = await import('../src/auth/client.ts');
  const form = new FormData();
  form.append('name', 'Matrix');
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer access');
    assert.equal(init.headers['Content-Type'], undefined);
    assert.equal(init.body, form);
    return Response.json({ ok: true });
  });
  await request('/item-bank/graphics/upload', form, 'access');
});
