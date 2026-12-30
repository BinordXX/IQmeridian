import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { createHash } from 'crypto';
import { ResponsesService } from './responses.service';

const input = {
  sessionId: 'session',
  itemId: 'item',
  answer: 'b',
  user: { id: 'owner', role: 'CONSUMER' },
};
function setup(
  status = 'IN_PROGRESS',
  sectionEndsAt = new Date(Date.now() + 60000),
) {
  const service = Object.create(ResponsesService.prototype) as ResponsesService;
  const upsert = jest.fn(() => ({ itemId: 'item', answer: 'b' }));
  const tx = {
    $queryRaw: jest.fn(() => [{ status, sectionEndsAt }]),
    response: { upsert },
    sessionItem: { update: jest.fn() },
  };
  const prisma = {
    session: {
      findUnique: jest.fn(() => ({
        status: 'IN_PROGRESS',
        userId: 'owner',
        sessionAccessTokenHash: createHash('sha256')
          .update('fixture')
          .digest('hex'),
      })),
    },
    sessionItem: { findUnique: jest.fn(() => ({ id: 'selected' })) },
    $transaction: (run: (value: typeof tx) => Promise<unknown>) => run(tx),
  };
  Object.defineProperty(service, 'prisma', { value: prisma });
  return { service, upsert };
}
describe('Response delivery', () => {
  it('accepts an acknowledged answer from its owner', async () => {
    const { service, upsert } = setup();
    await expect(service.saveItemResponse(input)).resolves.toMatchObject({
      itemId: 'item',
      answer: 'b',
    });
    expect(upsert).toHaveBeenCalledTimes(1);
  });
  it('rejects other owners, absent tokens and invalid tokens', async () => {
    const { service, upsert } = setup();
    for (const user of [undefined, { id: 'other', role: 'CONSUMER' }]) {
      await expect(
        service.saveItemResponse({ ...input, user }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
    await expect(
      service.saveItemResponse({
        ...input,
        user: undefined,
        sessionAccessToken: 'wrong',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(upsert).not.toHaveBeenCalled();
  });
  it('preserves valid invitation access', async () => {
    const { service } = setup();
    await expect(
      service.saveItemResponse({
        ...input,
        user: undefined,
        sessionAccessToken: 'fixture',
      }),
    ).resolves.toMatchObject({ answer: 'b' });
  });
  it('rechecks finalisation and the deadline after locking', async () => {
    for (const { service, upsert } of [
      setup('COMPLETED'),
      setup('NOT_STARTED'),
      setup('IN_PROGRESS', new Date(0)),
    ]) {
      await expect(service.saveItemResponse(input)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(upsert).not.toHaveBeenCalled();
    }
  });
});
