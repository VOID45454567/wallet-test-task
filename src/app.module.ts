import { unwrapResolverError } from '@apollo/server/errors';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module, NotFoundException } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { AppResolver } from './app.resolver.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { UserService } from './services/user.service.js';
import { TransactionsService } from './services/transactions.service.js';
import { BalanceService } from './services/balance.service.js';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: false,
      plugins: [ApolloServerPluginLandingPageLocalDefault()],
      includeStacktraceInErrorResponses: false,
      formatError(formatted, error) {
        const cause = unwrapResolverError(error);
        if (cause instanceof NotFoundException) {
          return {
            ...formatted,
            message: cause.message,
            extensions: { code: 'NOT_FOUND' },
          };
        }
        if (formatted.extensions?.code === 'INTERNAL_SERVER_ERROR') {
          return {
            message: 'Internal server error',
            extensions: { code: 'INTERNAL_SERVER_ERROR' },
            path: formatted.path,
          };
        }
        return formatted;
      },
    }),
    PrismaModule,
  ],
  providers: [AppResolver, UserService, TransactionsService, BalanceService],
})
export class AppModule {}
