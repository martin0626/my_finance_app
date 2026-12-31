import { useTranslation } from 'react-i18next';
import { ApiError } from './ApiError';

// The codes with their own text in `errors`. All others get the general one.
const knownCodes = [
  'account_archived',
  'category_archived',
  'date_in_future',
  'network',
  'not_found',
  'rate_limited',
  'unauthenticated',
  'validation_failed',
] as const;

/** Turns any error into a sentence for the user. */
export function useErrorText() {
  const { t } = useTranslation();
  return (error: unknown): string => {
    const code = error instanceof ApiError ? error.code : undefined;
    const known = knownCodes.find((knownCode) => knownCode === code);
    if (known) return t(`errors.${known}`);
    // Such as `transaction_not_found`.
    const isMissing = error instanceof ApiError && error.status === 404;
    return t(isMissing ? 'errors.not_found' : 'errors.unknown');
  };
}
