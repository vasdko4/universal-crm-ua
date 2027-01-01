/**
 * Cron job registry for the admin Cron tab and the in-process scheduler.
 *
 * The 9 jobs below are also declared in vercel.json (for Vercel Cron) and
 * exposed as GET /api/cron/<id> endpoints (CRON_SECRET protected). On the
 * Docker VPS there is no Vercel Cron, so lib/cron/scheduler.ts ticks every
 * minute and triggers due jobs over HTTP to localhost.
 *
 * prom-sync is NOT in this registry: it has its own settings-driven
 * scheduler (lib/prom/scheduler.ts) with a user-configurable interval and
 * token check. The admin Cron tab shows it as a linked read-only row.
 */

export type CronJobDef = {
  /** Matches the /api/cron/<id> route and the cron_jobs.id row. */
  id: string
  /** How often the job should run. */
  intervalMs: number
  /** Wait for the shop's working hours: the check is pointless at night. */
  daytimeOnly?: boolean
  /** i18n keys under admin.cronJobs.<id> */
  nameKey: string
  descKey: string
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
const QUARTER_HOUR = 15 * 60_000

export const CRON_JOBS: CronJobDef[] = [
  {
    id: 'notification-retry',
    intervalMs: QUARTER_HOUR,
    nameKey: 'notificationRetryName',
    descKey: 'notificationRetryDesc',
  },
  {
    id: 'delivery-sync',
    intervalMs: DAY,
    nameKey: 'deliverySyncName',
    descKey: 'deliverySyncDesc',
  },
  {
    id: 'analytics-retention',
    intervalMs: DAY,
    nameKey: 'analyticsRetentionName',
    descKey: 'analyticsRetentionDesc',
  },
  {
    id: 'expire-pending',
    // 15 min, not daily: the 45-minute age check only makes sense if the
    // job runs often (audit F2, 3.4.95). On the VPS scheduler this is the
    // effective interval; Vercel Cron stays daily (Hobby limit) — see the
    // route comment.
    intervalMs: QUARTER_HOUR,
    nameKey: 'expirePendingName',
    descKey: 'expirePendingDesc',
  },
  {
    id: 'anomaly-alert',
    intervalMs: DAY,
    daytimeOnly: true,
    nameKey: 'anomalyAlertName',
    descKey: 'anomalyAlertDesc',
  },
  {
    id: 'db-backup',
    intervalMs: DAY,
    nameKey: 'dbBackupName',
    descKey: 'dbBackupDesc',
  },
  {
    id: 'demo-cleanup',
    intervalMs: HOUR,
    nameKey: 'demoCleanupName',
    descKey: 'demoCleanupDesc',
  },
  {
    id: 'reminders',
    intervalMs: QUARTER_HOUR,
    nameKey: 'remindersName',
    descKey: 'remindersDesc',
  },
  {
    id: 'design-plans',
    intervalMs: QUARTER_HOUR,
    nameKey: 'designPlansName',
    descKey: 'designPlansDesc',
  },
  {
    id: 'bot-report',
    intervalMs: QUARTER_HOUR,
    nameKey: 'botReportName',
    descKey: 'botReportDesc',
  },
]

export const CRON_JOB_IDS = CRON_JOBS.map((j) => j.id)
