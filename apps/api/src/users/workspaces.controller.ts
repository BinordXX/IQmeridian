import {
  Controller,
  Get,
  ForbiddenException,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import {
  getPrimaryEmployerOrganisationId,
  userCanManageOrganisation,
  RequestUser,
} from '../auth/request-user.type';
import { PrismaService } from '../prisma/prisma.service';

@Controller('workspaces')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkspacesController {
  constructor(private readonly db: PrismaService) {}
  @Get('platform')
  @Roles('PLATFORM_ADMIN')
  async platform(@CurrentUser() user: RequestUser) {
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'PLATFORM_ADMIN')
      throw new ForbiddenException();
    const activity = await this.db.$queryRaw<
      { day: string; joined: number; completed: number }[]
    >`
 WITH dates AS (SELECT (now() AT TIME ZONE 'UTC')::date - offset_day AS day FROM generate_series(0,29) AS offset_day),
 registrations AS (SELECT "createdAt"::date AS day, count(*) AS total FROM "User" WHERE "createdAt">=(SELECT min(day) FROM dates) GROUP BY 1),
 completions AS (SELECT "completedAt"::date AS day, count(*) AS total FROM "Session" WHERE status='COMPLETED' AND "completedAt">=(SELECT min(day) FROM dates) GROUP BY 1)
 SELECT to_char(d.day,'YYYY-MM-DD') AS day, coalesce(r.total,0)::int AS joined, coalesce(c.total,0)::int AS completed
 FROM dates d LEFT JOIN registrations r USING(day) LEFT JOIN completions c USING(day) ORDER BY d.day`;
    const week = activity.slice(-7);
    const [
      accounts,
      active,

      companies,
      completed,
      personal,
      companyTests,

      requests,
      roles,
    ] = await this.db.$transaction([
      this.db.user.count(),
      this.db.user.count({ where: { status: 'ACTIVE' } }),

      this.db.organisation.count(),
      this.db.session.count({ where: { status: 'COMPLETED' } }),
      this.db.session.count({
        where: {
          status: 'COMPLETED',
          campaignId: null,
          invitationId: null,
          participantId: null,
          user: { role: 'CONSUMER' },
        },
      }),
      this.db.session.count({
        where: { status: 'COMPLETED', campaignId: { not: null } },
      }),

      this.db.organisationAccessRequest.count({ where: { status: 'PENDING' } }),
      this.db.user.groupBy({
        by: ['role'],
        _count: { _all: true },
        orderBy: { role: 'asc' },
      }),
    ]);
    return {
      accounts,
      active,
      activity,
      joined: week.reduce((total, d) => total + d.joined, 0),
      companies,
      completed,
      personal,
      companyTests,
      recent: week.reduce((total, d) => total + d.completed, 0),
      requests,
      roles: roles.map((r) => ({
        role: r.role,
        count: typeof r._count === 'object' ? r._count._all : undefined,
      })),
      ...(await this.breakdown()),
    };
  }
  private async breakdown(organisationId?: string) {
    const where = { organisationId, status: 'ACTIVE' as const };
    const [candidates, employees, campaigns] = await this.db.$transaction([
      this.db.organisationParticipant.count({
        where: { ...where, participantType: 'CANDIDATE' },
      }),
      this.db.organisationParticipant.count({
        where: { ...where, participantType: 'EMPLOYEE' },
      }),
      this.db.campaign.count({ where: { organisationId, status: 'ACTIVE' } }),
    ]);
    return { candidates, employees, campaigns };
  }
  @Get('company')
  @Roles('EMPLOYER_ADMIN')
  async company(
    @CurrentUser() user: RequestUser,
    @Query('organisationId') requested?: string,
  ) {
    const id = requested ?? getPrimaryEmployerOrganisationId(user);
    if (
      user.role !== 'EMPLOYER_ADMIN' ||
      !id ||
      typeof id !== 'string' ||
      !userCanManageOrganisation(user, id)
    )
      throw new ForbiddenException();
    const ids = [
      ...new Set(
        [
          user.organisationId,
          ...user.organisationMemberships
            .filter((m) => m.role === 'EMPLOYER_ADMIN' && m.status === 'ACTIVE')
            .map((m) => m.organisationId),
        ].filter((v): v is string => !!v),
      ),
    ];
    const companies = await this.db.organisation.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    const current = companies.find((c) => c.id === id);
    if (!current) throw new ForbiddenException();
    const latest = await this.db.campaign.findMany({
      where: { organisationId: id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, name: true, status: true },
    });
    return { companies, current, latest, ...(await this.breakdown(id)) };
  }
}
