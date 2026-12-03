import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Lock } from 'lucide-react'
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

export function AdminLoginPage() {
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
      const data = await signIn(values.email, values.password, true)

      if (data) {
        setServerError('')
        navigate(from ?? '/admin', { replace: true })
      }
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <AuthShell
      title="Administrator Login"
      description="Sign in to access the Devil Store admin panel"
      footer={
        <p>
          Already have a storefront account?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4">
            Sign in as customer
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError ? <FormError>{serverError}</FormError> : null}
        <Field
          label="Email"
          htmlFor="admin-login-email"
          error={errors.email?.message}
          required>
          <Input id="admin-login-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <Field
          label="Password"
          htmlFor="admin-login-password"
          error={errors.password?.message}
          required>
          <Input id="admin-login-password" type="password" autoComplete="current-password" invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
          Sign in
        </Button>
      </form>
    </AuthShell>
  )
}