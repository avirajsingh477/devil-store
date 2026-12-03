import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  KeyRound,
  Loader2,
  PlugZap,
  Save,
  ShieldCheck,
  ShieldX,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useAuth } from '@/providers/auth'
import { Button } from '@/components/ui/button'
import { Badge, Skeleton } from '@/components/ui/data'
import { Field, Input, Label } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { formatDate } from '@/lib/utils'
import type { FamGatewayConfig } from '@/lib/types'

type FormState = {
  enabled: boolean
  environment: 'TEST' | 'PRODUCTION'
  endpoint: string
  apiKey: string
  inrPerUnit: string
  webhookUrl: string
}

type TestResult = { ok: boolean; message: string; latencyMs?: number }

export function AdminPaymentGatewaysPage() {
  const { user } = useAuth()
  const isOwner = Boolean(user?.isOwner)
  const { data, loading, error, reload } = useAsync(
    () => api.get<{ config: FamGatewayConfig; ready: boolean }>('/admin/payments/fam'),
    [],
  )
  const config = data?.config ?? null
  const [form, setForm] = useState<FormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)

  useEffect(() => {
    if (!config) return
    setForm({
      enabled: config.enabled,
      environment: config.environment,
      endpoint: config.endpoint,
      apiKey: '',
      inrPerUnit: config.inrPerUnit ? String(config.inrPerUnit) : '',
      webhookUrl: config.webhookUrl,
    })
    setTestResult(null)
  }, [config])

  if (!isOwner) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-brand/25 bg-brand-soft p-6 text-center">
        <ShieldX className="mx-auto h-8 w-8 text-brand" aria-hidden />
        <h1 className="mt-3 font-display text-lg font-semibold">Owner access required</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Payment gateway credentials can only be managed by the Main Owner or Second Owner.
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/admin/settings">Back to settings</Link>
        </Button>
      </div>
    )
  }

  if (loading || (!form && !error)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (error || !form || !config) {
    return (
      <div className="rounded-xl border border-brand/25 bg-brand-soft p-5 text-sm text-brand">
        {error ?? 'Gateway settings could not be loaded.'}
      </div>
    )
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm({ ...form, [key]: value })
  const rate = Number(form.inrPerUnit)
  const rateValid = Number.isFinite(rate) && rate > 0
  const ready = config.enabled && config.configured && rateValid
  const status = !config.configured
    ? { tone: 'warning' as const, label: 'Not connected', detail: 'Add your FAM Gateway API key to finish setup.' }
    : !config.enabled
      ? { tone: 'neutral' as const, label: 'Disabled', detail: 'Credentials are saved, but checkout does not offer FAM Gateway.' }
      : !rateValid
        ? { tone: 'warning' as const, label: 'Incomplete', detail: 'Set the store-currency → INR rate so UPI amounts can be calculated.' }
        : { tone: 'success' as const, label: 'Ready at checkout', detail: 'FAM Gateway is offered to customers and uses the saved credentials.' }

  const save = async () => {
    setSaving(true)
    setTestResult(null)
    try {
      await api.patch('/admin/payments/fam', {
        enabled: form.enabled,
        environment: form.environment,
        endpoint: form.endpoint,
        // Empty means "keep the saved key"; it is never sent back to us.
        apiKey: form.apiKey,
        inrPerUnit: rateValid ? rate : 0,
        webhookUrl: form.webhookUrl,
      })
      toast.success(config.configured && !form.apiKey ? 'Gateway settings saved' : 'FAM Gateway configuration saved')
      setForm({ ...form, apiKey: '' })
      reload()
    } catch (saveError) {
      toast.error(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const test = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const result = await api.post<TestResult>('/admin/payments/fam/test', {
        apiKey: form.apiKey,
        endpoint: form.endpoint,
      })
      setTestResult(result)
      if (result.ok) toast.success('Connection verified')
      else toast.error('Connection test failed')
    } catch (testError) {
      setTestResult({ ok: false, message: errorMessage(testError) })
    } finally {
      setTesting(false)
    }
  }

  const copyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(config.webhookUrl)
      toast.success('Webhook URL copied')
    } catch {
      toast.error('Could not copy — select the URL manually.')
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        breadcrumb="Settings → Payment gateways"
        title="FAM Gateway"
        description="Connect your FAM Gateway merchant account. Credentials are encrypted on the server and never returned to this page in full."
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link to="/admin/settings">
              <ArrowLeft className="h-3.5 w-3.5" /> Settings
            </Link>
          </Button>
        }
      />

      {/* Status */}
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="brand-chip flex h-10 w-10 items-center justify-center rounded-xl text-white">
                <CreditCard className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-display text-[15px] font-semibold">FAM Gateway · UPI</p>
                <p className="text-xs text-ink-faint">Hosted UPI checkout · settles in INR</p>
              </div>
            </div>
            <Badge tone={status.tone}>
              {status.tone === 'success' ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {status.label}
            </Badge>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ink-muted">{status.detail}</p>

          <dl className="mt-4 grid gap-3 border-t border-line pt-4 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-ink-faint">Environment</dt>
              <dd className="mt-0.5 font-medium">
                {config.environment === 'PRODUCTION' ? 'Production' : 'Test'}
              </dd>
            </div>
            <div>
              <dt className="text-ink-faint">API key</dt>
              <dd className="mt-0.5 font-mono text-xs">
                {config.apiKeyHint ? config.apiKeyHint : <span className="text-amber-400">not saved</span>}
              </dd>
            </div>
            <div>
              <dt className="text-ink-faint">Endpoint</dt>
              <dd className="mt-0.5 break-all font-mono text-xs">{config.endpoint}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">Last updated</dt>
              <dd className="mt-0.5">{config.updatedAt ? formatDate(config.updatedAt, true) : 'Never'}</dd>
            </div>
          </dl>

          {!ready ? (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-300">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                FAM Gateway is not usable at checkout until the API key and the INR rate are set. Checkout will show
                “no payment method” rather than a broken gateway.
              </span>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-display text-[15px] font-semibold">Webhook</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-faint">
            FAM signs every delivery with HMAC-SHA256 using the merchant API key. Configure this exact URL in your
            FAM dashboard. Localhost is rejected by FAM’s SSRF firewall, so use a public HTTPS host in production.
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-surface-sunken px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{config.webhookUrl}</code>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => void copyWebhook()} aria-label="Copy webhook URL">
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <a
            href={config.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Official FAM documentation <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </section>

      {/* Configuration form */}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
        className="rounded-xl border border-line bg-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-[15px] font-semibold">Configuration</h2>
            <p className="mt-0.5 text-xs text-ink-faint">
              Only the merchant API key is required — FAM documents no separate secret key or merchant ID.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-ink-muted">Enable at checkout</span>
            <Switch checked={form.enabled} onCheckedChange={(checked) => set('enabled', checked)} />
          </div>
        </div>

        <div className="grid gap-5 px-5 py-5 lg:grid-cols-2">
          <Field
            label="API key"
            htmlFor="fam-api-key"
            hint={
              config.apiKeyHint
                ? `Saved: ${config.apiKeyHint}. Leave blank to keep the current key.`
                : 'From your FAM dashboard → API keys. Sent only to this server.'
            }
          >
            <Input
              id="fam-api-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder={config.apiKeyHint ? '•••••••• (unchanged)' : 'fg_live_…'}
              value={form.apiKey}
              onChange={(event) => set('apiKey', event.target.value)}
            />
          </Field>

          <Field label="API environment" htmlFor="fam-env" hint="FAM documents one production host; Test is a label for your own test key.">
            <Select
              id="fam-env"
              value={form.environment}
              onValueChange={(value) => set('environment', value === 'PRODUCTION' ? 'PRODUCTION' : 'TEST')}
              options={[
                { value: 'TEST', label: 'Test' },
                { value: 'PRODUCTION', label: 'Production' },
              ]}
            />
          </Field>

          <Field
            label="API endpoint"
            htmlFor="fam-endpoint"
            hint="Official base URL. Keep this value unless FAM publishes a different host."
          >
            <Input
              id="fam-endpoint"
              value={form.endpoint}
              onChange={(event) => set('endpoint', event.target.value)}
              placeholder="https://famgateway.in"
            />
          </Field>

          <Field
            label={`INR rate (INR per 1 ${config ? 'unit of store currency' : 'unit'})`}
            htmlFor="fam-rate"
            hint="FAM settles UPI in INR only, so order totals are converted with this rate."
          >
            <Input
              id="fam-rate"
              inputMode="decimal"
              placeholder="83.00"
              value={form.inrPerUnit}
              onChange={(event) => set('inrPerUnit', event.target.value)}
              invalid={form.inrPerUnit !== '' && !rateValid}
            />
          </Field>

          <Field
            label="Webhook URL"
            htmlFor="fam-webhook"
            className="lg:col-span-2"
            hint="Server-to-server callback. Signed with HMAC-SHA256 over the raw body."
          >
            <Input
              id="fam-webhook"
              value={form.webhookUrl}
              onChange={(event) => set('webhookUrl', event.target.value)}
              placeholder="https://your-domain.example/api/payments/fam/webhook"
            />
          </Field>

          <div className="rounded-lg border border-line bg-surface-alt/40 p-3 text-xs leading-relaxed text-ink-muted lg:col-span-2">
            <p className="font-medium text-ink">Not required by the official FAM specification</p>
            <p className="mt-1">
              There is no separate secret key (webhooks are signed with the API key) and no merchant ID. No card data is
              collected or stored by this store.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
          <div className="flex items-center gap-2 text-xs text-ink-faint">
            <ShieldCheck className="h-3.5 w-3.5" />
            Credentials are encrypted at rest (AES-256-GCM) and never leave the server.
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void test()} disabled={testing || saving}>
              {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlugZap className="h-3.5 w-3.5" />}
              Test connection
            </Button>
            <Button type="submit" disabled={saving || testing}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save configuration
            </Button>
          </div>
        </div>

        {testResult ? (
          <div
            className={`mx-5 mb-5 flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed ${
              testResult.ok
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : 'border-brand/25 bg-brand-soft text-brand'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {testResult.message}
              {testResult.latencyMs !== undefined ? ` · ${testResult.latencyMs} ms` : ''}
            </span>
          </div>
        ) : null}
      </form>

      <div className="flex flex-wrap gap-3 rounded-xl border border-line bg-surface p-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5">
          <KeyRound className="h-3.5 w-3.5" /> Only MAIN_OWNER and SECOND_OWNER can open this page or call its API.
        </span>
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" /> Orders are marked paid only after a verified webhook or server-side
          verification.
        </span>
      </div>

      {config.notes.length > 0 ? (
        <ul className="space-y-1.5 rounded-xl border border-line bg-surface-alt/40 p-4 text-xs leading-relaxed text-ink-muted">
          {config.notes.map((note) => (
            <li key={note} className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" aria-hidden />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="text-xs text-ink-faint">
        <Label className="font-normal text-ink-faint">Transactions:</Label>{' '}
        <Link to="/admin/payments" className="underline underline-offset-4 hover:text-ink">
          view FAM Gateway transactions
        </Link>
      </p>
    </div>
  )
}
