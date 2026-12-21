import { Injectable } from '@nestjs/common';
import { AccountWithTransactions } from '../types/index.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class BalanceService {
  constructor() {}

  calculateAccountBalance(account: AccountWithTransactions): {
    balance: Prisma.Decimal;
    available: Prisma.Decimal;
  } {
    const transactions = [...account.outgoing, ...account.incoming].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const incoming = account.incoming
      .filter((transaction) => transaction.status === 'COMPLETED')
      .reduce(
        (acc, transaction) => acc.plus(transaction.amount),
        new Prisma.Decimal(0),
      );

    const outgoing = account.outgoing
      .filter((transaction) => transaction.status === 'COMPLETED')
      .reduce(
        (acc, transaction) => acc.plus(transaction.amount),
        new Prisma.Decimal(0),
      );

    const balance = incoming.sub(outgoing);

    const closedOperationsIds = new Set(
      transactions
        .filter((transaction) => transaction.status !== 'HELD')
        .map((transaction) => transaction.parentId)
        .filter((parentId): parentId is number => parentId !== null),
    );

    const heldAmount = account.outgoing
      .filter(
        (transaction) =>
          transaction.status === 'HELD' &&
          !closedOperationsIds.has(transaction.id),
      )
      .reduce(
        (acc, transaction) => acc.plus(transaction.amount),
        new Prisma.Decimal(0),
      );

    const available = balance.sub(heldAmount);

    return {
      balance: balance,
      available: available,
    };
  }
}
