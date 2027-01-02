"use client"

import { useEffect, useRef, useState, Fragment } from "react"
import { useAdminTransition } from "@/lib/hooks/use-admin-transition"
import { useRouter } from "next/navigation"
import { toast } from "@/lib/admin-toast"
import { Upload, FileSpreadsheet, FileCode, CheckCircle2, XCircle, Loader2, Link2, Play, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { runImport, deleteImportTask, type ImportRow } from "@/app/actions/import"
import { decodeFeedFile, feedItemRow, isImportActive, parseCSV } from "@/lib/import-csv"
import { startPromImport, continuePromImport } from "@/app/actions/prom-import"
import { startRozetkaImport, continueRozetkaImport } from "@/app/actions/rozetka-import"
import { useAdminI18n } from "@/lib/i18n/admin/context"
import { serverMessage } from "@/lib/i18n/server-messages"
import type { AdminDictionary } from "@/lib/i18n/admin/dictionaries"

type ImportTask = {
  id: number
  fileName: string
  sourceType: string
  status: string | null
  totalItems: number | null
  successItems: number | null
  failedItems: number | null
  errorLog: string | null
  createdAt: Date | null
  updatedAt: Date | null
}

function tpl(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (acc, [k, v]) => acc.replace(`{${k}}`, String(v)),
    template,
  )
}

function parseXML(text: string): ImportRow[] {
  const doc = new DOMParser().parseFromString(text, "application/xml")
  if (doc.querySelector("parsererror")) return []
  const items = Array.from(doc.querySelectorAll("product, item, offer"))
  return items.map((item) => {
    return feedItemRow(
      (tag) => item.querySelector(tag)?.textContent?.trim() ?? "",
      (name) => item.getAttribute(name)?.trim() ?? "",
    )
  })
}

function statusConfig(
  t: AdminDictionary,
): Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> {
  return {
    completed: { label: t.import.statusCompleted, variant: "default" },
    processing: { label: t.import.statusProcessing, variant: "secondary" },
    failed: { label: t.import.statusFailed, variant: "destructive" },
    pending: { label: t.import.statusPending, variant: "outline" },
  }
}

/**
 * Import an entire Prom.ua shop by URL: scrapes every product (photos,
 * descriptions, categories, characteristics) straight from the public
 * storefront pages, no API key needed. Runs as small polled batches
 * (continuePromImport) instead of one long request, so it can't hit a
 * serverless function timeout on large catalogs and survives the admin
 * navigating away — an unfinished job just shows a "Продолжить" button.
 */
function PromImportCard({ resumableTasks }: { resumableTasks: { id: number; fileName: string; totalItems: number | null; processedItems: number | null }[] }) {
  const { dict: t, locale, canWrite } = useAdminI18n()
  const canEdit = canWrite('import')
  const router = useRouter()
  const [url, setUrl] = useState("")
  const [finished, setFinished] = useState(false)
  const [progress, setProgress] = useState<{ processed: number; total: number } | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [skipExisting, setSkipExisting] = useState(true)
  const cancelledRef = useRef(false)

  // Leaving the page stops the polling; the unfinished job gets its
  // "Продолжить" button on the next visit.
  useEffect(() => {
    cancelledRef.current = false
    return () => {
      cancelledRef.current = true
    }
  }, [])

  async function runLoop(id: number) {
    setRunning(true)
    setFinished(false)
    try {
      let done = false
      while (!done && !cancelledRef.current) {
        const res = await continuePromImport(id)
        if (!res.success) {
          toast.error(res.error || t.import.errorGeneric)
          break
        }
        done = res.done
        setProgress({ processed: res.processed, total: res.total })
      }
      if (done && !cancelledRef.current) {
        setFinished(true)
        toast.success(t.import.promCompleteToast)
      }
    } catch {
      toast.error(t.import.errorGeneric)
    } finally {
      setRunning(false)
      // Also after a failure: the job must appear among the unfinished ones.
      if (!cancelledRef.current) router.refresh()
    }
  }

  async function handleStart() {
    setError(null)
    if (!url.trim()) return
    setRunning(true)
    try {
      const res = await startPromImport(url.trim(), skipExisting)
      if (!res.success) {
        setError(res.error && serverMessage(res.error, locale))
        setRunning(false)
        return
      }
      setProgress({ processed: 0, total: res.total })
      toast.message(
        res.capped
          ? tpl(t.import.promFoundCappedTemplate, { shopTotal: res.shopTotal, total: res.total })
          : tpl(t.import.promFoundTemplate, { total: res.total }),
      )
      await runLoop(res.taskId)
    } catch {
      setError(t.import.errorStart)
      setRunning(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.import.promCardTitle}</CardTitle>
        <CardDescription>{t.import.promCardDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t.import.promUrlPlaceholder}
            disabled={running || !canEdit}
            className="max-w-md"
          />
          {canEdit && (
            <Button onClick={handleStart} disabled={running || !url.trim()}>
              {running ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
              {t.import.promStartButton}
            </Button>
          )}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={skipExisting}
            onChange={(e) => setSkipExisting(e.target.checked)}
            disabled={running || !canEdit}
            className="size-4 accent-primary"
          />
          {t.import.skipExistingLabel ?? "Пропускати товари, які вже є в каталозі (швидше)"}
        </label>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {progress && (
          <div className="flex flex-col gap-1.5">
            <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progress.total > 0 ? Math.min(100, (progress.processed / progress.total) * 100) : 0}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {tpl(t.import.promProcessedOfTotalTemplate, { processed: progress.processed, total: progress.total })}
              {running ? t.import.promImportingSuffix : finished ? t.import.promDoneSuffix : ""}
            </p>
          </div>
        )}
        {resumableTasks.length > 0 && !running && (
          <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
            <p className="text-xs font-medium text-muted-foreground">{t.import.promUnfinishedTitle}</p>
            {resumableTasks.map((tk) => (
              <div key={tk.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{tk.fileName}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {tk.processedItems ?? 0}/{tk.totalItems ?? 0}
                  </span>
                  {canEdit && (
                    <Button size="sm" variant="outline" onClick={() => runLoop(tk.id)}>
                      <Play className="size-3.5" />
                      {t.import.promContinueButton}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Import a Rozetka seller's goods by URL — same polled-batch shape as Prom. */
function RozetkaImportCard({ resumableTasks }: { resumableTasks: { id: number; fileName: string; totalItems: number | null; processedItems: number | null }[] }) {
  const { dict: t, locale, canWrite } = useAdminI18n()
  const canEdit = canWrite('import')
  const router = useRouter()
  const [url, setUrl] = useState("")
  const [finished, setFinished] = useState(false)
  const [progress, setProgress] = useState<{ processed: number; total: number } | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [skipExisting, setSkipExisting] = useState(true)
  const cancelledRef = useRef(false)

  useEffect(() => {
    cancelledRef.current = false
    return () => {
      cancelledRef.current = true
    }
  }, [])

  async function runLoop(id: number) {
    setRunning(true)
    setFinished(false)
    try {
      let done = false
      while (!done && !cancelledRef.current) {
        const res = await continueRozetkaImport(id)
        if (!res.success) {
          toast.error(res.error || t.import.errorGeneric)
          break
        }
        done = res.done
        setProgress({ processed: res.processed, total: res.total })
      }
      if (done && !cancelledRef.current) {
        setFinished(true)
        toast.success(t.import.rozetkaCompleteToast)
      }
    } catch {
      toast.error(t.import.errorGeneric)
    } finally {
      setRunning(false)
      if (!cancelledRef.current) router.refresh()
    }
  }

  async function handleStart() {
    setError(null)
    if (!url.trim()) return
    setRunning(true)
    try {
      const res = await startRozetkaImport(url.trim(), skipExisting)
      if (!res.success) {
        setError(res.error && serverMessage(res.error, locale))
        setRunning(false)
        return
      }
      setProgress({ processed: 0, total: res.total })
      toast.message(
        res.capped
          ? tpl(t.import.promFoundCappedTemplate, { shopTotal: res.shopTotal, total: res.total })
          : tpl(t.import.promFoundTemplate, { total: res.total }),
      )
      await runLoop(res.taskId)
    } catch {
      setError(t.import.errorStart)
      setRunning(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.import.rozetkaCardTitle}</CardTitle>
        <CardDescription>{t.import.rozetkaCardDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t.import.rozetkaUrlPlaceholder}
            disabled={running || !canEdit}
            className="max-w-md"
          />
          {canEdit && (
            <Button onClick={handleStart} disabled={running || !url.trim()}>
              {running ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
              {t.import.promStartButton}
            </Button>
          )}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={skipExisting}
            onChange={(e) => setSkipExisting(e.target.checked)}
            disabled={running || !canEdit}
            className="size-4 accent-primary"
          />
          {t.import.skipExistingLabel}
        </label>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {progress && (
          <div className="flex flex-col gap-1.5">
            <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progress.total > 0 ? Math.min(100, (progress.processed / progress.total) * 100) : 0}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {tpl(t.import.promProcessedOfTotalTemplate, { processed: progress.processed, total: progress.total })}
              {running ? t.import.promImportingSuffix : finished ? t.import.promDoneSuffix : ""}
            </p>
          </div>
        )}
        {resumableTasks.length > 0 && !running && (
          <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
            <p className="text-xs font-medium text-muted-foreground">{t.import.rozetkaUnfinishedTitle}</p>
            {resumableTasks.map((tk) => (
              <div key={tk.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{tk.fileName}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {tk.processedItems ?? 0}/{tk.totalItems ?? 0}
                  </span>
                  {canEdit && (
                    <Button size="sm" variant="outline" onClick={() => runLoop(tk.id)}>
                      <Play className="size-3.5" />
                      {t.import.promContinueButton}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function ImportManager({
  tasks,
  resumablePromTasks = [],
  resumableRozetkaTasks = [],
}: {
  tasks: ImportTask[]
  resumablePromTasks?: { id: number; fileName: string; totalItems: number | null; processedItems: number | null }[]
  resumableRozetkaTasks?: { id: number; fileName: string; totalItems: number | null; processedItems: number | null }[]
}) {
  const { dict: t, locale, canWrite } = useAdminI18n()
  const canEdit = canWrite('import')
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ fileName: string; type: "csv" | "xml"; rows: ImportRow[] } | null>(null)
  const [isPending, startTransition] = useAdminTransition()
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const STATUS = statusConfig(t)

  function handleDeleteTask(id: number) {
    if (!confirm(t.import.deleteConfirm ?? "Видалити цей запис історії?")) return
    setDeletingId(id)
    startTransition(async () => {
      try {
        const res = await deleteImportTask(id)
        if (res.success) {
          toast.success(t.import.deleteSuccess ?? "Запис видалено")
          router.refresh()
        } else {
          toast.error(res.error ?? t.import.errorGeneric)
        }
      } catch {
        toast.error(t.import.errorGeneric)
      } finally {
        setDeletingId(null)
      }
    })
  }

  async function handleFile(file: File) {
    try {
      const text = decodeFeedFile(await file.arrayBuffer())
      const isXml = file.name.toLowerCase().endsWith(".xml")
      const rows = isXml ? parseXML(text) : parseCSV(text)
      if (rows.length === 0) {
        toast.error(t.import.errorParsingFile)
        return
      }
      setPreview({ fileName: file.name, type: isXml ? "xml" : "csv", rows })
    } catch {
      toast.error(t.import.errorParsingFile)
    }
  }

  // Server Actions reject payloads over ~1MB — a catalog export with HTML
  // descriptions is several MB, so rows go in small batches. Batching also
  // keeps a single huge call from tripping the root error boundary.
  const IMPORT_BATCH_SIZE = 25

  function handleImport() {
    if (!preview) return
    const { fileName, type, rows } = preview
    startTransition(async () => {
      let imported = 0
      let failed = 0
      let taskId: number | undefined
      const showResult = () => tpl(t.import.importedResultTemplate, { imported, failed })
      try {
        for (let i = 0; i < rows.length; i += IMPORT_BATCH_SIZE) {
          const chunk = rows.slice(i, i + IMPORT_BATCH_SIZE)
          const res = await runImport(fileName, type, chunk, taskId ? { taskId, offset: i } : undefined)
          if (!res.success) {
            // The file stays chosen, so the import can be started again.
            toast.error(res.error || t.import.errorGeneric, {
              description: imported + failed > 0 ? showResult() : undefined,
            })
            router.refresh()
            return
          }
          taskId = res.taskId
          imported += res.imported ?? 0
          failed += res.failed ?? 0
        }
        if (imported > 0) toast.success(showResult())
        else toast.error(showResult())
        setPreview(null)
        router.refresh()
      } catch {
        toast.error(t.import.errorGeneric, {
          description: imported + failed > 0 ? showResult() : undefined,
        })
        router.refresh()
      }
    })
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t.import.pageTitle}</h1>
          {!canEdit && <Badge variant="secondary">{t.common.readOnly}</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">{t.import.pageSubtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.import.uploadCardTitle}</CardTitle>
          <CardDescription>{t.import.uploadCardDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xml"
              className="sr-only"
              id="import-file"
              aria-label={t.import.uploadCardTitle}
              onChange={(e) => {
                const file = e.target.files?.[0]
                // Otherwise the same file, corrected and chosen again, is ignored.
                e.target.value = ""
                if (file) void handleFile(file)
              }}
            />
            {canEdit && (
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="size-4" />
                {t.import.chooseFileButton}
              </Button>
            )}
            {preview && (
              <div className="flex items-center gap-2 text-sm">
                {preview.type === "csv" ? (
                  <FileSpreadsheet className="size-4 text-muted-foreground" />
                ) : (
                  <FileCode className="size-4 text-muted-foreground" />
                )}
                <span className="font-medium">{preview.fileName}</span>
                <Badge variant="secondary">{tpl(t.import.rowsBadgeTemplate, { n: preview.rows.length })}</Badge>
              </div>
            )}
          </div>

          {preview && (
            <>
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t.import.colName}</TableHead>
                      <TableHead>{t.import.colSku}</TableHead>
                      <TableHead className="text-right">{t.import.colPrice}</TableHead>
                      <TableHead className="text-right">{t.import.colQty}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.rows.slice(0, 5).map((row, i) => (
                      <TableRow key={i}>
                        <TableCell>{row.name_ru || row.name_uk || "—"}</TableCell>
                        <TableCell>{row.sku || "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{row.price || "0"}</TableCell>
                        <TableCell className="text-right tabular-nums">{row.quantity || "0"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {preview.rows.length > 5 && (
                <p className="text-xs text-muted-foreground">
                  {tpl(t.import.showingFirstTemplate, { shown: 5, total: preview.rows.length })}
                </p>
              )}
              <div className="flex gap-2">
                <Button onClick={handleImport} disabled={isPending || !canEdit}>
                  {isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                  {tpl(t.import.importButtonTemplate, { n: preview.rows.length })}
                </Button>
                <Button
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => setPreview(null)}
                >
                  {t.common.cancel}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <PromImportCard resumableTasks={resumablePromTasks} />

      <RozetkaImportCard resumableTasks={resumableRozetkaTasks} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.import.historyCardTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.import.tableFile}</TableHead>
                <TableHead>{t.import.tableType}</TableHead>
                <TableHead>{t.import.tableStatus}</TableHead>
                <TableHead className="text-right">{t.import.tableTotal}</TableHead>
                <TableHead className="text-right">{t.import.tableSuccess}</TableHead>
                <TableHead className="text-right">{t.import.tableFailed}</TableHead>
                <TableHead>{t.import.tableDate}</TableHead>
                {canEdit && <TableHead className="w-10"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canEdit ? 8 : 7} className="h-24 text-center text-muted-foreground">
                    {t.import.noImportsYet}
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((tk) => {
                  const st = STATUS[tk.status ?? "pending"] ?? STATUS.pending
                  const logExpanded = expandedLogId === tk.id
                  return (
                    <Fragment key={tk.id}>
                    <TableRow>
                      <TableCell className="font-medium">{tk.fileName}</TableCell>
                      <TableCell className="uppercase text-muted-foreground">{tk.sourceType}</TableCell>
                      <TableCell>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{tk.totalItems ?? 0}</TableCell>
                      <TableCell className="text-right tabular-nums text-green-600 dark:text-green-500">
                        {tk.successItems ?? 0}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {(tk.failedItems ?? 0) > 0 ? (
                          <span className="inline-flex items-center gap-1 text-destructive">
                            <XCircle className="size-3.5" />
                            {tk.failedItems}
                          </span>
                        ) : (
                          0
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {tk.createdAt ? new Date(tk.createdAt).toLocaleString(locale === "ru" ? "ru-RU" : "uk-UA", { timeZone: "Europe/Kyiv" }) : "—"}
                        {tk.errorLog ? (
                          <div>
                            <Button
                              variant="link"
                              size="sm"
                              className="h-auto p-0 text-xs"
                              onClick={() => setExpandedLogId(logExpanded ? null : tk.id)}
                            >
                              {logExpanded ? t.import.logHide : t.import.logShow}
                            </Button>
                          </div>
                        ) : null}
                      </TableCell>
                      {canEdit && (
                        <TableCell>
                          {!isImportActive(tk) ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              onClick={() => handleDeleteTask(tk.id)}
                              disabled={deletingId === tk.id}
                              title={t.import.deleteTitle ?? "Видалити запис"}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          ) : null}
                        </TableCell>
                      )}
                    </TableRow>
                    {logExpanded && tk.errorLog ? (
                      <TableRow>
                        <TableCell colSpan={canEdit ? 8 : 7} className="bg-muted/40">
                          <div className="mb-1 text-xs font-medium text-muted-foreground">{t.import.logTitle}</div>
                          <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs">{tk.errorLog}</pre>
                        </TableCell>
                      </TableRow>
                    ) : null}
                    </Fragment>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
