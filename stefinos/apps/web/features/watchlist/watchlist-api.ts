import { api } from '../../lib/api/client';
import type { AssetRecord } from '../assets/assets-api';

export type PriceQuote = {
  asset: string;
  quoteCurrency: string;
  price: string;
  timestamp: string;
  source: string;
  confidence: string;
  stale: boolean;
};

export type WatchlistEntry = {
  id: string;
  addedAt: string;
  asset: AssetRecord;
  price: PriceQuote | null;
};

export const watchlistApi = {
  list: () => api.get<readonly WatchlistEntry[]>('/watchlist'),
  add: (assetId: string) => api.post<WatchlistEntry>('/watchlist', { assetId }),
  remove: (assetId: string) =>
    api.delete<{ ok: boolean }>(`/watchlist/${encodeURIComponent(assetId)}`),
};
