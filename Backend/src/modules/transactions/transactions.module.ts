import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { CurrenciesModule } from '../currencies/currencies.module.js';
import { ReportsModule } from '../reports/reports.module.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsRepository } from './transactions.repository.js';
import { TransactionsService } from './transactions.service.js';
import { TransfersController } from './transfers.controller.js';
import { TransfersRepository } from './transfers.repository.js';
import { TransfersService } from './transfers.service.js';

@Module({
  imports: [AccountsModule, CategoriesModule, CurrenciesModule, ReportsModule],
  controllers: [TransactionsController, TransfersController],
  providers: [
    TransactionsService,
    TransactionsRepository,
    TransfersService,
    TransfersRepository,
  ],
})
export class TransactionsModule {}
