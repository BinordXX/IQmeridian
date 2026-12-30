import { SessionsService } from '../dist/sessions/sessions.service.js';
import { PsychometricScoringRequestBuilderService } from '../dist/psychometrics/psychometric-scoring-request-builder.service.js';
async function verifyDraws(tx, rows, sources) {
  // The preview is already inside a transaction. Route nested batch writes to it.
  const sessions = new SessionsService({
    session: tx.session,
    sessionItem: tx.sessionItem,
    assessmentForm: tx.assessmentForm,
    $transaction: (batch) => Promise.all(batch),
  });
  const builder = new PsychometricScoringRequestBuilderService(tx);
  const pools = await Promise.all(
    sources.map(
      async (formId) =>
        new Set(
          (await tx.formItemMapping.findMany({ where: { formId } })).map(
            (m) => m.itemId,
          ),
        ),
    ),
  );
  for (const f of rows) {
    const draws = new Set();
    for (let n = 0; n < 3; n++) {
      const session = await tx.session.create({
        data: {
          assessmentFormId: f.id,
          assessmentFormVersionLabel:
            labels[sources.includes(f.id) ? sources.indexOf(f.id) : 2],
          completedAt: new Date(),
          status: 'COMPLETED',
        },
      });
      const selected = await sessions.ensureSessionItemsSelected(session);
      const ids = selected.map((i) => i.itemId);
      assert.equal(new Set(ids).size, 12);
      assert.deepEqual(
        (await sessions.ensureSessionItemsSelected(session)).map(
          (i) => i.itemId,
        ),
        ids,
      );
      for (const [, , domain] of domains) {
        const group = selected.filter((i) => i.section.domain === domain);
        assert.equal(group.length, 2);
        if (!sources.includes(f.id))
          for (const pool of pools)
            assert.equal(group.filter((i) => pool.has(i.itemId)).length, 1);
      }
      await tx.session.update({
        where: { id: session.id },
        data: { currentSectionId: selected[0].sectionId },
      });
      const { assessment } = await builder.buildForSession(session.id);
      assert.equal(assessment.totalPresentedItems, 12);
      assert.equal(assessment.domains.length, 6);
      assert.equal(assessment.expectedDurationSeconds, 600);
      draws.add(ids.sort().join(','));
    }
    assert.ok(draws.size > 1);
  }
}
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { PrismaService } from '../dist/prisma/prisma.service.js';
import { AuditService } from '../dist/audit/audit.service.js';
import { AssessmentsService } from '../dist/assessments/assessments.service.js';
import { ItemBankService } from '../dist/item-bank/item-bank.service.js';
import { ConsumerAssessmentsService } from '../dist/consumer-assessments/consumer-assessments.service.js';
import { checkTarget } from './development-assessment.mjs';
import { makeBank, labels, domains } from './reasoning-bank.mjs';

export async function installReasoning(db, commit = false) {
  checkTarget(process.env.DATABASE_URL, process.env.NODE_ENV);
  const banks = await Promise.all([makeBank(0), makeBank(1)]);
  const preview = new Error('Preview only');
  try {
    await db.$transaction(
      async (tx) => {
        const [{ database }] =
          await tx.$queryRaw`SELECT current_database() AS database`;
        assert.equal(
          '/' + database,
          new URL(process.env.DATABASE_URL).pathname,
        );
        const actor = await tx.user.findUniqueOrThrow({
          where: { id: 'dev-practice-publisher-v1' },
        });
        assert.equal(actor.status, 'DISABLED');
        assert.equal(actor.passwordHash, null);
        const audit = new AuditService(tx),
          forms = new AssessmentsService(tx, audit),
          items = new ItemBankService(tx, audit),
          defaults = new ConsumerAssessmentsService(tx);
        const existing = await tx.assessmentForm.findMany({
          where: { versionLabel: { in: labels } },
        });
        if (existing.length) {
          assert.equal(existing.length, 3);
          assert.equal(new Set(existing.map((f) => f.versionLabel)).size, 3);
          if (!commit) {
            const summary = await defaults.getInternalDefaultAssessment(true);
            const rows = labels.map((label) =>
              summary.review.forms.find(
                (f) =>
                  f.id ===
                  existing.find((row) => row.versionLabel === label).id,
              ),
            );
            for (const f of rows) {
              assert.deepEqual(f.issues, []);
              assert.equal(f.questionCount, 12);
              assert.equal(f.sections.length, 6);
            }
            await verifyDraws(
              tx,
              rows,
              rows.slice(0, 2).map((f) => f.id),
            );
            throw preview;
          }
          console.log('Existing six-section configuration preserved.');
          return;
        }
        const previous = await defaults.getInternalDefaultAssessment();
        assert.ok(
          previous.isEnabled &&
            previous.assessmentForm?.versionLabel === 'dev-practice-v1',
          'Only the original local practice default may be replaced.',
        );
        const sources = [],
          all = [];
        for (let n = 0; n < 3; n++) {
          const dual = n === 2;
          const form = await forms.createForm(
            {
              name: ['Reasoning A', 'Reasoning B', 'Reasoning A + B'][n],
              versionLabel: labels[n],
              deliveryItemCount: 12,
              targetBankItemCount: dual ? 36 : 18,
              randomizeItems: true,
              randomizeOptions: false,
              sections: domains.map(([type, title, domain], index) => ({
                type,
                title,
                domain,
                orderIndex: index + 1,
                timeLimitSec: 600,
                targetBankItemCount: dual ? 6 : 3,
                deliveryItemCount: 2,
              })),
            },
            actor.id,
          );
          if (!dual) sources.push(form.id);
          else
            await tx.assessmentForm.update({
              where: { id: form.id },
              data: { domainBlueprint: { sources } },
            });
          let orderIndex = 0;
          for (const section of form.sections) {
            let group = [];
            if (dual)
              group = all.filter((item) => item.domain === section.domain);
            else {
              for (const data of banks[n].find(
                (b) => b.domain === section.domain,
              ).items) {
                const item = await items.createItem(data, actor.id);
                if (data.stimulus)
                  await tx.item.update({
                    where: { id: item.id },
                    data: { stimulus: data.stimulus },
                  });
                await items.activateItem(item.id, actor.id);
                group.push(item);
                all.push(item);
              }
            }
            assert.equal(group.length, dual ? 6 : 3);
            for (const item of group)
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
          await forms.updateFormPublicationStatus(form.id, 'PUBLIC', actor.id);
          if (dual) {
            await defaults.setDefaultAssessment(
              { assessmentFormId: form.id },
              actor,
            );
            await audit.record({
              action: 'CONSUMER_REASONING_POOL_CREATED',
              userId: actor.id,
              entityType: 'AssessmentForm',
              entityId: form.id,
              metadata: { sources, previous: previous.assessmentFormId },
            });
          }
        }
        const summary = await defaults.getInternalDefaultAssessment(true);
        const rows = summary.review.forms.filter(
          (f) => sources.includes(f.id) || f.id === summary.assessmentFormId,
        );
        assert.equal(rows.length, 3);
        for (const f of rows) {
          assert.deepEqual(f.issues, []);
          assert.equal(f.sections.length, 6);
          assert.equal(f.questionCount, 12);
        }
        if (!commit) {
          await verifyDraws(tx, rows, sources);
          throw preview;
        }
      },
      { isolationLevel: 'Serializable', timeout: 90000 },
    );
  } catch (e) {
    if (e !== preview) throw e;
    console.log(
      'Validated both banks and combined delivery without persisting changes.',
    );
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkTarget(process.env.DATABASE_URL, process.env.NODE_ENV);
  const db = new PrismaService();
  try {
    await installReasoning(db, process.argv.includes('--apply'));
  } finally {
    await db.$disconnect();
  }
}
