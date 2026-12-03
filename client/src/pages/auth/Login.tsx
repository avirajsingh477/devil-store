import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, LogIn } from 'lucide-react'
import { errorMessage } from '@/lib/api'
import { useAuth } from '@/providers/auth'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/form'

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})
type Form = z.infer<typeof schema>

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { email: 'dhruv.chaudhary578@gmail.com', password: '' } })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const result = await signIn(values.email, values.password)

      // If user has admin role, redirect to admin login instead
      if (result && ['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(result.role)) {
        setServerError('')
        // Store the original destination in session storage so admin can return after login
        sessionStorage.setItem('adminRedirectFrom', from ?? '/admin')
        navigate('/admin/login', { replace: true })
        return
      }

      // Customer login successful - navigate to account
      navigate(from ?? '/account', { replace: true })
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to see your orders, delivery details and support tickets."
      footer={
        <>
          <p>
            New here?{' '}
            <Link to="/register" className="font-medium text-ink underline underline-offset-4">
              Create an account
            </Link>
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Administrator?{' '}
            <Link to="/admin/login" className="font-medium text-ink underline underline-offset-4">
              Sign in as administrator
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError ? <FormError>{serverError}</FormError> : null}
        <Field label="Email" htmlFor="login-email" error={errors.email?.message} required>
          <Input id="login-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <Field
          label="Password"
          htmlFor="login-password"
          error={errors.password?.message}
          required
          action={
            <Link to="/forgot-password" className="text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline">
              Forgot password?
            </Link>
          }>
          <Input id="login-password" type="password" autoComplete="current-password" invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign in
        </Button>
      </form>
    </AuthShell>
  )
}