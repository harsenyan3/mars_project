// GET /api/cron/daily: run once a day by Vercel Cron (vercel.json). Vercel sends
// `Authorization: Bearer $CRON_SECRET`. Checks Supabase (which also keeps the free project from
// pausing), the Gmail login and the Resend key; emails the band an alert if any fail.
import { isAuthorized, json, runChecks } from '../_lib/checks.js';
import { sendAlert } from '../_lib/mail.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (!isAuthorized(request, process.env.CRON_SECRET)) return json(401, { error: 'Unauthorized' });
    const results = await runChecks();
    const failures = results.filter((r) => !r.ok);
    if (!failures.length) return json(200, { results });
    console.error('[cron] checks failed:', failures.map((f) => `${f.name}: ${f.detail}`).join(' | '));
    try {
      await sendAlert(failures);
    } catch (err) {
      console.error('[cron] alert email failed:', err instanceof Error ? err.message : err);
    }
    return json(500, { results });
  },
};
