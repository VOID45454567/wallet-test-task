import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { Transaction } from '../transaction/transaction.type.js';
import { AccountGetPayload } from '../../generated/prisma/models.js';

@ObjectType()
export class Account {
  @Field(() => Int)
  id: number;

  @Field(() => String)
  currency: string;

  @Field(() => Int)
  userId: number;

  @Field(() => Float)
  available: number;

  @Field(() => Float)
  balance: number;

  @Field(() => [Transaction])
  transactions: Transaction[];
}

export type AccountWithTransactions = AccountGetPayload<{
  include: { incoming: true; outgoing: true };
}>;
