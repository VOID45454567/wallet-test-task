import { Field, Float, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Transaction {
  @Field(() => Float)
  amount: number;

  @Field(() => Date)
  createdAt: Date;
}
