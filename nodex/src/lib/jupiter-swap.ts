/**
 * Swaps inside WhaleMo with Jupiter Plugin, Jupiter's own swap form (it brings its own wallet
 * connection). Jupiter's referral program only pays on swaps made through an integration like
 * this one, not on links to jup.ag. Docs: https://developers.jup.ag/docs/tool-kits/plugin.md
 */

import { hasWallet, isPhone } from '@/lib/wallet-links'
import type { SwapToken } from '@/stores/swapStore'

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

  /* Unverified-token badge: small, over the top left of the token's image. */
  span.relative:has(> svg.absolute.text-warning) { display: block; }
  svg.absolute.text-warning { inset: -4px auto auto -5px; width: 12px; height: 12px; }
  li svg.absolute.text-warning { inset: -1px auto auto -1px; width: 14px; height: 14px; }

  /* Token warnings, shown on hover. The full-screen shade behind them stays invisible. */
  #tooltip { background: none !important; backdrop-filter: none !important; }
  #tooltip > div { background: var(--color-whalemo-raised) !important; border: 1px solid var(--color-whalemo-line); padding: 12px; }
  #tooltip span { color: var(--color-whalemo-foreground); }
  #tooltip span + span { color: var(--color-whalemo-muted); }
  #tooltip + .fixed { opacity: 0 !important; }

  /* SwapWalletLinks. It takes the place of the "No wallet found" message and the count of wallets. */
  .whalemo-wallets { display: flex; flex-direction: column; gap: 8px; }
  .whalemo-wallets p { margin-bottom: 4px; font-size: 13px; color: var(--color-whalemo-muted); }
  .whalemo-wallets a { display: flex; align-items: center; gap: 12px; padding: 12px; font-size: 14px; font-weight: 600; color: var(--color-whalemo-foreground); background: var(--color-whalemo-surface); border: 1px solid var(--color-whalemo-line); }
  .whalemo-wallets a:hover, .whalemo-wallets a:active { border-color: var(--color-whalemo-teal); }
  .whalemo-wallets + :not(.grid) { display: none; }
  .whalemo-wallets + .grid { margin-top: 8px; grid-template-columns: 1fr; }
  div:has(+ .whalemo-wallets) h1 { font-size: 0; }
  div:has(+ .whalemo-wallets) h1::before { content: 'Connect a wallet'; font-size: 14px; }

  /* SwapAmountPicker */
  .whalemo-amount { display: flex; flex-shrink: 0; align-items: center; gap: 4px; margin: 0 10px 0 auto; padding-left: 8px; color: var(--color-whalemo-muted); }
  .whalemo-amount + div { min-width: 0; white-space: nowrap; }
  .whalemo-amount + div svg { flex-shrink: 0; }
  .whalemo-amount + div span:last-child { overflow: hidden; text-overflow: ellipsis; }
  .whalemo-amount button { padding: 2px; font-weight: 600; color: var(--color-whalemo-foreground); }
  .whalemo-amount button:hover, .whalemo-amount button[aria-expanded='true'] { color: var(--color-whalemo-teal); }
  .whalemo-amount button:focus-visible { outline: 1px solid var(--color-whalemo-teal); }
  /* The menu lines up with the card's edge, so a long balance can't push it off a phone screen. */
  div:has(> .whalemo-amount) { position: relative; }
  .whalemo-amount-menu { position: absolute; top: calc(100% + 6px); right: 0; z-index: 30; width: 260px; padding: 10px; background: var(--color-whalemo-raised); border: 1px solid var(--color-whalemo-line); box-shadow: 0 12px 32px rgb(0 0 0 / 0.35); }
  .whalemo-amount-menu > div { display: flex; gap: 6px; }
  .whalemo-amount-menu > div + div { margin-top: 8px; }
  .whalemo-amount-menu button { height: 32px; border: 1px solid var(--color-whalemo-line); background: var(--color-whalemo-bg); }
  .whalemo-amount-menu button:hover { border-color: var(--color-whalemo-teal); }
  .whalemo-amount-menu > div:first-child button { flex: 1; }
  .whalemo-amount-menu > div + div button { padding: 0 14px; }
  .whalemo-amount-menu button:disabled { opacity: 0.5; pointer-events: none; }
  .whalemo-amount-menu label { display: flex; flex: 1; min-width: 0; align-items: center; height: 32px; padding: 0 10px; background: var(--color-whalemo-bg); border: 1px solid var(--color-whalemo-line); }
  .whalemo-amount-menu label:focus-within { border-color: var(--color-whalemo-teal); }
  .whalemo-amount-menu input { flex: 1; min-width: 0; background: transparent; outline: none; font-size: 13px; color: var(--color-whalemo-foreground); }
  @media (pointer: coarse) { .whalemo-amount-menu input { font-size: 16px; } }
`

let form: ShadowRoot | null = null
let formChanges: MutationObserver | null = null

/** The "Selling" card: its amount field, and the balance, which fills in the most you can sell when clicked. */
function sellSide() {
  const card = form?.querySelector('form .bg-module')
  return {
    input: card?.querySelector<HTMLInputElement>('input[inputmode="decimal"]:not(.whalemo-amount *)'),
    balance: card?.firstElementChild?.querySelector<HTMLElement>(':scope > .cursor-pointer'),
  }
}

/** Elements of ours inside Jupiter's form. SwapDrawer draws in them; this file puts them in place. */
export interface SwapSlots {
  /** For SwapAmountPicker. */
  amount: HTMLElement
  /** For SwapWalletLinks. */
  wallets: HTMLElement
}

export function createSwapSlots(): SwapSlots {
  const slot = (className: string) => Object.assign(document.createElement('div'), { className })
  return { amount: slot('whalemo-amount'), wallets: slot('whalemo-wallets') }
}

/** Beside the balance being sold, unless there is nothing to sell. */
function placeAmount(slot: HTMLElement) {
  const { balance } = sellSide()
  if (!balance || !/[1-9]/.test(balance.querySelector('span')?.textContent ?? '')) slot.remove()
  else if (balance.previousSibling !== slot) balance.before(slot)
}

/**
 * At the top of Jupiter's wallet list, on phones where it has no real wallet to offer. Inside a
 * wallet app's browser that wallet is in the list, so the links stay out. "Mobile Wallet Adapter"
 * is Android's own way to reach wallet apps; it is always listed there, installed wallet or not.
 */
function placeWallets(slot: HTMLElement) {
  const heading = [...(form?.querySelectorAll('h1') ?? [])].find((h1) => h1.textContent?.startsWith('Available Wallets'))
  const header = heading?.parentElement
  const listed = [...(header?.parentElement?.querySelectorAll('.grid h2') ?? [])]
  if (!header || !isPhone() || listed.some((wallet) => wallet.textContent !== 'Mobile Wallet Adapter')) slot.remove()
  else if (header.nextSibling !== slot) header.after(slot)
}

/** Checks until `check` gives something truthy, and returns it; undefined if the time runs out. */
async function until<T>(check: () => T, timeoutMs: number): Promise<T | undefined> {
  for (const deadline = Date.now() + timeoutMs; Date.now() < deadline; ) {
    const result = check()
    if (result) return result
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

/**
 * Picks a wallet in Jupiter's form for the user, who chose it before a link brought them into its
 * app. The wallet may still ask them to approve. Without that wallet here, the form stays as it is.
 */
export async function connectWallet(name: string): Promise<void> {
  // Wallets can add themselves a moment after the page loads.
  if (!(await until(() => hasWallet(name), 4000))) return
  const connect = [...(form?.querySelectorAll('button') ?? [])].find((button) => button.textContent === 'Connect Wallet')
  // No such button: Jupiter has already reconnected the wallet used last time.
  connect?.click()
  if (!connect) return
  const listed = await until(() => [...(form?.querySelectorAll('.grid h2') ?? [])].find((wallet) => wallet.textContent === name), 2000)
  listed?.closest('button')?.click()
}

function typeAmount(input: HTMLInputElement, value: string) {
  // React ignores a value set on the element directly; this is what typing looks like to it.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * Fills in a percentage of the balance. It starts from Jupiter's own maximum, which is exact and
 * for SOL keeps 0.01 back for network fees.
 */
export async function sellPercent(percent: number): Promise<void> {
  const { input, balance } = sellSide()
  if (!input || !balance) return
  // Emptied first, so what appears next is surely the maximum and not an amount typed earlier.
  typeAmount(input, '')
  balance.click()
  if (percent === 100) return
  await until(() => input.value, 1000)
  // Jupiter writes numbers the way the browser's language does.
  const decimal = new Intl.NumberFormat(navigator.languages[0] ?? navigator.language).format(1.1).charAt(1)
  const [whole, fraction = ''] = input.value.split(decimal).map((part) => part.replace(/\D/g, ''))
  if (!whole) return
  // Whole-number math, as balances can have more digits than a float holds. Jupiter cuts extra decimals.
  const scale = fraction.length + 4
  const amount = (BigInt(whole + fraction) * BigInt(Math.round(percent * 100))).toString().padStart(scale + 1, '0')
  typeAmount(input, `${amount.slice(0, -scale)}${decimal}${amount.slice(-scale).replace(/0+$/, '')}`)
}

const START_TIMEOUT_MS = 20_000

/** Waits for Jupiter to draw the form in `target`, styling it as soon as its shadow root exists. */
function formReady(target: HTMLElement, slots: SwapSlots): Promise<void> {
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
        form = shadow
        formChanges?.disconnect()
        formChanges = new MutationObserver(() => {
          placeAmount(slots.amount)
          placeWallets(slots.wallets)
        })
        formChanges.observe(shadow, { childList: true, characterData: true, subtree: true })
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
export async function mountJupiterSwap(target: HTMLElement, contract: string, slots: SwapSlots): Promise<void> {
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
  await formReady(target, slots)
}

/** Name and image of a token, for swaps opened from a link. Falls back to its shortened address. */
export async function swapToken(contract: string): Promise<SwapToken> {
  const fallback = { contract, symbol: `${contract.slice(0, 4)}…${contract.slice(-4)}` }
  try {
    const response = await fetch(`https://lite-api.jup.ag/ultra/v1/search?query=${contract}`, { signal: AbortSignal.timeout(4000) })
    const tokens = (await response.json()) as { id: string; symbol: string; icon?: string }[]
    const token = tokens.find((candidate) => candidate.id === contract)
    return token ? { contract, symbol: token.symbol, imageUrl: token.icon } : fallback
  } catch {
    return fallback
  }
}
