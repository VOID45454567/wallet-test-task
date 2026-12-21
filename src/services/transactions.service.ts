import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { BalanceService } from './balance.service.js';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly balance: BalanceService,
  ) {}

  async deposit(accountId: number, amount: Prisma.Decimal) {
    this.validateAmount(amount);

    if (!(await this.accountExists(accountId))) {
      throw new NotFoundException({
        message: 'Account not found',
      });
    }

    return await this.prisma.transaction.create({
      data: {
        amount,
        createdAt: new Date(),
        status: 'COMPLETED',
        accountToId: accountId,
      },
    });
  }

  async withdraw(accountId: number, amount: Prisma.Decimal) {
    this.validateAmount(amount);

    const result = await this.prisma.$transaction(async (tx) => {
      const lockedAccounts = await tx.$queryRaw<{ id: number }[]>`
                SELECT id
                FROM accounts
                WHERE id = ${accountId}
                FOR UPDATE
            `;

      if (!lockedAccounts.length) {
        throw new NotFoundException('Account not found');
      }

      const account = await tx.account.findUniqueOrThrow({
        where: { id: accountId },
        include: {
          incoming: true,
          outgoing: true,
        },
      });

      const accountBalance = this.balance.calculateAccountBalance(account);

      if (accountBalance.available.lt(amount)) {
        throw new BadRequestException('Insufficient funds');
      }

      return tx.transaction.create({
        data: {
          amount,
          createdAt: new Date(),
          status: 'COMPLETED',
          accountFromId: accountId,
        },
      });
    });

    return result;
  }

  async transfer(
    accountFromId: number,
    accountToId: number,
    amount: Prisma.Decimal,
  ) {
    this.validateDifferentAccounts(accountFromId, accountToId);

    this.validateAmount(amount);

    const firstBlockId = Math.min(accountFromId, accountToId);
    const secondBlockId = Math.max(accountFromId, accountToId);

    const result = await this.prisma.$transaction(async (tx) => {
      const blockFirstAccount = await tx.$queryRaw<{ id: number }[]>`
                SELECT id
                FROM accounts
                WHERE id = ${firstBlockId}
                FOR UPDATE
            `;

      const blockSecondAccount = await tx.$queryRaw<{ id: number }[]>`
                SELECT id
                FROM accounts
                WHERE id = ${secondBlockId}
                FOR UPDATE
            `;

      if (!blockFirstAccount.length || !blockSecondAccount.length) {
        throw new NotFoundException('Account not found');
      }

      const senderAccount = await tx.account.findUniqueOrThrow({
        where: { id: accountFromId },
        include: {
          incoming: true,
          outgoing: true,
        },
      });
      const receiverAccount = await tx.account.findUniqueOrThrow({
        where: { id: accountToId },
      });

      const senderAccountBalance =
        this.balance.calculateAccountBalance(senderAccount);

      if (senderAccountBalance.available.lt(amount)) {
        throw new BadRequestException('Insufficient funds');
      }

      if (senderAccount.currency !== receiverAccount.currency) {
        throw new BadRequestException('Currency mismatch');
      }

      return tx.transaction.create({
        data: {
          amount,
          createdAt: new Date(),
          status: 'COMPLETED',
          accountFromId,
          accountToId,
        },
      });
    });

    return result;
  }

  private validateAmount(amount: Prisma.Decimal): void {
    if (!(
      amount.isFinite() &&
      amount.gt(0) &&
      amount.decimalPlaces() <= 2 &&
      amount.lt('100000000000000000')
    )) {
      throw new BadRequestException({
        message: 'Invalid transaction amount',
      });
    }
  }

  private async accountExists(id: number): Promise<boolean> {
    const account = await this.prisma.account.findUnique({
      where: { id },
    });

    return account !== null;
  }

  private validateDifferentAccounts(
    accountFromId: number,
    accountToId: number,
  ): void {
    if (accountFromId === accountToId) {
      throw new BadRequestException(
        'Source and destination accounts must differ',
      );
    }
  }
}
