import { api } from '../../lib/api/client';

export type AlertRuleType = 'price_above' | 'price_below';
export type AlertRuleStatus = 'active' | 'triggered' | 'paused';

export type AlertRule = {
  id: string;
  type: AlertRuleType;
  assetId: string;
  threshold: string;
  enabled: boolean;
  status: AlertRuleStatus;
  currentPrice: string | null;
  lastPrice: string | null;
  triggeredAt: string | null;
  createdAt: string;
};

export type NotificationRecord = {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  metadata: Record<string, unknown> | null;
};

export const alertsApi = {
  list: () => api.get<readonly AlertRule[]>('/alerts'),
  create: (input: { type: AlertRuleType; assetId: string; threshold: string }) =>
    api.post<AlertRule>('/alerts', input),
  update: (id: string, patch: { enabled?: boolean; threshold?: string }) =>
    api.patch<AlertRule>(`/alerts/${id}`, patch),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/alerts/${id}`),
};

export const notificationsApi = {
  list: (limit = 20) => api.get<readonly NotificationRecord[]>(`/notifications?limit=${limit}`),
  markRead: (id: string) => api.post<{ ok: boolean }>(`/notifications/${id}/read`, {}),
  markAllRead: () => api.post<{ ok: boolean }>('/notifications/read-all', {}),
};
