import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useAuth } from '@/providers/auth'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/data'
import { Field, Input, Label, Textarea } from '@/components/ui/form'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import type { StoreSettings } from '@/lib/types'

type SettingsForm = StoreSettings

export function AdminSettingsPage() {
  const { reload: reloadStore } = useStore()
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => api.get<{ settings: StoreSettings }>('/admin/settings'), [])
  const [form, setForm] = useState<SettingsForm | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (data?.settings) setForm(data.settings)
  }, [data])

  if (loading || (!form && !error)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (error || !form) return <p className="text-sm text-brand">{error ?? 'Settings could not be loaded.'}</p>

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => setForm({ ...form, [key]: value })
  const setSocial = (key: keyof StoreSettings['socials'], value: string) => setForm({ ...form, socials: { ...form.socials, [key]: value } })
  const setPolicy = (key: keyof StoreSettings['policies'], value: string) => setForm({ ...form, policies: { ...form.policies, [key]: value } })
  const setHomepage = (key: keyof StoreSettings['homepage'], value: string | boolean) =>
    setForm({ ...form, homepage: { ...form.homepage, [key]: value } })

  const save = async () => {
    setBusy(true)
    try {
      await api.patch('/admin/settings', {
        ...form,
        announcement: form.announcement ?? '',
        announcementLink: form.announcementLink ?? '',
        footerNote: form.footerNote ?? '',
        logoUrl: form.logoUrl ?? '',
        faviconUrl: form.faviconUrl ?? '',
      })
      toast.success('Settings saved')
      reload()
      reloadStore()
    } catch (saveError) {
      toast.error(errorMessage(saveError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      className="space-y-5"
    >
      <AdminPageHeader
        title="Settings"
        description="Store identity, checkout behaviour, homepage copy and policies."
        actions={
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save settings
          </Button>
        }
      />

      {user?.isOwner ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <span className="brand-chip flex h-10 w-10 items-center justify-center rounded-xl text-white">
              <CreditCard className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-[15px] font-semibold">Payment gateways</h2>
              <p className="text-xs text-ink-faint">Configure FAM Gateway credentials, environment and webhook.</p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/settings/payment-gateways">FAM Gateway settings</Link>
          </Button>
        </section>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Store identity</h2>
          <div className="mt-3 space-y-3.5">
            <Field label="Store name" htmlFor="set-name" required>
              <Input id="set-name" value={form.storeName} onChange={(event) => set('storeName', event.target.value)} />
            </Field>
            <Field label="Tagline" htmlFor="set-tagline">
              <Input id="set-tagline" value={form.tagline} onChange={(event) => set('tagline', event.target.value)} />
            </Field>
            <Field label="Support email" htmlFor="set-support" required>
              <Input id="set-support" type="email" value={form.supportEmail} onChange={(event) => set('supportEmail', event.target.value)} />
            </Field>
            <Field label="Footer note" htmlFor="set-footer">
              <Textarea id="set-footer" rows={2} value={form.footerNote ?? ''} onChange={(event) => set('footerNote', event.target.value)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Currency code" htmlFor="set-currency">
                <Input id="set-currency" value={form.currency} maxLength={3} onChange={(event) => set('currency', event.target.value.toUpperCase())} />
              </Field>
              <Field label="Currency symbol" htmlFor="set-symbol">
                <Input id="set-symbol" value={form.currencySymbol} maxLength={4} onChange={(event) => set('currencySymbol', event.target.value)} />
              </Field>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Announcement bar</h2>
          <div className="mt-3 space-y-3.5">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <span className="text-[13px] font-medium">Show announcement</span>
              <Switch checked={form.announcementEnabled} onCheckedChange={(checked) => set('announcementEnabled', checked)} />
            </div>
            <Field label="Message" htmlFor="set-announcement">
              <Input id="set-announcement" value={form.announcement ?? ''} onChange={(event) => set('announcement', event.target.value)} />
            </Field>
            <Field label="Link" htmlFor="set-announcement-link" hint="Internal path or full URL.">
              <Input id="set-announcement-link" value={form.announcementLink ?? ''} onChange={(event) => set('announcementLink', event.target.value)} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Checkout</h2>
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <div>
                <p className="text-[13px] font-medium">Guest checkout</p>
                <p className="text-xs text-ink-faint">Allow orders without an account.</p>
              </div>
              <Switch checked={form.guestCheckout} onCheckedChange={(checked) => set('guestCheckout', checked)} />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <div>
                <p className="text-[13px] font-medium">Maintenance mode</p>
                <p className="text-xs text-ink-faint">Blocks new orders while you work on the store.</p>
              </div>
              <Switch checked={form.maintenanceMode} onCheckedChange={(checked) => set('maintenanceMode', checked)} />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Homepage</h2>
          <div className="mt-3 space-y-3.5">
            <Field label="Hero eyebrow" htmlFor="set-hero-eyebrow">
              <Input id="set-hero-eyebrow" value={form.homepage.heroEyebrow ?? ''} onChange={(event) => setHomepage('heroEyebrow', event.target.value)} />
            </Field>
            <Field label="Hero title" htmlFor="set-hero-title">
              <Input id="set-hero-title" value={form.homepage.heroTitle ?? ''} onChange={(event) => setHomepage('heroTitle', event.target.value)} />
            </Field>
            <Field label="Hero description" htmlFor="set-hero-description">
              <Textarea id="set-hero-description" rows={2} value={form.homepage.heroDescription ?? ''} onChange={(event) => setHomepage('heroDescription', event.target.value)} />
            </Field>
            <Field label="Featured product slug" htmlFor="set-featured" hint="The product spotlighted on the home page.">
              <Input id="set-featured" value={form.homepage.featuredProductSlug ?? ''} onChange={(event) => setHomepage('featuredProductSlug', event.target.value)} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Social links</h2>
          <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
            <Field label="Discord" htmlFor="set-discord">
              <Input id="set-discord" value={form.socials.discord ?? ''} onChange={(event) => setSocial('discord', event.target.value)} />
            </Field>
            <Field label="X" htmlFor="set-x">
              <Input id="set-x" value={form.socials.x ?? ''} onChange={(event) => setSocial('x', event.target.value)} />
            </Field>
            <Field label="Instagram" htmlFor="set-instagram">
              <Input id="set-instagram" value={form.socials.instagram ?? ''} onChange={(event) => setSocial('instagram', event.target.value)} />
            </Field>
            <Field label="YouTube" htmlFor="set-youtube">
              <Input id="set-youtube" value={form.socials.youtube ?? ''} onChange={(event) => setSocial('youtube', event.target.value)} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4 xl:col-span-2">
          <h2 className="font-display text-[15px] font-semibold">Policies</h2>
          <p className="mt-1 text-xs text-ink-faint">Rendered on /policies/terms, /policies/privacy and /policies/refunds. Basic Markdown headings and paragraphs are supported.</p>
          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            {(
              [
                ['terms', 'Terms of service'],
                ['privacy', 'Privacy policy'],
                ['refunds', 'Refund policy'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={`policy-${key}`}>{label}</Label>
                <Textarea
                  id={`policy-${key}`}
                  rows={10}
                  className="mt-1.5 text-sm leading-relaxed"
                  value={form.policies[key] ?? ''}
                  onChange={(event) => setPolicy(key, event.target.value)}
                />
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save settings
        </Button>
      </div>
    </form>
  )
}
