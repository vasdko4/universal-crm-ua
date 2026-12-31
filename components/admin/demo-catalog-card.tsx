'use client'

import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useRouter } from 'next/navigation'
import { toast } from '@/lib/admin-toast'
import { Sparkles, Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { loadDemoCatalog, removeDemoCatalog } from '@/app/actions/demo-catalog'
import { useAdminI18n } from '@/lib/i18n/admin/context'

export function DemoCatalogCard({ demoCount }: { demoCount: number }) {
  const { dict: t } = useAdminI18n()
  const router = useRouter()
  const [isPending, startTransition] = useAdminTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)

  function run(action: () => Promise<{ ok: boolean; message: string }>) {
    startTransition(async () => {
      const result = await action()
      if (result.ok) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 font-semibold text-foreground">
          <Sparkles className="size-4" />
          {t.dashboard.demoTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {demoCount > 0 ? t.dashboard.demoLoadedHint : t.dashboard.demoHint}
        </p>
      </div>
      {demoCount > 0 ? (
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setConfirmOpen(true)}
        >
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
          {t.dashboard.demoRemove}
        </Button>
      ) : (
        <Button type="button" disabled={isPending} onClick={() => run(loadDemoCatalog)}>
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {t.dashboard.demoLoad}
        </Button>
      )}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.dashboard.demoRemove}?</AlertDialogTitle>
            <AlertDialogDescription>{t.dashboard.demoRemoveConfirm.replace('{{count}}', String(demoCount))}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={() => run(removeDemoCatalog)}>{t.dashboard.demoRemove}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
