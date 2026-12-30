import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { sellPercent } from '@/lib/jupiter-swap'

const PRESETS = [10, 25, 50, 75, 100]

/** The percentage typed, or null unless it is above 0 and at most 100. Takes "12.5" and "12,5". */
function parsePercent(text: string): number | null {
  const percent = Number(text.trim().replace(',', '.'))
  return percent > 0 && percent <= 100 ? percent : null
}

/**
 * "MAX · 50% · %" beside the balance being sold; the last one opens presets and a custom field.
 * `slot` sits inside Jupiter's form, so the styles are in FORM_CSS (lib/jupiter-swap), not Tailwind.
 */
export function SwapAmountPicker({ slot }: { slot: HTMLElement }) {
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const percent = parsePercent(custom)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!event.composedPath().includes(menuRef.current!)) setOpen(false)
    }
    // Runs before the drawer's own Escape handler, so the first press only closes this menu.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('pointerdown', onPointer, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const pick = (value: number) => {
    setOpen(false)
    void sellPercent(value)
  }

  return createPortal(
    <>
      <button type="button" onClick={() => pick(100)}>
        MAX
      </button>
      <span aria-hidden>·</span>
      <button type="button" onClick={() => pick(50)}>
        50%
      </button>
      <span aria-hidden>·</span>
      <div ref={menuRef}>
        <button type="button" aria-label="Choose a percentage" aria-expanded={open} onClick={() => setOpen(!open)}>
          %
        </button>
        {open ? (
          <div role="group" aria-label="Percentage of balance to sell" className="whalemo-amount-menu">
            <div>
              {PRESETS.map((preset) => (
                <button key={preset} type="button" onClick={() => pick(preset)}>
                  {preset}%
                </button>
              ))}
            </div>
            <div>
              <label>
                <input
                  value={custom}
                  onChange={(event) => setCustom(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return
                    // The field is inside Jupiter's form, which Enter would submit.
                    event.preventDefault()
                    if (percent) pick(percent)
                  }}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Custom"
                  aria-label="Custom percentage"
                />
                %
              </label>
              <button type="button" disabled={!percent} onClick={() => percent && pick(percent)}>
                Apply
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>,
    slot
  )
}
