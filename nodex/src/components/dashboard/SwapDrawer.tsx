import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { SwapAmountPicker } from '@/components/dashboard/SwapAmountPicker'
import { SwapWalletLinks } from '@/components/dashboard/SwapWalletLinks'
import { TokenAvatar } from '@/components/dashboard/TokenAvatar'
import { connectWallet, createSwapSlots, mountJupiterSwap, swapToken, SWAP_FEE_BPS } from '@/lib/jupiter-swap'
import { TOKEN_PLATFORMS } from '@/lib/token-platforms'
import { cn } from '@/lib/utils'
import { linkedSwap } from '@/lib/wallet-links'
import { useSwapStore } from '@/stores/swapStore'

const jupiterUrl = (contract: string) =>
  TOKEN_PLATFORMS.find((platform) => platform.id === 'jupiter')!.url('solana', contract)

/**
 * Buys a token with Jupiter in a panel on the right (stores/swapStore opens it). Mounted once at
 * the app root. After the first use it stays in the page while closed, so the connected wallet and
 * a swap in progress survive closing it.
 */
export function SwapDrawer() {
  const { open, token, openSwap, close } = useSwapStore()
  const { pathname } = useLocation()
  const targetRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [slots] = useState(createSwapSlots)
  const contract = token?.contract

  // Set when arriving from a wallet app link (lib/wallet-links).
  const [linked] = useState(() => linkedSwap(window.location.search))
  const walletToConnect = useRef(linked?.wallet)

  // Overlapping mounts (another token picked while one loads): only the latest sets the status.
  const latest = useRef(0)
  const mount = useCallback((mint: string) => {
    const attempt = ++latest.current
    setStatus('loading')
    mountJupiterSwap(targetRef.current!, mint, slots).then(
      () => {
        if (attempt !== latest.current) return
        setStatus('ready')
        if (walletToConnect.current) void connectWallet(walletToConnect.current)
        walletToConnect.current = null
      },
      () => attempt === latest.current && setStatus('failed')
    )
  }, [slots])

  useEffect(() => {
    if (contract) mount(contract)
  }, [contract, mount])

  useEffect(() => close(), [pathname, close])

  // Carry on with the swap the link was for.
  useEffect(() => {
    if (!linked) return
    let current = true
    void swapToken(linked.contract).then((found) => current && openSwap(found))
    return () => {
      current = false
    }
  }, [linked, openSwap])

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [open, close])

  if (!token) return null

  return (
    <div inert={!open} className={cn('fixed inset-0 z-[80] overflow-hidden', !open && 'pointer-events-none')}>
      <div
        aria-hidden
        onClick={close}
        className={cn('absolute inset-0 bg-black/50 transition-opacity duration-300 starting:opacity-0', open ? 'opacity-100' : 'opacity-0')}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="swap-drawer-title"
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col border-l border-whalemo-line bg-whalemo-bg transition-[translate] duration-300 ease-out starting:translate-x-full motion-reduce:transition-none',
          // Not translate-x-0: any translate, even zero, throws off the position of Jupiter's popovers.
          open ? 'translate-none' : 'translate-x-full'
        )}
      >
        <header className="flex items-center gap-3 border-b border-whalemo-line px-5 py-4">
          <TokenAvatar imageUrl={token.imageUrl} symbol={token.symbol} fallbackClassName="bg-whalemo-accent" className="h-9 w-9 shrink-0 text-sm" />
          <div className="min-w-0 flex-1">
            <h2 id="swap-drawer-title" className="truncate font-semibold">
              Buy {token.symbol}
            </h2>
            <p className="text-xs text-whalemo-muted">Swap on Solana with Jupiter</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close swap"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-whalemo-line text-whalemo-muted transition-colors hover:border-whalemo-teal/50 hover:text-whalemo-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div id="jupiter-swap" ref={targetRef} className={cn('h-full px-3 pt-3', status !== 'ready' && 'invisible')} />
          <SwapAmountPicker slot={slots.amount} />
          <SwapWalletLinks slot={slots.wallets} contract={token.contract} />
          {status === 'loading' ? (
            <div role="status" aria-label="Loading swap" className="absolute inset-0 space-y-2 px-5 pt-16">
              <div className="h-28 animate-pulse bg-whalemo-surface" />
              <div className="h-28 animate-pulse bg-whalemo-surface" />
              <div className="h-14 animate-pulse bg-whalemo-surface" />
            </div>
          ) : null}
          {status === 'failed' ? (
            <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
              <div>
                <p className="font-semibold">Could not load the swap</p>
                <p className="mt-1 text-sm text-whalemo-muted">Try again, or trade this token on Jupiter&apos;s site.</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => mount(token.contract)} className="h-10 bg-whalemo-accent px-4 text-sm font-semibold text-whalemo-on-accent hover:brightness-110">
                  Try again
                </button>
                <a
                  href={jupiterUrl(token.contract)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center border border-whalemo-line px-4 text-sm font-semibold hover:border-whalemo-teal/50"
                >
                  Open Jupiter
                </a>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="border-t border-whalemo-line px-5 py-3 text-xs text-whalemo-muted">
          Includes a {SWAP_FEE_BPS / 100}% fee, shared between WhaleMo and Jupiter. You approve every swap in your own wallet.
        </footer>
      </aside>
    </div>
  )
}
