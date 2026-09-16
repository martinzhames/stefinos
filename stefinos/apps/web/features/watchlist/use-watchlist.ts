'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  const add = useMutation({
    mutationFn: (assetId: string) => watchlistApi.add(assetId),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (assetId: string) => watchlistApi.remove(assetId),
    onSuccess: invalidate,
  });
  const watchedIds = useMemo(
    () => new Set((query.data ?? []).map((entry) => entry.asset.assetId)),
    [query.data],
  );
  return {
    enabled,
    query,
    add,
    remove,
    isWatched: (assetId: string) => watchedIds.has(assetId),
  };
}
