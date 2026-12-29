import { Zap } from 'lucide-react'
import { markTokenViewed } from '@/lib/viewed-tokens'
import { useSwapStore } from '@/stores/swapStore'

/**
 * Opens the swap drawer for a token. Sits beside TokenWatchlistButton and, like it, shows when the
 * row (class `group`) is hovered, and always on touch screens. Solana only: Jupiter has no other chain.
 */
export function QuickBuyButton({
  token,
  chain,
}: {
  token: { contract: string; symbol: string; name?: string; imageUrl?: string }
  chain: string
}) {
  if (chain !== 'solana') return null
  const symbol = token.symbol || token.name || token.contract.slice(0, 6)

  return (
    <button
      type="button"
      onClick={(event) => {
        // Rows on some pages expand on click, which should not happen when buying.
        event.stopPropagation()
        markTokenViewed(chain, token.contract)
        useSwapStore.getState().openSwap({ contract: token.contract, symbol, imageUrl: token.imageUrl })
      }}
      title="Quick buy"
      aria-label={`Buy ${symbol}`}
      className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/5 text-whalemo-muted opacity-0 transition-all hover:border-whalemo-teal/40 hover:text-whalemo-teal focus:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
    >
      <Zap className="h-3.5 w-3.5" />
    </button>
  )
}
