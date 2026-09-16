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
import { useAlerts } from './use-alerts';
import type { AlertRule, AlertRuleType, NotificationRecord } from './alerts-api';

const DECIMAL_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

function label(asset: AssetRecord) {
  return asset.symbol ?? asset.name ?? asset.assetId;
}
function money(value: string | null): string {
  if (value == null) return '—';
  const [whole = '0', fraction = ''] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `$${grouped}${fraction ? `.${fraction.slice(0, 2).padEnd(2, '0')}` : '.00'}`;
}
function statusTone(status: AlertRule['status']) {
  if (status === 'triggered') return 'warning' as const;
  if (status === 'paused') return 'neutral' as const;
  return 'positive' as const;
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

function AlertRuleRow({ rule }: { rule: AlertRule }) {
  const { toggle, remove } = useAlerts();
  return (
    <div className="grid grid-cols-[minmax(170px,1.3fr)_minmax(120px,1fr)_minmax(100px,1fr)_minmax(100px,1fr)_auto] items-center gap-4 border-b border-white/[0.06] px-5 py-4 text-sm last:border-0">
      <span className="truncate font-medium">{rule.assetId}</span>
      <span className="text-[hsl(var(--muted))]">
        {rule.type === 'price_above' ? 'Above' : 'Below'} {money(rule.threshold)}
      </span>
      <span className="tabular-nums">{money(rule.currentPrice)}</span>
      <StatusBadge tone={statusTone(rule.status)}>{rule.status}</StatusBadge>
      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={toggle.isPending}
          onClick={() => toggle.mutate({ id: rule.id, enabled: !rule.enabled })}
        >
          {rule.enabled ? 'Pause' : 'Resume'}
        </Button>
        <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate(rule.id)}>
          Delete
        </Button>
      </div>
    </div>
  );
}

function NotificationRow({ item }: { item: NotificationRecord }) {
  const { markRead } = useAlerts();
  return (
    <button
      onClick={() => !item.read && markRead.mutate(item.id)}
      className="flex w-full items-start gap-3 border-b border-white/[0.06] px-5 py-4 text-left text-sm last:border-0 hover:bg-white/[0.03]"
    >
      <span
        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.read ? 'bg-white/15' : 'bg-[hsl(var(--accent))]'}`}
      />
      <div className="min-w-0">
        <p className="font-medium">{item.title}</p>
        <p className="mt-0.5 truncate text-xs text-[hsl(var(--muted))]">{item.body}</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-[hsl(var(--muted))]">
          {new Date(item.createdAt).toLocaleString()}
        </p>
      </div>
    </button>
  );
}

export function AlertsPage() {
  const { session, loading } = useSession();
  const { network: walletNetwork } = useWallet();
  const network =
    walletNetwork ??
    (session?.network as 'testnet' | 'mainnet' | undefined) ??
    clientEnv.NEXT_PUBLIC_STELLAR_NETWORK;
  const { rules, notifications, markAllRead } = useAlerts();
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
  const unread = notifications.data?.filter((item) => !item.read).length ?? 0;
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Workspace"
        title="Alerts"
        description="Configure signals for price events and review what has fired."
        actions={<StatusBadge tone="info">{network}</StatusBadge>}
      />
      <CreateAlertRule network={network} />
      <section>
        <h2 className="mb-3 text-sm font-medium text-[hsl(var(--muted))]">Alert rules</h2>
        {rules.isLoading ? (
          <Skeleton className="h-32" />
        ) : rules.isError ? (
          <ErrorState
            title="Alert rules unavailable"
            action={<Button onClick={() => void rules.refetch()}>Retry</Button>}
          />
        ) : !rules.data?.length ? (
          <EmptyState
            title="No alert rules have been configured"
            description="Create one above to get notified on a price move."
          />
        ) : (
          <Card className="overflow-hidden">
            {rules.data.map((rule) => (
              <AlertRuleRow key={rule.id} rule={rule} />
            ))}
          </Card>
        )}
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-[hsl(var(--muted))]">
            Notifications {unread ? `(${unread} unread)` : ''}
          </h2>
          {unread ? (
            <Button size="sm" variant="ghost" onClick={() => markAllRead.mutate()}>
              Mark all read
            </Button>
          ) : null}
        </div>
        {notifications.isLoading ? (
          <Skeleton className="h-32" />
        ) : !notifications.data?.length ? (
          <EmptyState title="No notifications yet" description="Triggered alerts will appear here." />
        ) : (
          <Card className="overflow-hidden">
            {notifications.data.map((item) => (
              <NotificationRow key={item.id} item={item} />
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
