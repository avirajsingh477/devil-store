import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Badge, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/form'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import type { Faq } from '@/lib/types'

const schema = z.object({
  question: z.string().trim().min(3, 'Enter a question').max(200),
  answer: z.string().trim().min(3, 'Enter an answer').max(4000),
  position: z.string().optional(),
  isPublished: z.boolean(),
})
type FormValues = z.infer<typeof schema>

export function AdminFaqsPage() {
  const { data, loading, reload } = useAsync(() => api.get<{ faqs: Faq[] }>('/admin/faqs'), [])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Faq | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Faq | null>(null)
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await api.del(`/admin/faqs/${pendingDelete.id}`)
      toast.success('FAQ deleted')
      setPendingDelete(null)
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="FAQs"
        description="Global answers shown on the home page and FAQ screen."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setOpen(true)
            }}
          >
            <Plus className="h-3.5 w-3.5" /> New FAQ
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.faqs.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Question</Th>
                <Th>Scope</Th>
                <Th className="text-right">Position</Th>
                <Th>State</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.faqs.map((faq) => (
                <tr key={faq.id}>
                  <Td>
                    <p className="max-w-[420px] truncate font-medium">{faq.question}</p>
                    <p className="max-w-[420px] truncate text-xs text-ink-faint">{faq.answer}</p>
                  </Td>
                  <Td className="text-xs text-ink-muted">{faq.productId ? 'Product' : 'Global'}</Td>
                  <Td className="text-right text-xs tabular-nums">{faq.position}</Td>
                  <Td>
                    <Badge tone={faq.isPublished ? 'success' : 'warning'}>{faq.isPublished ? 'Published' : 'Draft'}</Badge>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          setEditing(faq)
                          setOpen(true)
                        }}
                        aria-label="Edit FAQ"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setPendingDelete(faq)} aria-label="Delete FAQ">
                        <Trash2 className="h-3.5 w-3.5 text-brand" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-12 text-center text-sm text-ink-muted">No FAQs yet.</p>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? 'Edit FAQ' : 'New FAQ'} description="Answers are rendered on the storefront exactly as written.">
          <FaqForm
            faq={editing}
            onDone={() => {
              setOpen(false)
              reload()
            }}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(value) => !value && setPendingDelete(null)}
        title="Delete this FAQ?"
        confirmLabel="Delete FAQ"
        destructive
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  )
}

function FaqForm({ faq, onDone }: { faq: Faq | null; onDone: () => void }) {
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      question: faq?.question ?? '',
      answer: faq?.answer ?? '',
      position: String(faq?.position ?? 0),
      isPublished: faq?.isPublished ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    const payload = { ...values, position: Number(values.position ?? 0), productId: null }
    try {
      if (faq) await api.patch(`/admin/faqs/${faq.id}`, payload)
      else await api.post('/admin/faqs', payload)
      toast.success(faq ? 'FAQ updated' : 'FAQ created')
      onDone()
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <form onSubmit={submit} className="space-y-3.5" noValidate>
      {serverError ? <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">{serverError}</p> : null}
      <Field label="Question" htmlFor="faq-question" error={errors.question?.message} required>
        <Input id="faq-question" {...register('question')} />
      </Field>
      <Field label="Answer" htmlFor="faq-answer" error={errors.answer?.message} required>
        <Textarea id="faq-answer" rows={5} {...register('answer')} />
      </Field>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Position" htmlFor="faq-position">
          <Input id="faq-position" inputMode="numeric" {...register('position')} />
        </Field>
        <div className="flex items-center justify-between gap-3 self-end rounded-lg border border-line px-3 py-2.5">
          <span className="text-[13px] font-medium">Published</span>
          <Switch checked={watch('isPublished')} onCheckedChange={(checked) => setValue('isPublished', checked)} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {faq ? 'Save FAQ' : 'Create FAQ'}
        </Button>
      </div>
    </form>
  )
}
