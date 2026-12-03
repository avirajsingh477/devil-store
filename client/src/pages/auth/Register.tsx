import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, UserPlus } from 'lucide-react'
import { errorMessage } from '@/lib/api'
import { useAuth } from '@/providers/auth'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/form'

const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(80),
    email: z.string().trim().toLowerCase().email('Enter a valid email').max(190),
    password: z
      .string()
      .min(10, 'Use at least 10 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
type Form = z.infer<typeof schema>

export function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const result = await signUp(values)
      if (result.message) setNotice(result.message)
      navigate('/account', { replace: true })
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <AuthShell
      title="Create your account"
      description="Track orders, receive delivery details and manage support tickets in one place."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError ? <FormError>{serverError}</FormError> : null}
        {notice ? (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-400">{notice}</div>
        ) : null}
        <Field label="Full name" htmlFor="register-name" error={errors.name?.message} required>
          <Input id="register-name" autoComplete="name" invalid={Boolean(errors.name)} {...register('name')} />
        </Field>
        <Field label="Email" htmlFor="register-email" error={errors.email?.message} required>
          <Input id="register-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="register-password" error={errors.password?.message} hint="10+ characters, letters and numbers." required>
            <Input id="register-password" type="password" autoComplete="new-password" invalid={Boolean(errors.password)} {...register('password')} />
          </Field>
          <Field label="Confirm password" htmlFor="register-confirm" error={errors.confirmPassword?.message} required>
            <Input id="register-confirm" type="password" autoComplete="new-password" invalid={Boolean(errors.confirmPassword)} {...register('confirmPassword')} />
          </Field>
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Create account
        </Button>
        <p className="text-center text-xs leading-relaxed text-ink-faint">
          By creating an account you agree to our{' '}
          <Link to="/policies/terms" className="underline underline-offset-2 hover:text-ink">
            terms
          </Link>{' '}
          and{' '}
          <Link to="/policies/privacy" className="underline underline-offset-2 hover:text-ink">
            privacy policy
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  )
}
