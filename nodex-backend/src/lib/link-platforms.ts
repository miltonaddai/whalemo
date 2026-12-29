/**
 * Sites a Telegram alert's token links can open. Same sites and addresses as the frontend's
 * TokenLinks (nodex/src/lib/token-platforms.ts); keep the two in step.
 */
export const LINK_PLATFORMS = ['dexscreener', 'fomo', 'axiom', 'jupiter', 'pump'] as const

export type LinkPlatform = (typeof LINK_PLATFORMS)[number]

export const DEFAULT_LINK_PLATFORM: LinkPlatform = 'dexscreener'

export function isLinkPlatform(value: unknown): value is LinkPlatform {
  return (LINK_PLATFORMS as readonly unknown[]).includes(value)
}

/**
 * WhaleMo's referral codes, carried by the token links. Dexscreener has no referral program, and
 * Jupiter's only pays on swaps made inside an app that integrates it, not on links.
 */
const REFERRAL = { axiom: 'whalemo', fomo: 'whalemo', pump: 'NinthFairChip' }

/** The token's page on a platform. Axiom, Jupiter and Pump.fun are Solana only, so other chains get Dexscreener. */
export function platformTokenUrl(platform: LinkPlatform, chain: string, contract: string): string {
  const token = encodeURIComponent(contract)
  if (platform === 'fomo') return `https://fomo.family/tokens/${encodeURIComponent(chain)}/${token}?r=${REFERRAL.fomo}`
  if (chain === 'solana') {
    if (platform === 'axiom') return `https://axiom.trade/t/${token}/@${REFERRAL.axiom}`
    if (platform === 'jupiter') return `https://jup.ag/tokens/${token}`
    // Pump.fun ignores `referral` on coin pages unless `signup=1` is there too.
    if (platform === 'pump') return `https://pump.fun/coin/${token}?signup=1&referral=${REFERRAL.pump}`
  }
  return `https://dexscreener.com/${encodeURIComponent(chain)}/${token}`
}
