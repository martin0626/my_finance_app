import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { CurrenciesModule } from '../currencies/currencies.module.js';
import { UsersModule } from '../users/users.module.js';
import { ReportsController } from './reports.controller.js';
import { ReportsRepository } from './reports.repository.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [CategoriesModule, CurrenciesModule, UsersModule],
  controllers: [ReportsController],
  providers: [ReportsService, ReportsRepository],
  exports: [ReportsService],
})
export class ReportsModule {}
