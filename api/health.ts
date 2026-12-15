// GET /api/health: the same checks as the daily cron, without emailing. Called daily by the
// GitHub Actions "Health" workflow (backup alert path) with `Authorization: Bearer $HEALTH_CHECK_SECRET`.
import { isAuthorized, json, runChecks } from './_lib/checks.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (!isAuthorized(request, process.env.HEALTH_CHECK_SECRET)) return json(401, { error: 'Unauthorized' });
    const results = await runChecks();
    const body = Object.fromEntries(results.map((r) => [r.name, r.ok ? 'ok' : r.detail]));
    return json(results.every((r) => r.ok) ? 200 : 503, body);
  },
};
