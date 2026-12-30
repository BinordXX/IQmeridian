import { ItemBankService } from './item-bank.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuditService } from '../audit/audit.service';
function setup(existing: object) {
  const update = jest.fn();
  const item = { findUnique: () => existing, update };
  const service = new ItemBankService(
    { item } as unknown as PrismaService,
    {} as AuditService,
  );
  return { service, update };
}
it('refuses retirement while an active mapping depends on the item', async () => {
  const { service, update } = setup({ formMappings: [{ status: 'ACTIVE' }] });
  await expect(service.retireItem('question', 'actor')).rejects.toThrow(
    /mappings/,
  );
  expect(update).not.toHaveBeenCalled();
});
it('keeps assigned questions in the review workflow', async () => {
  const { service, update } = setup({
    sourceAssignmentId: 'assignment',
    status: 'DRAFT',
  });
  await expect(
    service.updateDraftItem('question', { prompt: 'Changed' }, 'actor'),
  ).rejects.toThrow(/research/);
  await expect(service.activateItem('question', 'actor')).rejects.toThrow(
    /independent/,
  );
  expect(update).not.toHaveBeenCalled();
});
it('requires alternative text before storing a new diagram', async () => {
  const { service, update } = setup({ status: 'DRAFT' });
  await expect(
    service.updateDraftItem(
      'question',
      { imageUrl: 'https://example.invalid/diagram.png' },
      'actor',
    ),
  ).rejects.toThrow(/description/);
  expect(update).not.toHaveBeenCalled();
});
