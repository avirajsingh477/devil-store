import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { FolderTree, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Skeleton, Table, Td, Th } from '@/components/ui/data'
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/form'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import type { Category } from '@/lib/types'

type AdminCategory = Category & { position?: number; isActive?: boolean }

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(60),
  slug: z.string().trim().max(60).optional(),
  description: z.string().trim().max(400).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  position: z.string().optional(),
  isActive: z.boolean(),
})
type FormValues = z.infer<typeof schema>

export function AdminCategoriesPage() {
  const { data, loading, reload } = useAsync(() => api.get<{ categories: AdminCategory[] }>('/admin/categories'), [])
  const [editing, setEditing] = useState<AdminCategory | null>(null)
  const [open, setOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<AdminCategory | null>(null)
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await api.del(`/admin/categories/${pendingDelete.id}`)
      toast.success('Category deleted')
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
        title="Categories"
        description="Collections shown in navigation and on the storefront."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setOpen(true)
            }}
          >
            <Plus className="h-3.5 w-3.5" /> New category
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
        ) : data && data.categories.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Category</Th>
                <Th>Slug</Th>
                <Th className="text-right">Products</Th>
                <Th>Visibility</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.categories.map((category) => (
                <tr key={category.id}>
                  <Td>
                    <p className="font-medium">{category.name}</p>
                    <p className="max-w-[320px] truncate text-xs text-ink-faint">{category.description ?? 'No description'}</p>
                  </Td>
                  <Td className="text-xs text-ink-muted">{category.slug}</Td>
                  <Td className="text-right text-sm tabular-nums">{category.productCount}</Td>
                  <Td className="text-xs text-ink-muted">{category.isActive === false ? 'Hidden' : 'Visible'}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          setEditing(category)
                          setOpen(true)
                        }}
                        aria-label="Edit category"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setPendingDelete(category)} aria-label="Delete category">
                        <Trash2 className="h-3.5 w-3.5 text-brand" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="px-4 py-12 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface-alt text-ink-muted">
              <FolderTree className="h-5 w-5" aria-hidden />
            </span>
            <p className="mt-3 text-sm font-medium text-ink">No categories available yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">
              Create your first collection so products can be organised in navigation and filters.
            </p>
            <Button
              size="sm"
              className="mt-5"
              onClick={() => {
                setEditing(null)
                setOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Create category
            </Button>
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? 'Edit category' : 'New category'} description="Categories organise the catalogue and appear in navigation.">
          <CategoryForm
            category={editing}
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
        title={`Delete ${pendingDelete?.name ?? 'category'}?`}
        description="Categories with products cannot be deleted. Move or archive those products first."
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  )
}

function CategoryForm({ category, onDone }: { category: AdminCategory | null; onDone: () => void }) {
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
      name: category?.name ?? '',
      slug: category?.slug ?? '',
      description: category?.description ?? '',
      imageUrl: category?.imageUrl ?? '',
      position: String(category?.position ?? 0),
      isActive: category?.isActive ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    const payload = { ...values, position: Number(values.position ?? 0) }
    try {
      if (category) await api.patch(`/admin/categories/${category.id}`, payload)
      else await api.post('/admin/categories', payload)
      toast.success(category ? 'Category updated' : 'Category created')
      onDone()
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {serverError ? <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">{serverError}</p> : null}
      <Field label="Name" htmlFor="cat-name" error={errors.name?.message} required>
        <Input id="cat-name" {...register('name')} />
      </Field>
      <Field label="Slug" htmlFor="cat-slug" hint="Used in the storefront URL.">
        <Input id="cat-slug" placeholder="gaming-essentials" {...register('slug')} />
      </Field>
      <Field label="Description" htmlFor="cat-description">
        <Textarea id="cat-description" rows={3} {...register('description')} />
      </Field>
      <Field label="Image URL" htmlFor="cat-image" hint="Optional — falls back to the first product image.">
        <Input id="cat-image" {...register('imageUrl')} />
      </Field>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Position" htmlFor="cat-position" hint="Lower numbers appear first.">
          <Input id="cat-position" inputMode="numeric" {...register('position')} />
        </Field>
        <div className="flex items-center justify-between gap-3 self-end rounded-lg border border-line px-3 py-2.5">
          <span className="text-[13px] font-medium">Visible</span>
          <Switch checked={watch('isActive')} onCheckedChange={(checked) => setValue('isActive', checked)} />
        </div>
      </div>
      <div className="sticky bottom-0 z-10 -mx-1 flex justify-end gap-2 border-t border-line bg-surface px-1 pt-3 pb-1">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {category ? 'Save category' : 'Create category'}
        </Button>
      </div>
    </form>
  )
}
