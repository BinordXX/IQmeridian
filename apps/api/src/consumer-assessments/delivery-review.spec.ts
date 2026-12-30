import { reviewDelivery } from './delivery-review';
import { ConsumerAssessmentsService } from './consumer-assessments.service';
import type { PrismaService } from '../prisma/prisma.service';
function example(): Parameters<typeof reviewDelivery>[0] {
  return {
    id: 'f',
    domainBlueprint: null,
    name: 'Reasoning',
    version: 1,
    versionLabel: 'dev-practice-v1',
    isActive: true,
    formStatus: 'PUBLIC',
    deliveryItemCount: 2,
    randomizeItems: false,
    randomizeOptions: true,
    sections: ['a', 'b'].map((id) => ({
      id,
      title: id,
      domain: 'ABSTRACT_REASONING',
      timeLimitSec: 600,
      deliveryItemCount: 1,
    })),
    items: ['a', 'b'].map((id) => ({
      itemId: id,
      sectionId: id,
      item: {
        formMappings: [],
        status: 'ACTIVE',
        domain: 'ABSTRACT_REASONING',
      },
    })),
  };
}
it('uses section quotas and one shared start clock', () => {
  const f = example();
  f.deliveryItemCount = 99;
  expect(reviewDelivery(f)).toMatchObject({
    issues: [],
    durationSeconds: 600,
    questionCount: 2,
  });
  const secondSection = f.sections[1];
  if (!secondSection) throw new Error('Expected a second test section');
  secondSection.timeLimitSec = 900;
  f.randomizeItems = true;
  expect(reviewDelivery(f).durationSeconds).toBeNull();
});
it('reports inactive items, duplicate mappings, missing assignments and shortages', () => {
  const f = example();
  const [first, second] = f.items;
  if (!first || !second) throw new Error('Expected two test items');
  first.item.status = 'RETIRED';
  f.items.push({ ...second, sectionId: null });
  expect(reviewDelivery(f).issues).toHaveLength(3);
});
it('allows a rotating scoring pool with global quotas', () => {
  const f = example();
  f.sections.forEach((s) => (s.deliveryItemCount = 0));
  f.deliveryItemCount = 1;
  expect(reviewDelivery(f)).toMatchObject({ questionCount: 1, issues: [] });
  f.deliveryItemCount = 0;
  expect(reviewDelivery(f).issues).toEqual([]);
});
it('blocks default updates when active items fall short', async () => {
  const f = example();
  f.items.pop();
  const upsert = jest.fn();
  const service = new ConsumerAssessmentsService({
    assessmentForm: { findUnique: () => f },
    consumerAssessmentDefault: { upsert },
  } as unknown as PrismaService);
  await expect(
    service.setDefaultAssessment(
      { assessmentFormId: f.id },
      { id: 'staff', role: 'PLATFORM_ADMIN', email: 'staff@example.invalid' },
    ),
  ).rejects.toThrow();
  expect(upsert).not.toHaveBeenCalled();
});
it('keeps the internal review out of the consumer response', async () => {
  const f = example();
  const service = new ConsumerAssessmentsService({
    assessmentForm: { findUnique: () => f },
    consumerAssessmentDefault: {
      findUnique: () => ({
        isEnabled: true,
        assessmentFormId: 'f',
        assessmentForm: {
          name: 'Reasoning',
          isActive: true,
          formStatus: 'PUBLIC',
        },
      }),
    },
  } as unknown as PrismaService);
  const data = await service.getConsumerDefaultAssessment();
  expect(data.delivery).toEqual({
    questionCount: 2,
    durationSeconds: 600,
    practice: true,
  });
  expect(JSON.stringify(data)).not.toContain('itemId');
  expect(data).not.toHaveProperty('review');
});
