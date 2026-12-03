import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { staggerChild, staggerParent } from './Reveal'
import { cn } from '@/lib/utils'

export function Stagger({ children, className, once = true }: { children: ReactNode; className?: string; once?: boolean }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={cn(className)}
      variants={staggerParent}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: '-60px' }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div className={cn(className)} variants={staggerChild}>
      {children}
    </motion.div>
  )
}
