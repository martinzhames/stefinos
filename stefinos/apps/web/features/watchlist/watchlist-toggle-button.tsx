'use client';

import { Button } from '../../components/ui/design-system';
import { useWatchlist } from './use-watchlist';

export function WatchlistToggleButton({ assetId }: { assetId: string }) {
  const { enabled, isWatched, add, remove } = useWatchlist();
  if (!enabled) return null;
  const watched = isWatched(assetId);
  const pending = add.isPending || remove.isPending;
  return (
    <Button
      size="sm"
      variant={watched ? 'primary' : 'secondary'}
      disabled={pending}
      onClick={() => (watched ? remove.mutate(assetId) : add.mutate(assetId))}
    >
      {watched ? '★ Watching' : '☆ Watch'}
    </Button>
  );
}
