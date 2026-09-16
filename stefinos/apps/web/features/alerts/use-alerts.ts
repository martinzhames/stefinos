'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '../../lib/session/context';
import { alertsApi, notificationsApi, type AlertRuleType } from './alerts-api';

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
  const queryClient = useQueryClient();
  const invalidateRules = () => queryClient.invalidateQueries({ queryKey: RULES_KEY });
  const invalidateNotifications = () =>
    queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
  const create = useMutation({
    mutationFn: (input: { type: AlertRuleType; assetId: string; threshold: string }) =>
      alertsApi.create(input),
    onSuccess: invalidateRules,
  });
  const toggle = useMutation({
    mutationFn: (input: { id: string; enabled: boolean }) =>
      alertsApi.update(input.id, { enabled: input.enabled }),
    onSuccess: invalidateRules,
  });
  const remove = useMutation({
    mutationFn: (id: string) => alertsApi.remove(id),
    onSuccess: invalidateRules,
  });
  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: invalidateNotifications,
  });
  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: invalidateNotifications,
  });
  return { enabled, rules, notifications, create, toggle, remove, markRead, markAllRead };
}
