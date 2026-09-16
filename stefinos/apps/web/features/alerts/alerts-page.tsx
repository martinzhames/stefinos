'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AssetAvatar, Button, Card, SearchInput, SectionHeader } from '../../components/ui/design-system';
import { assetsApi, type AssetRecord } from '../assets/assets-api';
import { useAlerts } from './use-alerts';
import type { AlertRuleType } from './alerts-api';

const DECIMAL_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

function label(asset: AssetRecord) {
  return asset.symbol ?? asset.name ?? asset.assetId;
}

function CreateAlertRule({ network }: { network: string }) {
  const { create } = useAlerts();
  const [query, setQuery] = useState('');
  const [asset, setAsset] = useState<AssetRecord | null>(null);
  const [type, setType] = useState<AlertRuleType>('price_above');
  const [threshold, setThreshold] = useState('');
  const results = useQuery({
    queryKey: ['alert-asset-search', network, query],
    queryFn: () => assetsApi.search(query, network),
    enabled: query.trim().length > 0 && !asset,
    staleTime: 30_000,
  });
  const canSubmit = Boolean(asset) && DECIMAL_PATTERN.test(threshold);
  return (
    <Card className="p-4">
      <SectionHeader
        title="Create an alert"
        description="Get notified when an asset's price crosses a threshold."
      />
      {asset ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] p-3">
          <div className="flex items-center gap-3">
            <AssetAvatar symbol={label(asset)} size="sm" />
            <span className="text-sm font-medium">{label(asset)}</span>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setAsset(null)}>
            Change
          </Button>
        </div>
      ) : (
        <>
          <SearchInput
            value={query}
            onChange={(event) => setQuery((event.target as unknown as { value: string }).value)}
            placeholder="Search an asset to watch…"
          />
          {results.data?.length ? (
            <div className="mt-3 divide-y divide-white/[0.06] rounded-lg border border-white/[0.08]">
              {results.data.slice(0, 6).map((candidate) => (
                <button
                  key={candidate.assetId}
                  onClick={() => setAsset(candidate)}
                  className="flex w-full items-center gap-3 p-3 text-left text-sm transition-colors hover:bg-white/[0.03]"
                >
                  <AssetAvatar symbol={label(candidate)} size="sm" />
                  <span className="font-medium">{label(candidate)}</span>
                  <span className="text-xs text-[hsl(var(--muted))]">{candidate.network}</span>
                </button>
              ))}
            </div>
          ) : null}
        </>
      )}
      {asset ? (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={type === 'price_above' ? 'primary' : 'secondary'}
              onClick={() => setType('price_above')}
            >
              Price above
            </Button>
            <Button
              size="sm"
              variant={type === 'price_below' ? 'primary' : 'secondary'}
              onClick={() => setType('price_below')}
            >
              Price below
            </Button>
          </div>
          <input
            value={threshold}
            onChange={(event) => setThreshold((event.target as unknown as { value: string }).value)}
            placeholder="Threshold, e.g. 1.05"
            inputMode="decimal"
            className="h-9 w-40 rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm placeholder:text-[hsl(var(--muted))] focus:border-[hsl(var(--accent))]"
          />
          <Button
            size="sm"
            variant="primary"
            disabled={!canSubmit || create.isPending}
            onClick={() => {
              if (!asset) return;
              create.mutate(
                { type, assetId: asset.assetId, threshold },
                { onSuccess: () => { setAsset(null); setQuery(''); setThreshold(''); } },
              );
            }}
          >
            {create.isPending ? 'Creating…' : 'Create alert'}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
