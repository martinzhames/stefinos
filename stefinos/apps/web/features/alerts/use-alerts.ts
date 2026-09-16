'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from '../../lib/session/context';
import { alertsApi, notificationsApi } from './alerts-api';

const RULES_KEY = ['alert-rules'];
const NOTIFICATIONS_KEY = ['notifications'];

export function useAlerts() {
  const { session } = useSession();
  const enabled = Boolean(session);
  const rules = useQuery({
    queryKey: RULES_KEY,
    queryFn: alertsApi.list,
    enabled,
    staleTime: 15_000,
    refetchInterval: enabled ? 30_000 : false,
  });
  const notifications = useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => notificationsApi.list(20),
    enabled,
    staleTime: 15_000,
    refetchInterval: enabled ? 30_000 : false,
  });
  return { enabled, rules, notifications };
}
