/** Where users go to buy the subscription (it unlocks Telegram alerts). */
export const SELECT_PLAN_PATH = '/pricing'
export const SELECT_PLAN_WELCOME_PATH = '/pricing?welcome=1'
/** Where the app opens: the first data page. Open to everyone. */
export const DASHBOARD_HOME_PATH = '/wallets'

/**
 * The `?redirect=` target after login or signup, when it is a path on this site. Anything else
 * (another site, `//host`) is ignored so the parameter can't send people off-site.
 */
export function safeRedirect(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  return value
}
