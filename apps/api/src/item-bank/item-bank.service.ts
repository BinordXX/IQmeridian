import { graphicId } from './graphic-storage';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssessmentDomain, ItemStatus, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ItemBankService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async validateGraphics(
    input: { imageUrl?: string; options?: unknown },
    previous?: { stimulus: unknown; options: unknown },
  ) {
    const references = (uri: unknown, options: unknown) =>
      [
        uri,
        ...(Array.isArray(options)
          ? options.map((o: unknown) =>
              o && typeof o === 'object' && 'imageUrl' in o ? o.imageUrl : null,
            )
          : []),
      ]
        .map(graphicId)
        .filter((id): id is string => !!id);
    const existing = previous
      ? references(
          previous.stimulus &&
            typeof previous.stimulus === 'object' &&
            'content' in previous.stimulus
            ? previous.stimulus.content
            : null,
          previous.options,
        )
      : [];
    const ids = [
      ...new Set(
        references(input.imageUrl, input.options).filter(
          (id) => !existing.includes(id),
        ),
      ),
    ];
    if (
      ids.length &&
      (await this.prisma.assessmentGraphic.count({
        where: { id: { in: ids }, archivedAt: null },
      })) !== ids.length
    )
      throw new BadRequestException('Select an available library graphic.');
  }
  private image(input: { imageUrl?: string; imageAlt?: string }) {
    if (input.imageUrl === undefined) return undefined;
    if (input.imageUrl === null) return Prisma.DbNull;
    if (!input.imageAlt?.trim())
      throw new BadRequestException('Provide a description for the image.');
    return {
      kind: 'image',
      content: input.imageUrl,
      altText: input.imageAlt.trim(),
    };
  }
  async createItem(
    input: {
      domain: AssessmentDomain;
      prompt: string;
      itemType: string;
      options?: unknown;
      correctAnswer?: unknown;
      difficulty?: string;
      itemRationale?: string;
      imageUrl?: string;
      imageAlt?: string;
    },
    actorUserId: string,
  ) {
    await this.validateGraphics(input);
    const item = await this.prisma.item.create({
      data: {
        domain: input.domain,
        prompt: input.prompt,
        itemType: input.itemType,
        options: this.toOptionalJsonValue(input.options),
        correctAnswer: this.toOptionalJsonValue(input.correctAnswer),
        difficulty: input.difficulty,
        itemRationale: input.itemRationale,
        stimulus: this.image(input),

        status: ItemStatus.DRAFT,
      },
    });

    await this.auditService.record({
      action: 'ITEM_CREATED',
      userId: actorUserId,
      entityType: 'Item',
      entityId: item.id,
      metadata: {
        domain: item.domain,
        itemType: item.itemType,
        difficulty: item.difficulty,
        status: item.status,
        version: item.version,
      },
    });

    return item;
  }

  async getItem(id: string) {
    const item = await this.prisma.item.findUnique({
      where: { id },
      include: {
        formMappings: {
          include: {
            form: true,
            section: true,
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    return item;
  }

  async updateDraftItem(
    id: string,
    input: {
      prompt?: string;
      itemType?: string;
      options?: unknown;
      correctAnswer?: unknown;
      difficulty?: string;
      itemRationale?: string;
      imageUrl?: string;
      imageAlt?: string;
    },
    actorUserId: string,
  ) {
    const existingItem = await this.getItem(id);

    if (existingItem.sourceAssignmentId)
      throw new BadRequestException(
        'Edit assigned questions through the research workflow.',
      );
    if (existingItem.status !== ItemStatus.DRAFT) {
      throw new BadRequestException('Only draft items can be edited');
    }

    await this.validateGraphics(input, existingItem);
    const item = await this.prisma.item.update({
      where: { id, status: ItemStatus.DRAFT, sourceAssignmentId: null },
      data: {
        prompt: input.prompt,
        itemType: input.itemType,
        options: this.toOptionalJsonValue(input.options),
        correctAnswer: this.toOptionalJsonValue(input.correctAnswer),
        difficulty: input.difficulty,
        itemRationale: input.itemRationale,
        stimulus: this.image(input),
      },
    });

    await this.auditService.record({
      action: 'ITEM_DRAFT_UPDATED',
      userId: actorUserId,
      entityType: 'Item',
      entityId: item.id,
      metadata: {
        domain: item.domain,
        itemType: item.itemType,
        difficulty: item.difficulty,
        status: item.status,
        version: item.version,
      },
    });

    return item;
  }

  async activateItem(id: string, actorUserId: string) {
    const draft = await this.getItem(id);
    if (draft.sourceAssignmentId || draft.status !== ItemStatus.DRAFT)
      throw new BadRequestException(
        'Only independent drafts can be activated here.',
      );
    const item = await this.prisma.item.update({
      where: { id, status: ItemStatus.DRAFT, sourceAssignmentId: null },
      data: { status: ItemStatus.ACTIVE },
    });

    await this.auditService.record({
      action: 'ITEM_ACTIVATED',
      userId: actorUserId,
      entityType: 'Item',
      entityId: item.id,
      metadata: {
        domain: item.domain,
        itemType: item.itemType,
        difficulty: item.difficulty,
        status: item.status,
        version: item.version,
      },
    });

    return item;
  }

  async retireItem(id: string, actorUserId: string) {
    const existing = await this.getItem(id);
    if (existing.formMappings.some((m) => m.status === 'ACTIVE'))
      throw new BadRequestException(
        'Remove active form mappings before retiring this question.',
      );
    const item = await this.prisma.item.update({
      where: { id, formMappings: { none: { status: 'ACTIVE' } } },
      data: { status: ItemStatus.RETIRED },
    });

    await this.auditService.record({
      action: 'ITEM_RETIRED',
      userId: actorUserId,
      entityType: 'Item',
      entityId: item.id,
      metadata: {
        domain: item.domain,
        itemType: item.itemType,
        difficulty: item.difficulty,
        status: item.status,
        version: item.version,
      },
    });

    return item;
  }

  async listItems(filters: {
    domain?: AssessmentDomain;
    status?: ItemStatus;
    formId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 25, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.ItemWhereInput = {
      prompt: filters.search?.trim()
        ? { contains: filters.search.trim(), mode: 'insensitive' }
        : undefined,
      domain: filters.domain,
      status: filters.status,
      formMappings: filters.formId
        ? {
            some: {
              formId: filters.formId,
            },
          }
        : undefined,
    };

    const [total, data] = await this.prisma.$transaction([
      this.prisma.item.count({ where }),
      this.prisma.item.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: limit,
        include: {
          formMappings: {
            include: {
              form: true,
              section: true,
            },
          },
        },
      }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        pageCount: Math.ceil(total / limit),
      },
    };
  }

  private toOptionalJsonValue(
    value: unknown,
  ): Prisma.InputJsonValue | undefined {
    if (value === undefined) {
      return undefined;
    }

    try {
      return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
    } catch {
      throw new BadRequestException('Value must be JSON-serialisable');
    }
  }
}
