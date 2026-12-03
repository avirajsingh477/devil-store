import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Loader2, MailWarning } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAuth } from '@/providers/auth'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/form'
import { toast } from 'sonner'

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { user, refresh } = useAuth()
  const [state, setState] = useState<'idle' | 'working' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState(user?.email ?? '')
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!token) {
      setState('idle')
      return
    }
    let active = true
    setState('working')
    api
      .post<{ message?: string }>('/auth/verify-email', { token })
      .then((data) => {
        if (!active) return
        setState('done')
        setMessage(data.message ?? 'Your email is confirmed.')
        void refresh()
      })
      .catch((error) => {
        if (!active) return
        setState('error')
        setMessage(errorMessage(error))
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const resend = async () => {
    if (!email.trim()) {
      toast.error('Enter the email you signed up with')
      return
    }
    setResending(true)
    try {
      const data = await api.post<{ message?: string }>('/auth/resend-verification', { email: email.trim().toLowerCase() })
      toast.success(data.message ?? 'Verification email sent')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthShell
      title="Confirm your email"
      description="Email confirmation keeps your orders and delivery details tied to an address you control."
      footer={
        <p>
          Back to{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4">
            sign in
          </Link>
        </p>
      }
    >
      {state === 'working' ? (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" /> Confirming your email…
        </p>
      ) : state === 'done' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-400">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{message}</p>
          </div>
          <Button asChild className="w-full">
            <Link to="/account">Go to my account</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {state === 'error' ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-brand/20 bg-brand-soft p-4 text-sm text-brand">
              <MailWarning className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{message}</p>
            </div>
          ) : (
            <p className="text-[15px] leading-relaxed text-ink-muted">
              Open the link from your welcome email to confirm your address. If it expired, request a new one below.
            </p>
          )}
          <div className="space-y-2">
            <label htmlFor="verify-email" className="text-[13px] font-medium text-ink">
              Email address
            </label>
            <Input id="verify-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          </div>
          <Button onClick={() => void resend()} disabled={resending} className="w-full">
            {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Resend verification email
          </Button>
        </div>
      )}
    </AuthShell>
  )
}
