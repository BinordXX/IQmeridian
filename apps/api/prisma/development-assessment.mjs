// Run from apps/api after building NestJS. The normal project seed is separate.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { PrismaService } from '../dist/prisma/prisma.service.js';
import { AuditService } from '../dist/audit/audit.service.js';
import { AssessmentsService } from '../dist/assessments/assessments.service.js';
import { ItemBankService } from '../dist/item-bank/item-bank.service.js';
import { ConsumerAssessmentsService } from '../dist/consumer-assessments/consumer-assessments.service.js';
import {
  bank,
  duration,
  formName,
  itemInput,
  perSection,
  version,
} from './practice-bank.mjs';

const actorId = 'dev-practice-publisher-v1';
const fixtureEmail = 'practice-publisher@example.invalid';
const total = perSection * bank.length;

export function checkTarget(connectionString, mode) {
  const url = new URL(connectionString);
  if (
    ![undefined, 'development', 'test'].includes(mode) ||
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost'].includes(url.hostname) ||
    !['/iqmeridian', '/iqmeridian_practice_test'].includes(url.pathname) ||
    (url.pathname === '/iqmeridian' && (url.port || '5432') !== '5432') ||
    [...url.searchParams].some(([k, v]) => k !== 'schema' || v !== 'public')
  ) {
    throw new Error('Refusing a non-development database target.');
  }
}

async function verify(tx, formId) {
  const consumer = new ConsumerAssessmentsService(tx);
  const published = await consumer.getConsumerDefaultAssessment();
  assert.equal(published.assessmentFormId, formId);
  const form = await tx.assessmentForm.findUniqueOrThrow({
    where: { id: formId },
    include: { sections: true, items: { include: { item: true } } },
  });
  assert.equal(form.versionLabel, version);
  assert.equal(form.name, formName);
  assert.equal(form.deliveryItemCount, total);
  assert.equal(form.sections.length, bank.length);
  assert.equal(form.items.length, total);
  for (const group of bank) {
    const section = form.sections.find((s) => s.domain === group.domain);
    assert.equal(section?.timeLimitSec, duration);
    assert.equal(section.deliveryItemCount, perSection);
    const mappings = form.items
      .filter((m) => m.sectionId === section.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    assert.equal(mappings.length, perSection);
    for (const [i, m] of mappings.entries()) {
      const expected = itemInput(group, i);
      assert.equal(m.status, 'ACTIVE');
      assert.equal(m.item.status, 'ACTIVE');
      assert.equal(m.item.domain, group.domain);
      assert.ok(
        m.item.prompt === expected.prompt &&
          m.item.correctAnswer === expected.correctAnswer &&
          m.item.options.length === 4 &&
          expected.options.every(
            (opt, j) =>
              m.item.options[j].optionId === opt.optionId &&
              m.item.options[j].text === opt.text,
          ),
        'Practice content differs. Leaving existing data untouched.',
      );
    }
  }
}

export async function install(prisma) {
  checkTarget(process.env.DATABASE_URL, process.env.NODE_ENV);
  return prisma.$transaction(
    async (tx) => {
      const [{ database }] =
        await tx.$queryRaw`SELECT current_database() AS database`;
      assert.equal('/' + database, new URL(process.env.DATABASE_URL).pathname);
      const consumer = new ConsumerAssessmentsService(tx);
      const current = await consumer.getInternalDefaultAssessment();
      if (current.isConfigured) {
        if (
          current.assessmentForm?.versionLabel !== version ||
          !current.isEnabled
        )
          throw new Error('An existing consumer default is protected.');
        await verify(tx, current.assessmentFormId);
        return 'Verified existing practice default. No changes.';
      }
      if (
        await tx.assessmentForm.count({
          where: { OR: [{ versionLabel: version }, { name: formName }] },
        })
      )
        throw new Error(
          'A practice form already exists. Review it in administration.',
        );
      // A disabled attribution record keeps automated audit events separate from
      // human administrators. It has no password, auth account or session.
      const actor = await tx.user.create({
        data: {
          id: actorId,
          name: 'Development fixture publisher',
          email: fixtureEmail,
          role: 'PLATFORM_ADMIN',
          status: 'DISABLED',
        },
      });
      const audit = new AuditService(tx);
      const forms = new AssessmentsService(tx, audit);
      const items = new ItemBankService(tx, audit);
      const form = await forms.createForm(
        {
          name: formName,
          versionLabel: version,
          deliveryItemCount: total,
          targetBankItemCount: bank.reduce((n, s) => n + s.questions.length, 0),
          randomizeItems: false,
          randomizeOptions: false,
          sections: bank.map((g, index) => ({
            title: g.title,
            domain: g.domain,
            type: g.type,
            orderIndex: index + 1,
            timeLimitSec: duration,
            targetBankItemCount: g.questions.length,
            deliveryItemCount: perSection,
          })),
        },
        actor.id,
      );
      let orderIndex = 0;
      for (const group of bank) {
        const section = form.sections.find(
          (row) => row.domain === group.domain,
        );
        for (const i of group.questions.keys()) {
          const item = await items.createItem(itemInput(group, i), actor.id);
          if (i >= perSection) continue;
          await items.activateItem(item.id, actor.id);
          await forms.attachItemToForm(
            {
              formId: form.id,
              sectionId: section.id,
              itemId: item.id,
              orderIndex: ++orderIndex,
            },
            actor.id,
          );
        }
      }
      await forms.updateFormPublicationStatus(form.id, 'PUBLIC', actor.id);
      await consumer.setDefaultAssessment({ assessmentFormId: form.id }, actor);
      await audit.record({
        action: 'DEVELOPMENT_PRACTICE_DEFAULT_CONFIGURED',
        userId: actor.id,
        entityType: 'AssessmentForm',
        entityId: form.id,
        metadata: { version, deliveryItemCount: total },
      });
      await verify(tx, form.id);
      return 'Published and verified the local practice default.';
    },
    { isolationLevel: 'Serializable', timeout: 45000 },
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  let prisma;
  try {
    checkTarget(process.env.DATABASE_URL, process.env.NODE_ENV);
    prisma = new PrismaService();
    if (process.argv[2] === '--apply') console.log(await install(prisma));
    else {
      const state = await new ConsumerAssessmentsService(
        prisma,
      ).getInternalDefaultAssessment();
      console.log({
        configured: state.isConfigured,
        practice: state.assessmentForm?.versionLabel === version,
        deliveryItems: total,
        seconds: duration,
      });
    }
  } catch (error) {
    console.error(
      'Practice setup failed. No existing default was replaced.',
      error.code ?? error.name,
    );
    process.exitCode = 1;
  } finally {
    await prisma?.$disconnect();
  }
}
