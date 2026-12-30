import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import { convertAmount } from './conversion.js';
import { CurrenciesRepository } from './currencies.repository.js';
import type { Currency } from './currencies.schemas.js';

@Injectable()
export class CurrenciesService {
  constructor(private readonly currencies: CurrenciesRepository) {}

  list(): Promise<Currency[]> {
    return this.currencies.findAll();
  }

  async assertSupported(code: string): Promise<void> {
    if (!(await this.currencies.exists(code))) throw currencyNotSupported();
  }

  /** Converts many amounts to one currency, reading the currencies once. */
  async getConverter(
    toCode: string,
  ): Promise<(amountMinor: number, fromCode: string) => number> {
    const currencies = new Map(
      (await this.list()).map((currency) => [currency.code, currency]),
    );
    const find = (code: string): Currency => {
      const currency = currencies.get(code);
      if (!currency) throw currencyNotSupported();
      return currency;
    };
    const to = find(toCode);
    return (amountMinor, fromCode) =>
      convertAmount(amountMinor, find(fromCode), to);
  }
}

const currencyNotSupported = () =>
  new DomainError(
    'invalid',
    'currency_not_supported',
    'This currency is not supported',
  );
