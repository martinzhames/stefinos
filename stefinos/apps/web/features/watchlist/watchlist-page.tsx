'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AssetAvatar,
  Button,
  Card,
  SearchInput,
  SectionHeader,
  Skeleton,
} from '../../components/ui/design-system';
import { assetsApi, type AssetRecord } from '../assets/assets-api';
import { useWatchlist } from './use-watchlist';

function label(asset: AssetRecord) {
  return asset.symbol ?? asset.name ?? asset.assetId;
}

function AddToWatchlist({ network }: { network: string }) {
  const [query, setQuery] = useState('');
  const { add, isWatched } = useWatchlist();
  const results = useQuery({
    queryKey: ['watchlist-search', network, query],
    queryFn: () => assetsApi.search(query, network),
    enabled: query.trim().length > 0,
    staleTime: 30_000,
  });
  return (
    <Card className="p-4">
      <SectionHeader
        title="Add an asset"
        description="Search by symbol, issuer, or contract to keep it close to your operating view."
      />
      <SearchInput
        value={query}
        onChange={(event) => setQuery((event.target as unknown as { value: string }).value)}
        placeholder="Search symbol, issuer, contract…"
      />
      {query.trim() && results.isLoading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : null}
      {results.data?.length ? (
        <div className="mt-3 divide-y divide-white/[0.06] rounded-lg border border-white/[0.08]">
          {results.data.slice(0, 6).map((asset) => {
            const watched = isWatched(asset.assetId);
            return (
              <div key={asset.assetId} className="flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <AssetAvatar symbol={label(asset)} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{label(asset)}</p>
                    <p className="truncate text-xs text-[hsl(var(--muted))]">{asset.network}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={watched ? 'secondary' : 'primary'}
                  disabled={watched || add.isPending}
                  onClick={() => add.mutate(asset.assetId)}
                >
                  {watched ? 'Watching' : 'Add'}
                </Button>
              </div>
            );
          })}
        </div>
      ) : null}
      {query.trim() && !results.isLoading && !results.data?.length ? (
        <p className="mt-3 text-sm text-[hsl(var(--muted))]">No matching assets.</p>
      ) : null}
    </Card>
  );
}
