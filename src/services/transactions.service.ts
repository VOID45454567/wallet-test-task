import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { isNull } from "@nestjs/graphql/dist/plugin/utils/ast-utils.js";
import { BalanceService } from "./balance.service.js";

@Injectable()
export class TransactionsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly balance: BalanceService
    ) { }

    async deposit(accountId: number, amount: Prisma.Decimal) {

        this.validateAmount(amount)

        if (!await this.accountExists(accountId)) {
            throw new NotFoundException({
                message: "account not exists"
            })
        }


        return await this.prisma.transaction.create({
            data: {
                amount,
                createdAt: new Date(),
                status: "COMPLETED",
                accountToId: accountId
            }
        })
    }

    async withdraw(accountId: number, amount: Prisma.Decimal) {
        this.validateAmount(amount)

        const result = await this.prisma.$transaction(async (tx) => {
            const blockQuerry = await tx.$queryRaw<{ id: number }[]>`
                SELECT id
                FROM accounts
                WHERE id = ${accountId}
                FOR UPDATE
            `;

            if (!blockQuerry.length) {
                throw new NotFoundException()
            };

            const account = await tx.account.findUniqueOrThrow({
                where: { id: accountId },
                include: {
                    incoming: true,
                    outgoing: true
                }
            });

            const accountBalance = this.balance.calculateAccountBalance(account);

            if (accountBalance.available.lt(amount)) {
                throw new BadRequestException()
            };

            return tx.transaction.create({
                data: {
                    amount,
                    createdAt: new Date(),
                    status: "COMPLETED",
                    accountFromId: accountId
                }
            })

        })

        return result
    }

    async transfer(accountFromId: number, accountToId: number, amount: Prisma.Decimal) {

        this.validateDifferentAccounts(accountFromId, accountToId)

        this.validateAmount(amount)

        const firstBlockId = Math.min(accountFromId, accountToId);
        const secondBlockId = Math.max(accountFromId, accountToId);

        const result = await this.prisma.$transaction(async (tx) => {
            const blockFirstAccount = await tx.$queryRaw<{ id: number }[]>`
                SELECT id
                FROM accounts
                WHERE id = ${firstBlockId}
                FOR UPDATE
            `;

            const blockSecondAccount = await tx.$queryRaw<{ id: number }[]>`
                SELECT id
                FROM accounts
                WHERE id = ${secondBlockId}
                FOR UPDATE
            `;

            if (!blockFirstAccount.length || !blockSecondAccount.length) {
                throw new NotFoundException()
            };

            const senderAccount = await tx.account.findUniqueOrThrow({
                where: { id: accountFromId },
                include: {
                    incoming: true,
                    outgoing: true
                }
            });
            const receiverAccount = await tx.account.findUniqueOrThrow({ where: { id: accountToId } });

            const senderAccountBalance = this.balance.calculateAccountBalance(senderAccount);

            if (senderAccountBalance.available.lt(amount)) {
                throw new BadRequestException()
            };

            if (senderAccount.currency !== receiverAccount.currency) {
                throw new BadRequestException()
            };

            return tx.transaction.create({
                data: {
                    amount,
                    createdAt: new Date(),
                    status: "COMPLETED",
                    accountFromId,
                    accountToId
                }
            })

        })

        return result
    }


    private validateAmount(amount: Prisma.Decimal): void {
        if (!(amount.isFinite() &&
            amount.gt(0) &&
            amount.decimalPlaces() <= 2 &&
            amount.lt('100000000000000000'))) {
            throw new BadRequestException({
                message: "invalid data"
            })
        }
    }

    private async accountExists(id: number): Promise<boolean> {
        const account = await this.prisma.account.findUnique({
            where: { id }
        })

        return account !== null
    }

    private validateDifferentAccounts(accountFromId: number, accountToId: number): void {
        if (accountFromId === accountToId) {
            throw new BadRequestException()
        }
    }
}