import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { AccountWithTransactions } from "../types/index.js";
import { BalanceService } from "./balance.service.js";

@Injectable()
export class UserService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly balance: BalanceService
    ) { }


    async getUserByName(name: string) {
        const user = await this.prisma.user.findFirstOrThrow({
            where: { name },
            include: {
                accounts: {
                    include: {
                        outgoing: true,
                        incoming: true
                    }
                },

            }
        });

        const accounts = user.accounts.map(account => {

            const transactions = [...account.outgoing, ...account.incoming]
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

            const accountBalance = this.balance.calculateAccountBalance(account)

            return {
                ...account,
                balance: accountBalance.balance,
                available: accountBalance.available,
                transactions
            }
        });

        const stats = new Map<string, {
            month: string;
            currency: string;
            income: Prisma.Decimal;
            expense: Prisma.Decimal;
            count: number;
        }>();

        const accountIds = new Set(accounts.map(account => account.id));


        for (const account of user.accounts) {
            for (const transaction of account.incoming) {

                const isInternalTransfer = transaction.accountFromId !== null && accountIds.has(transaction.accountFromId);

                if (transaction.status !== "COMPLETED" || isInternalTransfer) {
                    continue;
                }

                const month = transaction.createdAt.toISOString().slice(0, 7);


                const key = `${month}-${account.currency}`;

                const currentStats = stats.get(key) ?? { month, currency: account.currency, income: new Prisma.Decimal(0), expense: new Prisma.Decimal(0), count: 0 };
                currentStats.income = currentStats.income.plus(transaction.amount);
                currentStats.count += 1;

                stats.set(key, currentStats);
            }

            for (const transaction of account.outgoing) {


                const isInternalTransfer = transaction.accountToId !== null && accountIds.has(transaction.accountToId);

                if (transaction.status !== "COMPLETED" || isInternalTransfer) {
                    continue;
                }

                const month = transaction.createdAt.toISOString().slice(0, 7);


                const key = `${month}-${account.currency}`;

                const currentStats = stats.get(key) ?? { month, currency: account.currency, income: new Prisma.Decimal(0), expense: new Prisma.Decimal(0), count: 0 };
                currentStats.expense = currentStats.expense.plus(transaction.amount);
                currentStats.count += 1;

                stats.set(key, currentStats);
            }
        }

        const monthlyStats = Array.from(stats.values())
            .sort((a, b) => a.month.localeCompare(b.month) || a.currency.localeCompare(b.currency));




        return {
            ...user,
            accounts,
            monthlyStats
        }
    }

    getMouthlyStats() {
        
    }

}