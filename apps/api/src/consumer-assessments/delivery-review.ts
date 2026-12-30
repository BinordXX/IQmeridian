import { combined, sourceIds, sourceLinks, splitSources } from './sources';
import { Prisma } from '@prisma/client';

export const deliverySelect = {
  id: true,
  name: true,
  version: true,
  versionLabel: true,
  domainBlueprint: true,
  isActive: true,
  formStatus: true,
  randomizeItems: true,
  randomizeOptions: true,
  deliveryItemCount: true,
  sections: {
    orderBy: { orderIndex: 'asc' },
    select: {
      id: true,
      title: true,
      domain: true,
      deliveryItemCount: true,
      timeLimitSec: true,
    },
  },
  items: {
    where: { status: 'ACTIVE' },
    select: {
      itemId: true,
      sectionId: true,
      item: {
        select: { status: true, domain: true, formMappings: sourceLinks },
      },
    },
  },
} satisfies Prisma.AssessmentFormSelect;

type Form = Prisma.AssessmentFormGetPayload<{ select: typeof deliverySelect }>;
export function reviewDelivery(form: Form) {
  const issues: string[] = [];
  if (!form.isActive || form.formStatus !== 'PUBLIC')
    issues.push('Publish and activate the form.');
  const sources = sourceIds(form.domainBlueprint);
  if (form.versionLabel === combined) {
    if (
      form.sections.length !== 6 ||
      new Set(form.sections.map((s) => s.domain)).size !== 6 ||
      form.sections.some((s) => s.deliveryItemCount !== 2)
    )
      issues.push('Restore six sections with two questions each.');
    for (const section of form.sections) {
      try {
        splitSources(
          form.items.filter(
            (m) =>
              m.sectionId === section.id &&
              m.item.status === 'ACTIVE' &&
              m.item.domain === section.domain,
          ),
          sources,
        );
      } catch {
        issues.push(
          section.title +
            ' needs active questions from both published sources.',
        );
      }
    }
  }
  const quotas = form.sections.some((section) => section.deliveryItemCount > 0);
  const ids = new Set<string>();
  const counts = new Map(form.sections.map((section) => [section.id, 0]));
  let invalid = 0,
    duplicates = 0;
  for (const mapping of form.items) {
    const { itemId, sectionId, item } = mapping;
    if (ids.has(itemId)) duplicates++;
    ids.add(itemId);
    if (!sectionId || !counts.has(sectionId) || item.status !== 'ACTIVE') {
      invalid++;
      continue;
    }
    counts.set(sectionId, (counts.get(sectionId) ?? 0) + 1);
  }
  if (invalid)
    issues.push(
      invalid + ' active mappings have unavailable items or missing sections.',
    );
  if (duplicates) issues.push('Remove duplicate question mappings.');
  const sections = form.sections.map((section) => {
    const available = counts.get(section.id) ?? 0;
    const requested = quotas ? section.deliveryItemCount || available : null;
    if (requested !== null && requested > available)
      issues.push(
        section.title +
          ' needs ' +
          (requested - available) +
          ' more active questions.',
      );
    return {
      title: section.title,
      domain: section.domain,
      available,
      requested,
      seconds: section.timeLimitSec,
    };
  });
  const available = sections.reduce((sum, s) => sum + s.available, 0);
  const questionCount = quotas
    ? sections.reduce((sum, s) => sum + (s.requested ?? 0), 0)
    : form.deliveryItemCount || available;
  if (!available) issues.push('Assign active questions to a section.');
  if (!quotas && questionCount > available)
    issues.push('The requested question count exceeds the available bank.');
  const populated = sections.filter((s) => s.available);
  const first = populated[0]?.seconds;
  if (populated.some((s) => s.seconds <= 0))
    issues.push('Set a positive time limit for each populated section.');
  const variable =
    form.randomizeItems && populated.some((s) => s.seconds !== first);
  const durationSeconds = variable ? null : (first ?? null);
  return {
    id: form.id,
    sourceIds: sources,
    name: form.name,
    version: form.version,
    questionCount,
    available,
    sections,
    durationSeconds,
    issues,
    randomizeItems: form.randomizeItems,
    randomizeOptions: form.randomizeOptions,
  };
}
