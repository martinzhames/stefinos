'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AssetAvatar,
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  SectionHeader,
  Skeleton,
  StatusBadge,
} from '../../components/ui/design-system';
import { ConnectWalletButton } from '../../components/wallet/connect-wallet-button';
import { useSession } from '../../lib/session/context';
import { useWallet } from '../../lib/wallet/context';
import { clientEnv } from '../../lib/config/env';
import { assetsApi, type AssetRecord } from '../assets/assets-api';
import { useWatchlist } from './use-watchlist';
import type { WatchlistEntry } from './watchlist-api';

function label(asset: AssetRecord) {
  return asset.symbol ?? asset.name ?? asset.assetId;
}

function money(value: string | null | undefined): string {
  if (value == null) return '—';
  const [whole = '0', fraction = ''] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `$${grouped}${fraction ? `.${fraction.slice(0, 2).padEnd(2, '0')}` : '.00'}`;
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

function WatchlistRow({ entry }: { entry: WatchlistEntry }) {
  const { remove } = useWatchlist();
  return (
    <div className="grid grid-cols-[minmax(170px,1.3fr)_minmax(100px,1fr)_minmax(100px,1fr)_auto] items-center gap-4 border-b border-white/[0.06] px-5 py-4 text-sm last:border-0">
      <div className="flex min-w-0 items-center gap-3">
        <AssetAvatar symbol={label(entry.asset)} size="md" />
        <div className="min-w-0">
          <p className="truncate font-medium">{label(entry.asset)}</p>
          <p className="truncate text-xs text-[hsl(var(--muted))]">{entry.asset.network}</p>
        </div>
      </div>
      <span className="tabular-nums">{money(entry.price?.price)}</span>
      <StatusBadge tone={entry.asset.verification === 'verified' ? 'positive' : 'warning'}>
        {entry.asset.verification}
      </StatusBadge>
      <Button
        size="sm"
        variant="ghost"
        disabled={remove.isPending}
        onClick={() => remove.mutate(entry.asset.assetId)}
      >
        Remove
      </Button>
    </div>
  );
}

export function WatchlistPage() {
  const { session, loading } = useSession();
  const { network: walletNetwork } = useWallet();
  const network =
    walletNetwork ??
    (session?.network as 'testnet' | 'mainnet' | undefined) ??
    clientEnv.NEXT_PUBLIC_STELLAR_NETWORK;
  const { query } = useWatchlist();
  if (loading)
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-24" />
        <Skeleton className="h-48" />
      </div>
    );
  if (!session)
    return (
      <EmptyState
        title="Connect your wallet to continue"
        description="Financial OS uses your wallet for identity and signing. It never asks for a secret key or seed phrase."
        action={<ConnectWalletButton />}
      />
    );
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Workspace"
        title="Watchlist"
        description="Keep important assets and products close to your operating view."
        actions={<StatusBadge tone="info">{network}</StatusBadge>}
      />
      <AddToWatchlist network={network} />
      {query.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : query.isError ? (
        <ErrorState
          title="Watchlist unavailable"
          action={<Button onClick={() => void query.refetch()}>Retry</Button>}
        />
      ) : !query.data?.length ? (
        <EmptyState
          title="Your watchlist is empty"
          description="Search for an asset above to start tracking it."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[minmax(170px,1.3fr)_minmax(100px,1fr)_minmax(100px,1fr)_auto] gap-4 border-b border-white/[0.08] px-5 py-3 text-[10px] uppercase tracking-[0.12em] text-[hsl(var(--muted))] md:grid">
            <span>Asset identity</span>
            <span>Price</span>
            <span>Verification</span>
            <span />
          </div>
          <div>
            {query.data.map((entry) => (
              <WatchlistRow entry={entry} key={entry.id} />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
