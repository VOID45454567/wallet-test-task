import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { Prisma } from '../../generated/prisma/client.js';

@ObjectType()
export class MonthlyStats {
  @Field(() => String)
  month: string;

  @Field(() => Float)
  income: Prisma.Decimal;

  @Field(() => Float)
  expense: Prisma.Decimal;

  @Field(() => Int)
  count: number;

  @Field(() => String)
  currency: string;
}
