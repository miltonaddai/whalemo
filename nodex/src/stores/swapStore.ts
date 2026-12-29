import { create } from 'zustand'

/** The token to buy in the swap drawer (components/dashboard/SwapDrawer). Solana only. */
export interface SwapToken {
  contract: string
  symbol: string
  imageUrl?: string
}

interface SwapState {
  open: boolean
  /** Kept after closing, so reopening the same token keeps the amount typed. */
  token: SwapToken | null
  openSwap: (token: SwapToken) => void
  close: () => void
}

export const useSwapStore = create<SwapState>((set) => ({
  open: false,
  token: null,
  openSwap: (token) => set({ open: true, token }),
  close: () => set({ open: false }),
}))
