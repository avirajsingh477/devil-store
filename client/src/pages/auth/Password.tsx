import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { KeyRound, Loader2, MailCheck } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/form'

const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email') })
type ForgotForm = z.infer<typeof forgotSchema>

export function ForgotPasswordPage() {
  const [sent, setSent] = useState('')
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const data = await api.post<{ message?: string }>('/auth/forgot-password', values)
      setSent(data.message ?? 'If that email exists, a reset link is on its way.')
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <AuthShell
      title="Reset your password"
      description="Enter the email on your account and we’ll send a secure, single-use reset link."
      footer={
        <p>
          Remembered it?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          <p className="flex items-center gap-2 font-medium">
            <MailCheck className="h-4 w-4" /> Check your inbox
          </p>
          <p className="mt-1 leading-relaxed">{sent}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {serverError ? <FormError>{serverError}</FormError> : null}
          <Field label="Email" htmlFor="forgot-email" error={errors.email?.message} required>
            <Input id="forgot-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register('email')} />
          </Field>
          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  )
}

const resetSchema = z
  .object({
    password: z
      .string()
      .min(10, 'Use at least 10 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
type ResetForm = z.infer<typeof resetSchema>

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [done, setDone] = useState(false)
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({ resolver: zodResolver(resetSchema), defaultValues: { password: '', confirmPassword: '' } })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      await api.post('/auth/reset-password', { token, ...values })
      setDone(true)
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <AuthShell
      title="Choose a new password"
      description="Reset links expire quickly and can only be used once."
      footer={
        <p>
          Need a new link?{' '}
          <Link to="/forgot-password" className="font-medium text-ink underline underline-offset-4">
            Request one
          </Link>
        </p>
      }
    >
      {!token ? (
        <FormError>This reset link is missing its token. Request a new link to continue.</FormError>
      ) : done ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-400">
            Your password has been updated. Sign in with your new password.
          </div>
          <Button asChild className="w-full" size="lg">
            <Link to="/login">Go to sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {serverError ? <FormError>{serverError}</FormError> : null}
          <Field label="New password" htmlFor="reset-password" error={errors.password?.message} hint="10+ characters, letters and numbers." required>
            <Input id="reset-password" type="password" autoComplete="new-password" invalid={Boolean(errors.password)} {...register('password')} />
          </Field>
          <Field label="Confirm password" htmlFor="reset-confirm" error={errors.confirmPassword?.message} required>
            <Input id="reset-confirm" type="password" autoComplete="new-password" invalid={Boolean(errors.confirmPassword)} {...register('confirmPassword')} />
          </Field>
          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
