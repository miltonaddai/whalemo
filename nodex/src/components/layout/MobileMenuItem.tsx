import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MobileMenuItemProps {
  icon: LucideIcon
  children: ReactNode
  onClick: () => void
  /** Where the row links to. Without it the row is a button. */
  to?: string
  active?: boolean
  badge?: ReactNode
  className?: string
}

/** One row of the navbar's phone menu. */
export function MobileMenuItem({ icon: Icon, children, onClick, to, active = false, badge, className }: MobileMenuItemProps) {
  const rowClass = cn(
    'flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whalemo-teal/50',
    active ? 'bg-whalemo-accent text-whalemo-on-accent' : 'text-whalemo-foreground hover:bg-whalemo-raised',
    className
  )
  const content = (
    <>
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{children}</span>
      {badge}
    </>
  )
  return to ? (
    <Link to={to} onClick={onClick} aria-current={active ? 'page' : undefined} className={rowClass}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={rowClass}>
      {content}
    </button>
  )
}
