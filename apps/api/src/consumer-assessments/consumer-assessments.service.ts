import { isPractice } from './sources';
import { deliverySelect, reviewDelivery } from './delivery-review';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { SetConsumerAssessmentDefaultDto } from './dto/set-consumer-assessment-default.dto';
import { AssessmentFormStatus } from '@prisma/client';

const CONSUMER_DEFAULT_ASSESSMENT_KEY = 'CONSUMER_DEFAULT_ASSESSMENT';

type RequestUser = {
  id: string;
  email: string;
  role: string;
};

const assessmentFormSelect = {
  id: true,
  name: true,
  version: true,
  versionLabel: true,
  isActive: true,
  formStatus: true,
  deliveryItemCount: true,
  randomizeItems: true,
  randomizeOptions: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class ConsumerAssessmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getInternalDefaultAssessment(includeReview = false) {
    const setting = await this.prisma.consumerAssessmentDefault.findUnique({
      where: {
        key: CONSUMER_DEFAULT_ASSESSMENT_KEY,
      },
      include: {
        assessmentForm: {
          select: assessmentFormSelect,
        },
      },
    });

    const review = includeReview ? await this.reviewForms() : undefined;
    return {
      ...(review ? { review } : {}),
      key: CONSUMER_DEFAULT_ASSESSMENT_KEY,
      isConfigured: Boolean(setting),
      isEnabled: setting?.isEnabled ?? false,
      assessmentFormId: setting?.assessmentFormId ?? null,
      assessmentForm: setting?.assessmentForm ?? null,
      updatedByUserId: setting?.updatedByUserId ?? null,
      updatedAt: setting?.updatedAt ?? null,
    };
  }

  private async reviewForms() {
    const [forms, inventory] = await Promise.all([
      this.prisma.assessmentForm.findMany({
        select: deliverySelect,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.item.groupBy({
        by: ['domain', 'status'],
        _count: { _all: true },
        orderBy: [{ domain: 'asc' }, { status: 'asc' }],
      }),
    ]);
    return {
      forms: forms.map(reviewDelivery),
      inventory: inventory.map((row) => ({
        domain: row.domain,
        status: row.status,
        count: row._count._all,
      })),
    };
  }
  async getConsumerDefaultAssessment() {
    const setting = await this.prisma.consumerAssessmentDefault.findUnique({
      where: {
        key: CONSUMER_DEFAULT_ASSESSMENT_KEY,
      },
      include: {
        assessmentForm: {
          select: assessmentFormSelect,
        },
      },
    });

    if (!setting?.isEnabled || !setting.assessmentForm) {
      throw new NotFoundException(
        'No consumer assessment is currently available.',
      );
    }

    if (
      !setting.assessmentForm.isActive ||
      setting.assessmentForm.formStatus !== AssessmentFormStatus.PUBLIC
    ) {
      throw new BadRequestException(
        'The consumer assessment form is not currently public.',
      );
    }

    const form = await this.prisma.assessmentForm.findUnique({
      where: { id: setting.assessmentFormId },
      select: deliverySelect,
    });
    if (!form) throw new NotFoundException('No test available.');
    const review = reviewDelivery(form);
    if (review.issues.length) throw new NotFoundException('No test available.');
    return {
      delivery: {
        questionCount: review.questionCount,
        durationSeconds: review.durationSeconds,
        practice: isPractice(form.versionLabel),
      },
      assessmentFormId: setting.assessmentFormId,
      assessmentForm: setting.assessmentForm,
      availability: 'AVAILABLE',
    };
  }

  async getConsumerDefaultAssessmentFormId() {
    const defaultAssessment = await this.getConsumerDefaultAssessment();

    return defaultAssessment.assessmentFormId;
  }

  async setDefaultAssessment(
    dto: SetConsumerAssessmentDefaultDto,
    user: RequestUser,
  ) {
    const assessmentForm = await this.prisma.assessmentForm.findUnique({
      where: {
        id: dto.assessmentFormId,
      },
      select: deliverySelect,
    });

    if (!assessmentForm) {
      throw new NotFoundException('Assessment form was not found.');
    }

    if (
      !assessmentForm.isActive ||
      assessmentForm.formStatus !== AssessmentFormStatus.PUBLIC
    ) {
      throw new BadRequestException(
        'Only public active forms can be selected as the consumer default.',
      );
    }

    const review = reviewDelivery(assessmentForm);
    if (review.issues.length) throw new BadRequestException(review.issues);
    const setting = await this.prisma.consumerAssessmentDefault.upsert({
      where: {
        key: CONSUMER_DEFAULT_ASSESSMENT_KEY,
      },
      create: {
        key: CONSUMER_DEFAULT_ASSESSMENT_KEY,
        assessmentFormId: assessmentForm.id,
        isEnabled: true,
        updatedByUserId: user.id,
      },
      update: {
        assessmentFormId: assessmentForm.id,
        isEnabled: true,
        updatedByUserId: user.id,
      },
      include: {
        assessmentForm: {
          select: assessmentFormSelect,
        },
      },
    });

    return {
      key: setting.key,
      isConfigured: true,
      isEnabled: setting.isEnabled,
      assessmentFormId: setting.assessmentFormId,
      assessmentForm: setting.assessmentForm,
      updatedByUserId: setting.updatedByUserId,
      updatedAt: setting.updatedAt,
    };
  }
}
