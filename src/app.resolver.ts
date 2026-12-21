import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { PrismaService } from './prisma/prisma.service.js';
import { User } from './types/user/user.type.js';
import { UserService } from './services/user.service.js';
import { Transaction } from './types/index.js';
import { CreateDepositDto } from './types/dto/deposit.dto.js';
import { TransactionsService } from './services/transactions.service.js';
import { Prisma } from './generated/prisma/client.js';
import { Body } from '@nestjs/common';
import { CreateWithdrawDto } from './types/dto/withdraw.dto.js';
import { CreateTransferDto } from './types/dto/transfer.dto.js';

@Resolver()
export class AppResolver {


  constructor(
    private readonly users: UserService,
    private readonly transactions: TransactionsService
  ) {}

  @Query(() => String)
  ping(): string {
    return 'pong';
  }


  @Query(() => User)
  user(@Args('name') name: string) {
    const user = this.users.getUserByName(name);
    return user;
  }

  @Mutation(() => Transaction)
  deposit(@Args('input') dto: CreateDepositDto) {
    return this.transactions.deposit(dto.accountId, new Prisma.Decimal(dto.amount))
  }

  @Mutation(() => Transaction)
  withdraw(@Args('input') dto: CreateWithdrawDto) {
    return this.transactions.withdraw(dto.accountId, new Prisma.Decimal(dto.amount))
  }

  @Mutation(() => Transaction)
  transfer(@Args('input') dto: CreateTransferDto){
    return this.transactions.transfer(dto.accountFromId, dto.accountToId, new Prisma.Decimal(dto.amount))
  }
}
