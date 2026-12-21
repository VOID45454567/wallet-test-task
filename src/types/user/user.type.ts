import { Field, Int, ObjectType } from "@nestjs/graphql";
import { Account } from "../account/account.type.js";
import { MonthlyStats } from "../mouthlyStats/mouthly.stats.type.js";

@ObjectType()
export class User {
    @Field(type => Int)
    id: number;

    @Field(type => String)
    name: string;

    @Field(type => [Account])
    accounts: Account[];

    @Field(type => [MonthlyStats])
    monthlyStats: MonthlyStats[];
}