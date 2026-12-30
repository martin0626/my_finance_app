import { Controller, Get, Query } from '@nestjs/common';
import { type MonthRange, monthRangeSchema } from '../../common/month.js';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import { type MonthlyReport, monthlyReportSchema } from './reports.schemas.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('monthly')
  @ResponseSchema(monthlyReportSchema)
  getMonthly(
    @CurrentSession() { userId }: Session,
    @Query({ schema: monthRangeSchema }) range: MonthRange,
  ): Promise<MonthlyReport> {
    return this.reports.getMonthly(userId, range);
  }
}
