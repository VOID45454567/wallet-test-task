import { Test } from '@nestjs/testing';
import { BalanceService } from '../../dist/services/balance.service.js';
import { Prisma } from '../../dist/generated/prisma/client.js';

let moduleRef, service;
beforeAll(async () => {
  moduleRef = await Test.createTestingModule({
    providers: [BalanceService],
  }).compile();
  service = moduleRef.get(BalanceService);
});
afterAll(async () => moduleRef?.close());
function entry(id, amount, status = 'COMPLETED', parentId = null) {
  return {
    id,
    amount: new Prisma.Decimal(amount),
    status,
    parentId,
    createdAt: new Date(0),
  };
}
const credit = entry(1, '100');
const hold = entry(2, '80', 'HELD');
test.each([
  ['empty', [], [], '0', '0'],
  ['decimal addition', [entry(1, '0.10'), entry(2, '0.20')], [], '0.3', '0.3'],
  ['open hold', [credit], [hold], '100', '20'],
  [
    'failed settlement',
    [credit],
    [hold, entry(3, '80', 'FAILED', 2)],
    '100',
    '100',
  ],
  [
    'partial capture closes hold',
    [credit],
    [hold, entry(3, '64.50', 'COMPLETED', 2)],
    '35.5',
    '35.5',
  ],
  ['incoming hold', [entry(1, '50', 'HELD')], [], '0', '0'],
  [
    'refund',
    [credit, entry(3, '15', 'COMPLETED', 2)],
    [entry(2, '20')],
    '95',
    '95',
  ],
  [
    'independent holds',
    [credit],
    [hold, entry(3, '10', 'HELD'), entry(4, '80', 'FAILED', 2)],
    '100',
    '90',
  ],
  [
    'large amount preserves cents',
    [entry(1, '99999999999999999.99')],
    [entry(2, '99999999999999999.98')],
    '0.01',
    '0.01',
  ],
])('%s', (_name, incoming, outgoing, balance, available) => {
  const result = service.calculateAccountBalance({ incoming, outgoing });
  expect(result.balance.toString()).toBe(balance);
  expect(result.available.toString()).toBe(available);
});
