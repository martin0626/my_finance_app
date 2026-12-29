import { Controller, Get } from '@nestjs/common';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { type CurrencyList, currencyListSchema } from './currencies.schemas.js';
import { CurrenciesService } from './currencies.service.js';

@Controller('currencies')
export class CurrenciesController {
  constructor(private readonly currencies: CurrenciesService) {}

  @Get()
  @ResponseSchema(currencyListSchema)
  async list(): Promise<CurrencyList> {
    return { items: await this.currencies.list() };
  }
}
