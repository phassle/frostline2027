// Fixed-choice endpoint only. No prompts, player identifiers, or replay data accepted.
const coachOptions = Object.freeze({
  economy: { refinery: 'Build a refinery for recurring income.', invest: 'Fund the secured ring now.' },
  pressure: { defend: 'Use nearby units to defend the HQ.', generator: 'Build a generator to restore disabled turret power.' },
  commit: { attack: 'Push toward the rival HQ, leaving a defender.', tank: 'Train one more tank before committing.' }
});
const coachValues = Object.freeze({
  hq: ['safe', 'hurt', 'critical'],
  threat: ['none', 'nearby', 'immediate'],
  armor: ['mixed', 'ready'],
  ring: ['none', 'dockiq', 'company']
});
const COACH_MODEL = 'jev-1.16.0';
const COACH_URL = 'https://api.typesafe.ai/v1/systemone';
const coachReply = (answer = null) => Response.json({ answer }, { headers: { 'cache-control': 'no-store' } });
async function coachInput(request) {
  if (Number(request.headers.get('content-length')) > 512) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  let size = 0, text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 512) { await reader.cancel(); return null; }
      text += decoder.decode(part.value, { stream: true });
    }
    const value = JSON.parse(text + decoder.decode());
    if (!value || Array.isArray(value) || typeof value !== 'object' ||
        Object.keys(value).length !== 5 || typeof value.scenario !== 'string' || !Object.hasOwn(coachOptions, value.scenario) ||
        !Object.entries(coachValues).every(([key, options]) => options.includes(value[key]))) return null;
    return Object.fromEntries(['scenario', ...Object.keys(coachValues)].map(key => [key, value[key]]));
  } catch { return null; }
  finally { reader.releaseLock(); }
}
async function reserveCoachBudget(db) {
  const now = Date.now(), day = Math.floor(now / 86400000), minute = Math.floor(now / 60000);
  await db.prepare('CREATE TABLE IF NOT EXISTS coach_budget (id INTEGER PRIMARY KEY, day INTEGER NOT NULL, minute INTEGER NOT NULL, daily INTEGER NOT NULL, recent INTEGER NOT NULL)').run();
  // One atomic global limit, no tracking cookies, IP addresses or per-player records.
  const row = await db.prepare(`INSERT INTO coach_budget(id,day,minute,daily,recent) VALUES(1,?,?,1,1)
    ON CONFLICT(id) DO UPDATE SET
      day=excluded.day, minute=excluded.minute,
      daily=CASE WHEN coach_budget.day=excluded.day THEN coach_budget.daily+1 ELSE 1 END,
      recent=CASE WHEN coach_budget.minute=excluded.minute THEN coach_budget.recent+1 ELSE 1 END
    WHERE (coach_budget.day<>excluded.day OR coach_budget.daily<160)
      AND (coach_budget.minute<>excluded.minute OR coach_budget.recent<12)
    RETURNING daily`).bind(day,minute).first();
  return row !== null && row !== undefined;
}
export async function coachEndpoint(request, env, provider = fetch, reserve = reserveCoachBudget) {
  if (request.method !== 'POST' || env?.COACH_JEV_ENABLED !== '1' || !env?.TYPESAFE_API_KEY || !env?.DB ||
      request.headers.get('origin') !== new URL(request.url).origin ||
      request.headers.get('content-type')?.split(';')[0] !== 'application/json') return coachReply();
  let state;
  try {
    if (env.COACH_IP_LIMIT) {
      // Rate-limit the trusted Cloudflare client address without storing it in D1.
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      if (!(await env.COACH_IP_LIMIT.limit({ key: 'frostline/coach/' + ip }))?.success) return coachReply();
    }
    state = await coachInput(request);
    if (!state || !await reserve(env.DB)) return coachReply();
  } catch { return coachReply(); }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1150);
  try {
    const criteria = coachOptions[state.scenario];
    const response = await provider(COACH_URL, {
      method: 'POST', redirect: 'error', signal: controller.signal,
      headers: { authorization: `Bearer ${env.TYPESAFE_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: COACH_MODEL, state, questions: {
        tip: { type: 'choice', criteria, instructions: 'Choose the most useful immediate tip for a beginner in Frostline, a fictional RTS game. Protecting your HQ comes first; win only by destroying the rival HQ. Use only this observed state. In an economy decision, a secured DockIQ can be integrated for 80 credits with 160 returned on completion; refinery income is recurring. In a commitment decision, mixed tank readiness favors preparation; an immediate home threat favors defense. Return only an option from the menu.' }
      }})
    });
    if (!response.ok) return coachReply();
    const result = await response.json();
    const answer = result.answers?.tip;
    if (result.model !== COACH_MODEL || typeof answer?.choice !== 'string' || !Object.hasOwn(criteria, answer.choice) ||
        !Number.isFinite(answer?.confidence) || answer.confidence < .75 || answer.confidence > 1) return coachReply();
    return coachReply(answer.choice);
  } catch { return coachReply(); }
  finally { clearTimeout(timer); }
}
