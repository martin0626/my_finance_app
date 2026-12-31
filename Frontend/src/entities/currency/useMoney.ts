import { useSuspenseQuery } from '@tanstack/react-query';
import { useFormat } from '@/shared/lib/format';
import { currencyQueries } from './queries';

/**
 * Shows amounts with the decimals of their currency. Only for pages inside the
 * signed-in layout, which loads the currencies.
 */
export function useMoney() {
  const { data: currencies } = useSuspenseQuery(currencyQueries.list());
  const format = useFormat();

  const minorUnitOf = (code: string): number => {
    const currency = currencies.find((known) => known.code === code);
    if (!currency) throw new Error(`Unknown currency: ${code}`);
    return currency.minorUnit;
  };
  return {
    minorUnitOf,
    money: (
      amountMinor: number,
      currency: string,
      signDisplay?: 'auto' | 'always',
    ) =>
      format.money(
        { amountMinor, currency, minorUnit: minorUnitOf(currency) },
        signDisplay,
      ),
  };
}
