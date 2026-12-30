import { createPortal } from 'react-dom'
import { walletAppLinks } from '@/lib/wallet-links'

/**
 * Wallet apps to open the swap in, for phones. Like SwapAmountPicker, `slot` sits inside Jupiter's
 * form, so the styles are in FORM_CSS (lib/jupiter-swap).
 */
export function SwapWalletLinks({ slot, contract }: { slot: HTMLElement; contract: string }) {
  return createPortal(
    <>
      <p>Pick your wallet. This swap opens in its app, where you can connect.</p>
      {walletAppLinks(contract).map((wallet) => (
        <a key={wallet.name} href={wallet.href}>
          <img src={wallet.icon} alt="" width={32} height={32} />
          {wallet.name}
        </a>
      ))}
    </>,
    slot
  )
}
