// Direct controller tests do not issue or parse tokens.
jest.mock('../auth/token.service', () => ({ TokenService: class {} }));
import { ForbiddenException } from '@nestjs/common';
import type { RequestUser } from '../auth/request-user.type';
import type { PrismaService } from '../prisma/prisma.service';
import { WorkspacesController } from './workspaces.controller';
const employer = {
  role: 'EMPLOYER_ADMIN',
  organisationId: 'own',
  organisationMemberships: [
    { organisationId: 'old', role: 'EMPLOYER_ADMIN', status: 'REVOKED' },
    { organisationId: 'second', role: 'EMPLOYER_ADMIN', status: 'ACTIVE' },
  ],
} as RequestUser;
it('denies company users access to platform totals and unrelated or revoked companies', async () => {
  const controller = new WorkspacesController({} as PrismaService);
  await expect(controller.platform(employer)).rejects.toThrow(
    ForbiddenException,
  );
  for (const id of ['old', 'foreign', ''])
    await expect(controller.company(employer, id)).rejects.toThrow(
      ForbiddenException,
    );
  await expect(
    controller.company({ ...employer, role: 'CONSUMER' }),
  ).rejects.toThrow(ForbiddenException);
});
it('scopes every campaign and participant query to an active company', async () => {
  const count = jest.fn(() => 1);
  const latest = jest.fn(() => []);
  const companies = jest.fn(() => [{ id: 'second', name: 'Second' }]);
  const db = {
    organisation: { findMany: companies },
    campaign: { findMany: latest, count },
    organisationParticipant: { count },
    $transaction: (values: number[]) => values,
  };
  const result = await new WorkspacesController(
    db as unknown as PrismaService,
  ).company(employer, 'second');
  expect(result.current.id).toBe('second');
  expect(companies).toHaveBeenCalledWith(
    expect.objectContaining({ where: { id: { in: ['own', 'second'] } } }),
  );
  expect(latest).toHaveBeenCalledWith(
    expect.objectContaining({ where: { organisationId: 'second' } }),
  );
  expect(count).toHaveBeenCalledTimes(3);
  for (const call of count.mock.calls)
    expect(call).toEqual([
      { where: expect.objectContaining({ organisationId: 'second' }) },
    ]);
});
