/**
 * Swaps inside WhaleMo with Jupiter Plugin, Jupiter's own swap form (it brings its own wallet
 * connection). Jupiter's referral program only pays on swaps made through an integration like
 * this one, not on links to jup.ag. Docs: https://developers.jup.ag/docs/tool-kits/plugin.md
 */

/** WhaleMo's account under Jupiter's Ultra referral project. It collects fees in SOL and USDC. */
const REFERRAL_ACCOUNT = '62AgTw28AjiYcfE4QEatSttw2bQXAavC8FvwderpX4xE'

/** Charged to the user on each swap, in basis points. Jupiter allows 50 to 255 and keeps 20% of it. */
export const SWAP_FEE_BPS = 50

const SCRIPT_URL = 'https://plugin.jup.ag/plugin-v1.js'
const SOL_MINT = 'So11111111111111111111111111111111111111112'

interface JupiterPlugin {
  init: (props: {
    displayMode: 'integrated'
    integratedTargetId: string
    containerStyles: Record<string, string>
    formProps: { initialInputMint: string; initialOutputMint: string; referralAccount: string; referralFee: number }
  }) => Promise<unknown>
}

declare global {
  interface Window {
    Jupiter?: JupiterPlugin
  }
}

let loading: Promise<JupiterPlugin> | null = null

/** Loads Jupiter's script the first time someone swaps, so other visitors never download it. */
function loadPlugin(): Promise<JupiterPlugin> {
  if (window.Jupiter) return Promise.resolve(window.Jupiter)
  loading ??= new Promise<JupiterPlugin>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      // Lets the next attempt start over.
      loading = null
      script.remove()
      reject(new Error('Jupiter did not load'))
    }
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.Jupiter ? resolve(window.Jupiter) : fail())
    script.onerror = fail
    document.head.appendChild(script)
  })
  return loading
}

/**
 * Jupiter draws its form in a shadow root, out of reach of the page's CSS. Its colors come from
 * the --jupiter-plugin-* variables in index.css; this adds the site's font, square corners and
 * button. It leans on Jupiter's class names, so if they change the form only looks less like ours.
 */
const FORM_CSS = `
  /* Jupiter leaves its host element at auto height, which collapses the token list to nothing. */
  :host { display: block; height: 100%; }
  * { font-family: 'Outfit', ui-sans-serif, system-ui, sans-serif !important; }
  [class*='rounded']:not([class*='rounded-full']) { border-radius: 0 !important; }
  /* The drawer has its own title; "Powered by Jupiter" stays at the bottom. */
  img[alt='Plugin Branding'], img[alt='Plugin Branding'] + span { display: none; }
  button.bg-primary { background: var(--color-whalemo-accent) !important; color: var(--color-whalemo-on-accent) !important; }
  button.bg-primary:hover { filter: brightness(1.1); }
  .border-background, .border-background * { color: var(--color-whalemo-foreground) !important; }
  .border-background svg [stroke] { stroke: currentColor; }
  .border-background svg [fill]:not([fill='none']) { fill: currentColor; }
  /* The token list covers the form, so its background has to be solid. */
  .bg-black { background: var(--color-whalemo-bg) !important; }
  .webkit-scrollbar { scrollbar-width: thin; scrollbar-color: var(--color-whalemo-line) transparent; }
  div:has(> input[placeholder='Search']) { width: 100% !important; border: 1px solid var(--color-whalemo-line); }
  div:has(> input[placeholder='Search']):focus-within { border-color: var(--color-whalemo-teal) !important; }
  li { margin: 0 !important; max-height: 72px !important; background: transparent !important; border-bottom: 1px solid var(--color-whalemo-line); }
  li:hover { background: var(--color-whalemo-raised) !important; }
  li [class*='bg-black/'] { background: var(--color-whalemo-raised) !important; }
  .bg-module { box-shadow: none !important; }
  .bg-module:not(:focus-within) { border-color: var(--color-whalemo-line) !important; }
`

const START_TIMEOUT_MS = 20_000

/** Waits for Jupiter to draw the form in `target`, styling it as soon as its shadow root exists. */
function formReady(target: HTMLElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now()
    let styled = false
    const timer = window.setInterval(() => {
      const shadow = [...target.querySelectorAll('*')].find((element) => element.shadowRoot)?.shadowRoot
      if (shadow && !styled) {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(FORM_CSS)
        shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet]
        styled = true
      }
      if (shadow?.querySelector('form')) {
        window.clearInterval(timer)
        resolve()
      } else if (Date.now() - startedAt > START_TIMEOUT_MS) {
        window.clearInterval(timer)
        reject(new Error('Jupiter did not start'))
      }
    }, 50)
  })
}

/** Draws the swap form in `target` with SOL → this token filled in, replacing any earlier form. */
export async function mountJupiterSwap(target: HTMLElement, contract: string): Promise<void> {
  const jupiter = await loadPlugin()
  await jupiter.init({
    displayMode: 'integrated',
    integratedTargetId: target.id,
    containerStyles: { width: '100%', maxWidth: '100%', height: '100%', borderRadius: '0' },
    formProps: {
      initialInputMint: SOL_MINT,
      initialOutputMint: contract,
      referralAccount: REFERRAL_ACCOUNT,
      referralFee: SWAP_FEE_BPS,
    },
  })
  await formReady(target)
}
