import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Currency } from './currencies.schemas.js';

@Injectable()
export class CurrenciesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<Currency[]> {
    return this.prisma.currency.findMany({ orderBy: { code: 'asc' } });
  }

  async exists(code: string): Promise<boolean> {
    return (await this.prisma.currency.count({ where: { code } })) > 0;
  }
}
