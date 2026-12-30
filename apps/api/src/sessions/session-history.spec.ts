import { SessionsService } from './sessions.service';
import { ListSessionsQueryDto } from './dto/list-sessions-query.dto';
import { validate } from 'class-validator';
import { ValidationPipe } from '@nestjs/common';

describe('Personal session history', () => {
  it('accepts the mobile query and transforms page numbers under the API whitelist', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const query: ListSessionsQueryDto = await pipe.transform(
      { view: 'history', limit: '8', page: '1' },
      { type: 'query', metatype: ListSessionsQueryDto },
    );
    expect(query).toMatchObject({ view: 'history', limit: 8, page: 1 });
  });
  it('rejects unknown projections', async () => {
    const query = new ListSessionsQueryDto();
    query.view = 'history';
    expect(await validate(query)).toHaveLength(0);
    Object.assign(query, { view: 'private' });
    expect(await validate(query)).toHaveLength(1);
  });
  it('scopes count and page to the authenticated owner and selects only history fields', async () => {
    const count = jest.fn(() => 9);
    const findMany = jest.fn(() => []);
    const prisma = {
      session: { count, findMany },
      $transaction: (queries: unknown[]) => Promise.all(queries),
    };
    const service = Object.create(SessionsService.prototype) as SessionsService;
    Object.defineProperty(service, 'prisma', { value: prisma });
    const result = await service.listSessions(
      { id: 'owner', role: 'CONSUMER' },
      { view: 'history', userId: 'other', limit: 8, page: 2 },
    );
    expect(count).toHaveBeenCalledWith({ where: { userId: 'owner' } });
    expect(findMany).toHaveBeenCalledWith({
      where: { userId: 'owner' },
      skip: 8,
      take: 8,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        status: true,
        createdAt: true,
        completedAt: true,
        assessmentForm: { select: { name: true } },
      },
    });
    if (!('meta' in result)) throw new Error('Missing page metadata');
    expect(result.meta).toEqual({ page: 2, limit: 8, total: 9, pageCount: 2 });
  });
});

it('only offers personal unfinished sessions on public active forms', async () => {
  const findMany = jest.fn(() => []);
  const service = Object.create(SessionsService.prototype) as SessionsService;
  Object.defineProperty(service, 'prisma', {
    value: { session: { findMany } },
  });
  await expect(
    service.listSessions({ id: 'x', role: 'CANDIDATE' }, { view: 'attempts' }),
  ).rejects.toThrow('consumer');
  expect(findMany).not.toHaveBeenCalled();
  await service.listSessions(
    { id: 'x', role: 'CONSUMER' },
    { view: 'attempts', userId: 'other' },
  );
  expect(findMany).toHaveBeenCalledWith({
    where: {
      userId: 'x',
      campaignId: null,
      invitationId: null,
      status: { in: ['NOT_STARTED', 'IN_PROGRESS'] },
      assessmentForm: { isActive: true, formStatus: 'PUBLIC' },
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      status: true,
      assessmentFormId: true,
      assessmentFormVersionLabel: true,
      assessmentForm: { select: { name: true } },
    },
  });
});
it('limits the dashboard to personal scores and averages matching versions', async () => {
  const service = Object.create(SessionsService.prototype) as SessionsService;
  const version = {
    assessmentFormId: 'a',
    assessmentFormVersion: 2,
    assessmentFormVersionLabel: 'dev-practice-v1',
    scoringVersion: 1,
  };
  const date = new Date();
  const findFirst = jest
    .fn()
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({
      ...version,
      completedAt: date,
      psychometricScoreResult: { overallIqScore: 114 },
    });
  const findMany = jest.fn().mockResolvedValue(
    [114, 102].map((overallIqScore) => ({
      completedAt: date,
      psychometricScoreResult: { overallIqScore },
    })),
  );
  const aggregate = jest.fn().mockResolvedValue({
    _max: { overallIqScore: 114 },
    _avg: { overallIqScore: 108 },
    _count: 2,
  });
  Object.defineProperty(service, 'prisma', {
    value: {
      session: { count: () => 3, findFirst, findMany },
      psychometricScoreResult: { aggregate },
      $transaction: (queries: unknown[]) => Promise.all(queries),
    },
  });
  await expect(
    service.listSessions(
      { role: 'CANDIDATE', id: 'owner' },
      { view: 'dashboard' },
    ),
  ).rejects.toThrow();
  const response = await service.listSessions(
    { role: 'CONSUMER', id: 'owner' },
    { view: 'dashboard', userId: 'other' },
  );
  expect(response).toEqual({
    resume: false,
    total: 3,
    result: {
      date,
      score: 114,
      practice: true,
      best: 114,
      trend: [
        { date, score: 102 },
        { date, score: 114 },
      ],
      average: 108,
      count: 2,
    },
  });
  const where = {
    userId: 'owner',
    campaignId: null,
    invitationId: null,
    status: 'COMPLETED',
    completedAt: { not: null },
    psychometricScoreResult: { overallIqScore: { not: null } },
  };
  expect(findFirst.mock.calls[1][0]).toMatchObject({
    where,
    orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
  });
  expect(findMany.mock.calls[0][0]).toMatchObject({
    where: { ...where, ...version },
    take: 6,
    orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
  });
  expect(aggregate.mock.calls[0][0]).toMatchObject({
    where: { session: { ...where, ...version } },
    _avg: { overallIqScore: true },
  });
});
