import { Field, Float, Int, ObjectType } from "@nestjs/graphql";
import { Prisma } from "../../generated/prisma/client.js";

@ObjectType()
export class MonthlyStats {
    @Field(type => String)
    month: string;

    @Field(type => Float)
    income: Prisma.Decimal;

    @Field(type => Float)
    expense: Prisma.Decimal;

    @Field(type => Int)
    count: number;

    @Field(type => String)
    currency: string;
}