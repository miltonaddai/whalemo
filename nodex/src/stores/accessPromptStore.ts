import { create } from 'zustand'
import { isActiveSubscription } from '@/lib/plans'
import { useAuthStore } from '@/stores/authStore'

/**
 * The site is open: anyone can browse the data pages. Only actions that need an account (watchlist,
 * alerts) or a subscription (Telegram alerts) ask for one, through this prompt, at the moment the
 * user tries them. The API enforces the same rules (backend routes/*).
 */
export type AccessPrompt =
  | { kind: 'account'; action: string }
  | { kind: 'subscription'; feature: string }

interface AccessPromptState {
  prompt: AccessPrompt | null
  open: (prompt: AccessPrompt) => void
  close: () => void
}

export const useAccessPromptStore = create<AccessPromptState>((set) => ({
  prompt: null,
  open: (prompt) => set({ prompt }),
  close: () => set({ prompt: null }),
}))

export function isSignedIn(): boolean {
  return Boolean(useAuthStore.getState().user)
}

/**
 * True when signed in. Otherwise asks the visitor to sign up and returns false.
 * `action` finishes "Sign up to …", e.g. "add wallets to your watchlist".
 */
export function requireAccount(action: string): boolean {
  if (isSignedIn()) return true
  useAccessPromptStore.getState().open({ kind: 'account', action })
  return false
}

/**
 * True when the user has an active subscription (always, while subscriptions are switched off).
 * Otherwise asks them to sign up or subscribe and returns false. `feature` is plural, e.g.
 * "Telegram alerts".
 */
export function requireSubscription(feature: string, action: string): boolean {
  const { user } = useAuthStore.getState()
  if (!user) {
    useAccessPromptStore.getState().open({ kind: 'account', action })
    return false
  }
  if (isActiveSubscription(user)) return true
  useAccessPromptStore.getState().open({ kind: 'subscription', feature })
  return false
}
