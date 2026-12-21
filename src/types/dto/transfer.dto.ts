import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsPositive, IsUUID, Matches } from 'class-validator';

@InputType()
export class CreateTransferDto {
    @Field(() => Int)
    @IsInt()
    @IsPositive()
    accountFromId: number;

    @Field(() => Int)
    @IsInt()
    @IsPositive()
    accountToId: number;

    @Field(() => String)
    @Matches(/^(?:0|[1-9]\d{0,16})(?:\.\d{1,2})?$/, {
        message: 'Invalid amount format',
    })
    amount: string;

    @Field(() => String)
    @IsUUID()
    idempotencyKey: string;
}