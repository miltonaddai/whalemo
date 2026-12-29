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

export const TOKEN_PLATFORMS: TokenPlatform[] = [
  { id: 'fomo', name: 'FOMO', note: 'Social trading', icon: '/apps/fomo.png', solanaOnly: false, url: (chain, contract) => `https://fomo.family/tokens/${chain}/${contract}` },
  { id: 'jupiter', name: 'Jupiter', note: 'Swap aggregator', icon: '/apps/jupiter.png', solanaOnly: true, url: (_chain, contract) => `https://jup.ag/tokens/${contract}` },
  { id: 'dexscreener', name: 'Dexscreener', note: 'Charts and pairs', icon: '/apps/dexscreener.png', solanaOnly: false, url: tokenUrl },
  { id: 'axiom', name: 'Axiom', note: 'Trading terminal', icon: '/apps/axiom.png', solanaOnly: true, url: (_chain, contract) => `https://axiom.trade/token/${contract}` },
  { id: 'pump', name: 'Pump.fun', note: 'Launchpad', icon: '/apps/pump.png', solanaOnly: true, url: (_chain, contract) => `https://pump.fun/coin/${contract}` },
]
