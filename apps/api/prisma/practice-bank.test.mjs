import assert from 'node:assert/strict';
import test from 'node:test';
import { bank, itemInput, perSection, duration } from './practice-bank.mjs';
import { checkTarget } from './development-assessment.mjs';

test('development bank has two balanced sections and unique prompts', () => {
  assert.deepEqual(
    bank.map((group) => group.domain),
    ['ABSTRACT_REASONING', 'NUMERICAL_REASONING'],
  );
  assert.equal(duration, 600);
  assert.equal(perSection, 6);
  const prompts = new Set();
  for (const group of bank) {
    assert.equal(group.questions.length, 8);
    for (const i of group.questions.keys()) {
      const item = itemInput(group, i);
      assert.equal(item.options.length, 4);
      assert.equal(
        item.options.filter((o) => o.optionId === item.correctAnswer).length,
        1,
      );
      assert.equal(prompts.has(item.prompt), false);
      prompts.add(item.prompt);
    }
  }
  assert.equal(prompts.size, 16);
});

test('the keyed choices match the reasoning patterns and numerical solutions', () => {
  const expected = [
    [
      'Right',
      'EFFFFF',
      'KCART',
      'Square',
      '8512',
      'OFF, ON, OFF, ON',
      'Bottom left',
      'ABBC',
    ],
    [
      18 * 3 + 11,
      (15 / 6) * 10,
      (8000 * 0.85).toLocaleString('en-US'),
      (64 * 5) / 8,
      26 * 5 - 19 - 24 - 28 - 31 + ' minutes',
      (87 - 42) / (9 - 4),
      36 + 13,
      Math.ceil(137 / 12),
    ],
  ];
  bank.forEach((group, d) =>
    group.questions.forEach((_, i) => {
      const item = itemInput(group, i);
      assert.equal(
        item.options.find((o) => o.optionId === item.correctAnswer).text,
        String(expected[d][i]),
      );
    }),
  );
});

test('publication refuses nonlocal, production and redirected database targets', () => {
  const dev = 'postgresql://127.0.0.1:5432/iqmeridian';
  assert.doesNotThrow(() => checkTarget(dev, 'development'));
  for (const mode of ['production', 'staging'])
    assert.throws(() => checkTarget(dev, mode));
  for (const address of [
    'postgresql://other.invalid/iqmeridian',
    'postgresql://localhost:9999/iqmeridian',
    'postgresql://localhost/live',
    dev + '?host=other.invalid',
  ]) {
    assert.throws(() => checkTarget(address, 'development'));
  }
});

test('practice shares one deadline without changing ordinary section budgets', async () => {
  const { PsychometricScoringRequestBuilderService } =
    await import('../dist/psychometrics/psychometric-scoring-request-builder.service.js');
  for (const practice of [true, false]) {
    const sections = bank.map((g) => ({
      id: g.type,
      domain: g.domain,
      timeLimitSec: duration,
    }));
    const form = {
      id: 'test',
      version: 1,
      name: 'Test',
      versionLabel: practice ? 'dev-practice-v1' : 'standard',
      sections,
      items: bank.map((g, i) => ({
        orderIndex: i,
        status: 'ACTIVE',
        sectionId: g.type,
        item: {
          ...itemInput(g, 0),
          id: g.type,
          version: 1,
          psychometricMetrics: [],
        },
      })),
    };
    const session = {
      id: 'test',
      currentSectionId: sections[0].id,
      assessmentForm: form,
      selectedItems: form.items,
      responses: [],
      completedAt: new Date(),
    };
    const builder = new PsychometricScoringRequestBuilderService({
      session: { findUnique: async () => session },
    });
    const { assessment } = await builder.buildForSession('test');
    assert.equal(
      assessment.expectedDurationSeconds,
      practice ? duration : duration * 2,
    );
    for (const domain of assessment.domains)
      assert.equal(domain.expectedDurationSeconds, practice ? null : duration);
  }
});
