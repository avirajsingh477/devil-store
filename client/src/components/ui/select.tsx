import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SelectOption = { value: string; label: string }

export type SelectProps = {
  value: string
  onValueChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
  name?: string
  'aria-label'?: string
}

/**
 * Dark select. Uses a native control so options with an empty value keep
 * working exactly as before, while matching the shared form styling.
 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder,
  className,
  disabled,
  id,
  name,
  'aria-label': ariaLabel,
}: SelectProps) {
  return (
    <div className={cn('relative inline-flex h-11 w-full items-center', className)}>
      <select
        id={id}
        name={name}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(event) => onValueChange(event.target.value)}
        className={cn(
          'h-full w-full cursor-pointer appearance-none rounded-xl border border-line bg-surface-sunken py-0 pl-3.5 pr-9 text-sm text-ink transition-colors hover:border-line-strong focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60',
          !value && 'text-ink-faint',
        )}
      >
        {placeholder ? (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-surface text-ink">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-ink-muted" aria-hidden />
    </div>
  )
}