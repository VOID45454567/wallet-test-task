import { InputType } from '@nestjs/graphql';
import { CreateDepositDto } from './deposit.dto.js';

@InputType()
export class CreateWithdrawDto extends CreateDepositDto {}
