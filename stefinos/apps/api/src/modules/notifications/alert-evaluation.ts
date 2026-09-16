import { Decimal } from '@sfo/financial-math';

export type AlertConditionType = 'price_above' | 'price_below';

export const ALERT_CONDITION_TYPES: readonly AlertConditionType[] = ['price_above', 'price_below'];

export type AlertConditions = Record<string, unknown> & {
  assetId: string;
  threshold: string;
  /** Whether the rule may fire again. False right after it has fired until the price recrosses the threshold. */
  armed?: boolean;
  triggeredAt?: string;
  lastPrice?: string;
};

export interface AlertEvaluation {
  met: boolean;
  shouldNotify: boolean;
  conditions: AlertConditions;
}

/**
 * Edge-triggered evaluation: a rule notifies once when the price crosses the threshold, then
 * stays disarmed until the price moves back to the other side so it does not renotify every poll.
 */
export function evaluateAlert(
  type: AlertConditionType,
  conditions: AlertConditions,
  currentPrice: string | null,
): AlertEvaluation {
  if (currentPrice === null) return { met: false, shouldNotify: false, conditions };
  const price = new Decimal(currentPrice);
  const threshold = new Decimal(conditions.threshold);
  const met = type === 'price_above' ? price.greaterThan(threshold) : price.lessThan(threshold);
  const armed = conditions.armed ?? true;
  if (met && armed) {
    return {
      met,
      shouldNotify: true,
      conditions: {
        ...conditions,
        armed: false,
        triggeredAt: new Date().toISOString(),
        lastPrice: currentPrice,
      },
    };
  }
  if (!met && !armed) {
    return { met, shouldNotify: false, conditions: { ...conditions, armed: true, lastPrice: currentPrice } };
  }
  return { met, shouldNotify: false, conditions: { ...conditions, lastPrice: currentPrice } };
}
