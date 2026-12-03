export function SnowflakeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        <path d="M12 2.5v19M3.8 7.25l16.4 9.5M20.2 7.25l-16.4 9.5" />
        <path d="M9.4 4.2 12 6.6l2.6-2.4M9.4 19.8 12 17.4l2.6 2.4" />
        <path d="m4.9 8.9 3.3-.6-.4-3.3M19.1 15.1l-3.3.6.4 3.3M4.9 15.1l3.3.6-.4 3.3M19.1 8.9l-3.3-.6.4-3.3" />
      </g>
    </svg>
  )
}
