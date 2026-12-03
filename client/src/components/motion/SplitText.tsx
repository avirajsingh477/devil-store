import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

type SplitTextProps = {
  text: string
  className?: string
  delay?: number
  /** Words that should be rendered in the brand accent colour. */
  highlight?: string[]
}

export function SplitText({ text, className, delay = 0, highlight = [] }: SplitTextProps) {
  const reduce = useReducedMotion()
  const words = text.split(' ')

  if (reduce) {
    return (
      <span className={className}>
        {words.map((word, index) => (
          <span key={`${word}-${index}`} className={cn('inline-block', highlight.includes(word) && 'text-brand')}>
            {word}
            {index < words.length - 1 ? '\u00A0' : ''}
          </span>
        ))}
      </span>
    )
  }

  return (
    <span className={cn('inline-block', className)} aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            aria-hidden
            className={cn('inline-block', highlight.includes(word) && 'text-brand')}
            initial={{ y: '110%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.75, delay: delay + index * 0.055, ease: [0.16, 1, 0.3, 1] }}
          >
            {word}
            {index < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
