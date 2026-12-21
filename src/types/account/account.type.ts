import { Field, Float, Int, ObjectType } from "@nestjs/graphql";
import { Transaction } from "../transaction/transaction.type.js";
import { AccountGetPayload } from "../../generated/prisma/models.js";

@ObjectType()
export class Account {
    @Field(type => Int)
    id: number;

    @Field(type => String)
    currency: string;

    @Field(type => Int)
    userId: number;

    @Field(type => Float)
    available: number;

    @Field(type => Float)
    balance: number;

    @Field(type => [Transaction])
    transactions: Transaction[];
}


export type AccountWithTransactions = AccountGetPayload<{ include: { incoming: true, outgoing: true } }>