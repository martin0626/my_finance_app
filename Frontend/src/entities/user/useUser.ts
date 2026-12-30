import { useSuspenseQuery } from '@tanstack/react-query';
import { userQueries } from './queries';

/** The signed-in user. Only for pages inside the signed-in layout, which loads it. */
export const useUser = () => useSuspenseQuery(userQueries.me()).data;
