'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from '../../lib/session/context';
import { watchlistApi } from './watchlist-api';

const QUERY_KEY = ['watchlist'];

export function useWatchlist() {
  const { session } = useSession();
  const enabled = Boolean(session);
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: watchlistApi.list,
    enabled,
    staleTime: 15_000,
  });
  return { enabled, query };
}
