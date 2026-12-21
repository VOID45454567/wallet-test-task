import { Field, Int, ObjectType } from '@nestjs/graphql';
import { Account } from '../account/account.type.js';
import { MonthlyStats } from '../mouthlyStats/mouthly.stats.type.js';

@ObjectType()
export class User {
  @Field(() => Int)
  id: number;

  @Field(() => String)
  name: string;

  @Field(() => [Account])
  accounts: Account[];

  @Field(() => [MonthlyStats])
  monthlyStats: MonthlyStats[];
}
