import type { UserProfile } from '@/lib/api'
import { SUBSCRIPTIONS_ENABLED } from '@/lib/subscriptions-enabled'

/**
 * One flat plan. It uses the 'starter' id (and STRIPE_PRICE_STARTER) so existing subscription
 * rows, checkout and the Stripe webhook keep working. 'pro' survives only on older subscriptions.
 *
 * The site itself is free to use; the subscription adds Telegram alerts.
 */
export const PLANS = [
  {
    id: 'starter' as const,
    name: 'WhaleMo',
    shortName: 'WhaleMo',
    price: 25,
    description: 'Your WhaleMo alerts on Telegram, even when WhaleMo is closed.',
    features: [
      'Alerts sent to Telegram after every data update',
      'Early signals when top traders pile into a small cap',
      'Your custom alerts on Solana, Robinhood Chain and BNB Chain',
      'Smart Wallets, insider plays, the scanner and watchlists stay free',
    ],
    cta: 'Subscribe',
    variant: 'default' as const,
    popular: false,
  },
] as const

export type PlanId = (typeof PLANS)[number]['id']

export function parsePlanId(value: string | null): PlanId | null {
  // Old links may still carry ?plan=pro; both now mean the single plan.
  return value === 'starter' || value === 'pro' ? 'starter' : null
}

export function isActiveSubscription(profile: UserProfile | null) {
  if (!profile) return false
  // SUBSCRIPTIONS DISABLED — subscription features (Telegram alerts) read entitlement through
  // this function, so bypassing it here unlocks them app-wide without touching them.
  // Authentication is unaffected: a null profile still means "not entitled".
  if (!SUBSCRIPTIONS_ENABLED) return true
  const { status } = profile.subscription
  return status === 'active' || status === 'trialing'
}

export function planButtonLabel(
  planId: PlanId,
  profile: UserProfile | null,
  isActive: boolean
): string {
  if (profile && profile.subscription.plan === planId && isActive) {
    return 'Current plan'
  }

  // Older subscriptions on the retired Pro plan can move to the flat plan.
  if (profile && isActive) return `Switch to $${PLANS[0].price}/month`

  const plan = PLANS.find((entry) => entry.id === planId)
  return plan?.cta ?? 'Subscribe'
}

export function formatRenewalDate(iso: string | null) {
  if (!iso) return null
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso))
}
