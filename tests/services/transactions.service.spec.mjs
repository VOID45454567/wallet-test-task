import { jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TransactionsService } from '../../dist/services/transactions.service.js';
import { BalanceService } from '../../dist/services/balance.service.js';
import { PrismaService } from '../../dist/prisma/prisma.service.js';
import { Prisma } from '../../dist/generated/prisma/client.js';

const db = {
  account: { findUnique: jest.fn() },
  transaction: { create: jest.fn() },
  $transaction: jest.fn(),
};
const money = (x) => new Prisma.Decimal(x);
let ref, service;
beforeAll(async () => {
  ref = await Test.createTestingModule({
    providers: [TransactionsService, BalanceService, PrismaService],
  })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  service = ref.get(TransactionsService);
});
beforeEach(() => jest.resetAllMocks());
afterAll(async () => ref?.close());
test.each(['0', '-1', 'NaN', 'Infinity', '1.001', '100000000000000000'])(
  'reject %s before database access',
  async (amount) => {
    await expect(service.deposit(101, money(amount))).rejects.toThrow(
      BadRequestException,
    );
    expect(db.account.findUnique).not.toHaveBeenCalled();
    expect(db.transaction.create).not.toHaveBeenCalled();
  },
);
test('missing account creates no credit', async () => {
  db.account.findUnique.mockResolvedValue(null);
  await expect(service.deposit(7, money('1'))).rejects.toThrow(
    NotFoundException,
  );
  expect(db.transaction.create).not.toHaveBeenCalled();
});
test('deposit writes a single completed credit', async () => {
  db.account.findUnique.mockResolvedValue({ id: 101 });
  db.transaction.create.mockResolvedValue({ id: 71 });
  const amount = money('0.01');
  await expect(service.deposit(101, amount)).resolves.toEqual({ id: 71 });
  expect(db.transaction.create).toHaveBeenCalledTimes(1);
  expect(db.transaction.create).toHaveBeenCalledWith({
    data: {
      accountToId: 101,
      amount,
      status: 'COMPLETED',
      createdAt: expect.any(Date),
    },
  });
});
test('self transfer rejected before lock acquisition', async () => {
  await expect(service.transfer(101, 101, money('1'))).rejects.toThrow(
    BadRequestException,
  );
  expect(db.$transaction).not.toHaveBeenCalled();
});
