import { useState } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'senior'

const VARIANT: Record<Variant, string> = {
  // 흰 글씨를 얹는 주황은 600/700만. 500은 대비 2.9:1로 AA 미달이라 장식 전용.
  primary: 'bg-heart-600 text-white hover:bg-heart-700',
  secondary: 'bg-surface text-ink border border-line hover:bg-heart-50',
  ghost: 'text-ink-soft hover:bg-heart-50',
  senior: 'bg-heart-700 text-white hover:bg-heart-800 min-h-16 text-senior-btn',
}

export function Button({
  variant = 'secondary',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; fullWidth?: boolean }) {
  return (
    <button
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5
                  font-semibold transition active:scale-[.99]
                  disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100
                  ${VARIANT[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-soft">{label}</span>
      {children}
    </label>
  )
}

const INPUT =
  'w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-ink tabular-nums ' +
  'transition focus:border-heart-400'

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${INPUT} ${props.className ?? ''}`} />
}

export function Metric({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-ink-soft">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{value}</dd>
    </div>
  )
}

type CalloutKind = 'success' | 'info' | 'warning' | 'error'

const CALLOUT: Record<CalloutKind, string> = {
  success: 'bg-ok-bg text-ok-fg border-ok-line',
  info: 'bg-info-bg text-info-fg border-info-line',
  warning: 'bg-warn-bg text-warn-fg border-warn-line',
  error: 'bg-bad-bg text-bad-fg border-bad-line',
}

export function Callout({
  kind = 'info',
  children,
  className = '',
}: {
  kind?: CalloutKind
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${CALLOUT[kind]} ${className}`}>
      {children}
    </div>
  )
}

/** st.expander 대체. 기본은 접힌 상태, open 을 주면 제어 컴포넌트가 된다. */
export function Expander({
  title,
  children,
  open,
  onToggle,
  defaultOpen = false,
}: {
  title: ReactNode
  children: ReactNode
  open?: boolean
  onToggle?: (open: boolean) => void
  defaultOpen?: boolean
}) {
  // React 에는 <details defaultOpen> 이 없다. 내부 상태로 열림을 들고 있다가,
  // open prop 이 넘어오면 그쪽이 이긴다.
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isOpen = open ?? internalOpen
  return (
    <details
      className="group overflow-hidden rounded-card border border-line bg-surface"
      open={isOpen}
      onToggle={(e) => {
        const v = (e.currentTarget as HTMLDetailsElement).open
        setInternalOpen(v)
        onToggle?.(v)
      }}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 font-medium text-ink marker:content-none">
        <span className="text-ink-faint transition group-open:rotate-90">▸</span>
        <span className="flex-1">{title}</span>
      </summary>
      <div className="border-t border-line px-5 py-4">{children}</div>
    </details>
  )
}

export function Spinner({ label }: { label: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-ink-soft" role="status">
      <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity=".25" />
        <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {label}
    </span>
  )
}
