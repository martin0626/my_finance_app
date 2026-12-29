import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import { CurrenciesRepository } from './currencies.repository.js';
import type { Currency } from './currencies.schemas.js';

@Injectable()
export class CurrenciesService {
  constructor(private readonly currencies: CurrenciesRepository) {}

  list(): Promise<Currency[]> {
    return this.currencies.findAll();
  }

  async assertSupported(code: string): Promise<void> {
    if (!(await this.currencies.exists(code))) {
      throw new DomainError(
        'invalid',
        'currency_not_supported',
        'This currency is not supported',
      );
    }
  }
}
