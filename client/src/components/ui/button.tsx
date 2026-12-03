import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:translate-y-px',
  {
    variants: {
      variant: {
        default:
          'border border-[#B80000] bg-brand-deep text-white shadow-[0_1px_2px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-[#CF0000] hover:bg-[#E00000] active:bg-[#B80000]',
        brand:
          'border border-[#B80000] bg-brand-deep text-white shadow-[0_1px_2px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-[#CF0000] hover:bg-[#E00000] active:bg-[#B80000]',
        outline:
          'border border-line-strong bg-transparent text-ink hover:border-ink-faint/60 hover:bg-surface-alt hover:text-ink',
        subtle:
          'border border-line bg-surface-alt text-ink hover:bg-surface-sunken',
        ghost: 'text-ink-muted hover:bg-surface-alt hover:text-ink',
        link: 'h-auto rounded-none p-0 text-ink underline-offset-4 hover:underline hover:text-brand',
        danger:
          'border border-[#A82121] bg-[#8B0000] text-white shadow-[0_1px_2px_rgba(0,0,0,0.5)] hover:bg-[#A00000] active:bg-[#780000]',
      },
      size: {
        sm: 'h-9 px-3.5 text-sm',
        default: 'h-11 px-5',
        lg: 'h-12 px-6 text-[15px]',
        icon: 'h-10 w-10',
        'icon-sm': 'h-8 w-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Component = asChild ? Slot : 'button'
    return (
      <Component
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { buttonVariants }