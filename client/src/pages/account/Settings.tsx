import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Lock, UserRound } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAuth } from '@/providers/auth'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/form'
import { formatDate } from '@/lib/utils'

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  phone: z.string().trim().max(30).optional(),
})
type ProfileForm = z.infer<typeof profileSchema>

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    password: z
      .string()
      .min(10, 'Use at least 10 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
type PasswordForm = z.infer<typeof passwordSchema>

export function AccountSettingsPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const profile = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' },
  })

  const password = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  })

  const saveProfile = profile.handleSubmit(async (values) => {
    setProfileError('')
    try {
      await api.patch('/account/profile', values)
      toast.success('Profile updated')
    } catch (error) {
      setProfileError(errorMessage(error))
    }
  })

  const savePassword = password.handleSubmit(async (values) => {
    setPasswordError('')
    try {
      await api.post<{ message?: string }>('/account/password', values)
      toast.success('Password updated — please sign in again')
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      setPasswordError(errorMessage(error))
    }
  })

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Account settings</h1>
        <p className="mt-1.5 text-sm text-ink-muted">Manage how we contact you and keep your account secure.</p>
      </header>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold">
          <UserRound className="h-4 w-4 text-ink-muted" /> Profile
        </h2>
        <form onSubmit={saveProfile} className="mt-4 space-y-4" noValidate>
          {profileError ? <FormError>{profileError}</FormError> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="settings-name" error={profile.formState.errors.name?.message} required>
              <Input id="settings-name" autoComplete="name" {...profile.register('name')} />
            </Field>
            <Field label="Phone" htmlFor="settings-phone" hint="Optional — used only for delivery questions.">
              <Input id="settings-phone" autoComplete="tel" {...profile.register('phone')} />
            </Field>
          </div>
          <Field label="Email" htmlFor="settings-email" hint="Contact support to change the email on your account.">
            <Input id="settings-email" value={user?.email ?? ''} readOnly disabled />
          </Field>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-ink-faint">
              {user?.createdAt ? `Member since ${formatDate(user.createdAt)}` : ''}
              {user?.emailVerified === false ? ' · email not verified' : ''}
            </p>
            <Button type="submit" disabled={profile.formState.isSubmitting}>
              {profile.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save profile
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold">
          <Lock className="h-4 w-4 text-ink-muted" /> Password
        </h2>
        <form onSubmit={savePassword} className="mt-4 space-y-4" noValidate>
          {passwordError ? <FormError>{passwordError}</FormError> : null}
          <Field label="Current password" htmlFor="settings-current" error={password.formState.errors.currentPassword?.message} required>
            <Input id="settings-current" type="password" autoComplete="current-password" {...password.register('currentPassword')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="settings-new" error={password.formState.errors.password?.message} required>
              <Input id="settings-new" type="password" autoComplete="new-password" {...password.register('password')} />
            </Field>
            <Field label="Confirm new password" htmlFor="settings-confirm" error={password.formState.errors.confirmPassword?.message} required>
              <Input id="settings-confirm" type="password" autoComplete="new-password" {...password.register('confirmPassword')} />
            </Field>
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-ink-faint">Changing your password signs out other devices.</p>
            <Button type="submit" variant="outline" disabled={password.formState.isSubmitting}>
              {password.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Update password
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
