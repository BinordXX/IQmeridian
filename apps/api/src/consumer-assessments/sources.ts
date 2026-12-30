import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

export const combined = 'practice-six-ab-v1';
export function isPractice(label?: string | null) {
  return label === 'dev-practice-v1' || !!label?.startsWith('practice-six-');
}
export function sourceIds(value: Prisma.JsonValue | undefined) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !Array.isArray(value.sources)
  )
    return [];
  return value.sources.filter((id): id is string => typeof id === 'string');
}
export const sourceLinks = {
  where: {
    status: 'ACTIVE',
    sectionId: { not: null },
    form: { isActive: true, formStatus: 'PUBLIC' },
  },
  select: { formId: true, section: { select: { domain: true } } },
} satisfies Prisma.FormItemMappingFindManyArgs;

export function splitSources<
  T extends {
    item: {
      domain: string;
      formMappings: { formId: string; section: { domain: string } | null }[];
    };
  },
>(rows: T[], ids: string[]) {
  if (ids.length !== 2 || new Set(ids).size !== 2)
    throw new BadRequestException('Two distinct source forms are required.');
  const pools = ids.map((id) =>
    rows.filter((row) =>
      row.item.formMappings.some(
        (link) =>
          link.formId === id && link.section?.domain === row.item.domain,
      ),
    ),
  );
  if (
    pools.some((pool) => !pool.length) ||
    pools[0]?.some((row) => pools[1]?.includes(row))
  )
    throw new BadRequestException(
      'Each source needs distinct active questions in every section.',
    );
  return pools;
}
