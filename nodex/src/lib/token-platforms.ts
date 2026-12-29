import { tokenUrl } from '@/lib/chains'

/**
 * Sites a token can be opened on. The backend builds the same links for Telegram alerts
 * (nodex-backend/src/lib/link-platforms.ts); keep the two in step. Icons live in public/apps.
 */
export type TokenPlatformId = 'fomo' | 'jupiter' | 'dexscreener' | 'axiom' | 'pump'

export interface TokenPlatform {
  id: TokenPlatformId
  name: string
  note: string
  icon: string
  /** The site only takes Solana mints in its token URLs. */
  solanaOnly: boolean
  url: (chain: string, contract: string) => string
}

/**
 * WhaleMo's referral codes, carried by the token links. Dexscreener has no referral program, and
 * Jupiter's only pays on swaps made inside an app, so TokenLinks opens it here (components/dashboard/SwapDrawer).
 */
const REFERRAL = { axiom: 'whalemo', fomo: 'whalemo', pump: 'NinthFairChip' }

export const TOKEN_PLATFORMS: TokenPlatform[] = [
  { id: 'fomo', name: 'FOMO', note: 'Social trading', icon: '/apps/fomo.png', solanaOnly: false, url: (chain, contract) => `https://fomo.family/tokens/${chain}/${contract}?r=${REFERRAL.fomo}` },
  { id: 'jupiter', name: 'Jupiter', note: 'Swap aggregator', icon: '/apps/jupiter.png', solanaOnly: true, url: (_chain, contract) => `https://jup.ag/tokens/${contract}` },
  { id: 'dexscreener', name: 'Dexscreener', note: 'Charts and pairs', icon: '/apps/dexscreener.png', solanaOnly: false, url: tokenUrl },
  { id: 'axiom', name: 'Axiom', note: 'Trading terminal', icon: '/apps/axiom.png', solanaOnly: true, url: (_chain, contract) => `https://axiom.trade/t/${contract}/@${REFERRAL.axiom}` },
  // Pump.fun ignores `referral` on coin pages unless `signup=1` is there too.
  { id: 'pump', name: 'Pump.fun', note: 'Launchpad', icon: '/apps/pump.png', solanaOnly: true, url: (_chain, contract) => `https://pump.fun/coin/${contract}?signup=1&referral=${REFERRAL.pump}` },
]
