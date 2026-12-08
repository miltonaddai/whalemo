import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, UserPlus, X } from 'lucide-react'
import { SignupLink } from '@/components/auth/SignupLink'
import { SUBSCRIPTION_REQUIRED_EVENT } from '@/lib/api'
import { PLANS } from '@/lib/plans'
import { SELECT_PLAN_PATH } from '@/lib/subscription-routes'
import { cn } from '@/lib/utils'
import { useAccessPromptStore } from '@/stores/accessPromptStore'

const button = 'inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold transition-all'
const primaryButton = cn(button, 'bg-whalemo-accent text-whalemo-on-accent hover:brightness-110')
const secondaryButton = cn(button, 'border border-whalemo-line bg-whalemo-surface hover:border-whalemo-teal/50')

/**
 * Asks for an account or a subscription when a visitor tries something that needs one
 * (stores/accessPromptStore). Mounted once at the app root, inside the router.
 */
export function AccessPrompt() {
  const prompt = useAccessPromptStore((s) => s.prompt)
  const close = useAccessPromptStore((s) => s.close)
  const location = useLocation()
  const here = location.pathname + location.search
  const redirect = `redirect=${encodeURIComponent(here)}`

  // Leaving the page, including through one of the prompt's own links, closes it.
  useEffect(() => close(), [location.pathname, close])

  // The API refused a subscription feature (e.g. the plan lapsed while the tab was open).
  useEffect(() => {
    const onRefused = () => useAccessPromptStore.getState().open({ kind: 'subscription', feature: 'Telegram alerts' })
    window.addEventListener(SUBSCRIPTION_REQUIRED_EVENT, onRefused)
    return () => window.removeEventListener(SUBSCRIPTION_REQUIRED_EVENT, onRefused)
  }, [])

  useEffect(() => {
    if (!prompt) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prompt, close])

  return (
    <AnimatePresence>
      {prompt ? (
        <motion.div
          key="access-prompt"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-4 sm:items-center"
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="access-prompt-title"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-md border border-whalemo-line bg-whalemo-surface p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]"
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute top-3 right-3 p-1 text-whalemo-muted transition-colors hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {prompt.kind === 'account' ? (
              <>
                <span className="mb-4 flex h-10 w-10 items-center justify-center bg-whalemo-teal/15 text-whalemo-teal">
                  <UserPlus className="h-5 w-5" />
                </span>
                <h2 id="access-prompt-title" className="pr-6 text-lg font-semibold">
                  Sign up to {prompt.action}
                </h2>
                <p className="mt-2 text-sm text-whalemo-muted">
                  Accounts are free. You can keep browsing every page without one; an account just lets you save
                  things and set up alerts.
                </p>
                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Link to={`/login?${redirect}`} className={secondaryButton}>
                    Log in
                  </Link>
                  <SignupLink to={`/signup?${redirect}`} className={primaryButton}>
                    Sign up free
                  </SignupLink>
                </div>
              </>
            ) : (
              <>
                <span className="mb-4 flex h-10 w-10 items-center justify-center bg-[#229ED9]/15 text-[#229ED9]">
                  <Send className="h-5 w-5" />
                </span>
                <h2 id="access-prompt-title" className="pr-6 text-lg font-semibold">
                  {prompt.feature} come with a subscription
                </h2>
                <p className="mt-2 text-sm text-whalemo-muted">
                  Subscribe for ${PLANS[0].price}/month to get your alerts on Telegram, even when WhaleMo is closed.
                  Everything else stays free.
                </p>
                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={close} className={secondaryButton}>
                    Not now
                  </button>
                  <Link to={SELECT_PLAN_PATH} className={primaryButton}>
                    See the plan
                  </Link>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
