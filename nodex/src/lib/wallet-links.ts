/**
 * Phone browsers have no wallet extensions, so Jupiter's form finds no wallet to connect there.
 * These links open the swap in the browser inside the wallet's own app, where there is one.
 */
const WALLET_APPS = [
  // Docs: https://docs.phantom.com/phantom-deeplinks/other-methods/browse
  { name: 'Phantom', icon: '/apps/phantom.svg', browse: 'https://phantom.com/ul/browse/' },
  // Docs: https://docs.solflare.com/solflare/technical/deeplinks/other-methods/browse
  { name: 'Solflare', icon: '/apps/solflare.svg', browse: 'https://solflare.com/ul/v1/browse/' },
  // Docs: https://docs.backpack.app/deeplinks/other-methods/browse
  { name: 'Backpack', icon: '/apps/backpack.png', browse: 'https://backpack.app/ul/v1/browse/' },
]

const SWAP_PARAM = 'buy'
const WALLET_PARAM = 'wallet'

/** Links that open this token's swap in each wallet app. */
export function walletAppLinks(contract: string) {
  const { origin } = window.location
  // People are not signed in to WhaleMo in the wallet's browser, so this has to be a public page.
  const swap = `${origin}/wallets?chain=solana&${SWAP_PARAM}=${contract}`
  return WALLET_APPS.map(({ name, icon, browse }) => ({
    name,
    icon,
    href: `${browse}${encodeURIComponent(`${swap}&${WALLET_PARAM}=${name}`)}?ref=${encodeURIComponent(origin)}`,
  }))
}

/** What a link from walletAppLinks asks for: the token to buy and the wallet to connect. */
export function linkedSwap(search: string): { contract: string; wallet: string | null } | null {
  const params = new URLSearchParams(search)
  const contract = params.get(SWAP_PARAM)
  if (!contract || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(contract)) return null
  const wallet = WALLET_APPS.find((app) => app.name === params.get(WALLET_PARAM))
  return { contract, wallet: wallet?.name ?? null }
}

/** Whether this browser has the wallet, asked the way the Wallet Standard has apps ask. */
export function hasWallet(name: string): boolean {
  let found = false
  const register = (...wallets: { name: string }[]) => {
    found ||= wallets.some((wallet) => wallet.name === name)
    return () => {}
  }
  window.dispatchEvent(new CustomEvent('wallet-standard:app-ready', { detail: { register } }))
  return found
}

export function isPhone(): boolean {
  const { userAgent, maxTouchPoints } = navigator
  // iPads say they are Macs, but no Mac has a touchscreen.
  return /Android|iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}
