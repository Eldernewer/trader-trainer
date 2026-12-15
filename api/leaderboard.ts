// Vercel Serverless Function (Web Standard Request/Response)
// Uses native Vercel Storage (Vercel KV / Upstash Redis REST API) when env vars are linked,
// and gracefully falls back to ephemeral in-memory storage if Redis is not yet provisioned.

export interface LeaderboardEntry {
  id: string; // sessionId (deduplicates resubmissions of the same run)
  username: string;
  mode: 'RANDOM' | 'SCENARIO';
  scenarioId?: string;
  sessionLabel: string;
  durationDays: number;
  returnPct: number;
  netPnl: number;
  maxDrawdownPct: number;
  winRatePct: number;
  payoffRatio: number;
  closedTradeCount: number;
  totalExecutions: number;
  calmarScore: number; // returnPct / max(1, maxDrawdownPct)
  submittedAt: number;
}

const runtimeEnv =
  (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env ?? {};

const REDIS_URL =
  runtimeEnv.KV_REST_API_URL || runtimeEnv.UPSTASH_REDIS_REST_URL || '';
const REDIS_TOKEN =
  runtimeEnv.KV_REST_API_TOKEN || runtimeEnv.UPSTASH_REDIS_REST_TOKEN || '';

const HASH_KEY = 'trader_trainer:leaderboard:entries:v1';
const MAX_STORED_ENTRIES = 300;

// Ephemeral fallback when deployed before linking Vercel Storage Redis
const memoryStore = new Map<string, LeaderboardEntry>();

function hasRedisConfig(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}

async function redisCommand<T = unknown>(args: (string | number)[]): Promise<T> {
  const resp = await fetch(REDIS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!resp.ok) {
    throw new Error(`Redis REST HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as { result: T; error?: string };
  if (data.error) {
    throw new Error(`Redis error: ${data.error}`);
  }
  return data.result;
}

async function getAllEntries(): Promise<{ entries: LeaderboardEntry[]; storage: 'redis' | 'memory' }> {
  if (!hasRedisConfig()) {
    return { entries: Array.from(memoryStore.values()), storage: 'memory' };
  }
  const rawList = await redisCommand<string[]>(['HVALS', HASH_KEY]);
  const entries: LeaderboardEntry[] = [];
  if (Array.isArray(rawList)) {
    for (const raw of rawList) {
      try {
        entries.push(JSON.parse(raw) as LeaderboardEntry);
      } catch {
        // skip malformed entry
      }
    }
  }
  return { entries, storage: 'redis' };
}

async function saveEntry(entry: LeaderboardEntry): Promise<'redis' | 'memory'> {
  if (!hasRedisConfig()) {
    memoryStore.set(entry.id, entry);
    return 'memory';
  }
  await redisCommand(['HSET', HASH_KEY, entry.id, JSON.stringify(entry)]);

  // Keep storage tidy if hash grows above MAX_STORED_ENTRIES
  const count = await redisCommand<number>(['HLEN', HASH_KEY]);
  if (count > MAX_STORED_ENTRIES) {
    const { entries } = await getAllEntries();
    entries.sort((a, b) => b.returnPct - a.returnPct);
    const toRemove = entries.slice(MAX_STORED_ENTRIES).map((e) => e.id);
    if (toRemove.length > 0) {
      await redisCommand(['HDEL', HASH_KEY, ...toRemove]);
    }
  }
  return 'redis';
}

async function checkRateLimit(ip: string): Promise<boolean> {
  if (!hasRedisConfig()) return true;
  const key = `trader_trainer:rl:${ip}`;
  const count = await redisCommand<number>(['INCR', key]);
  if (count === 1) {
    await redisCommand(['EXPIRE', key, 60]);
  }
  return count <= 12;
}

function sanitizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[<>&"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
}

function sortEntries(entries: LeaderboardEntry[], sortBy: string): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (sortBy === 'calmar') {
      if (b.calmarScore !== a.calmarScore) return b.calmarScore - a.calmarScore;
      return b.returnPct - a.returnPct;
    }
    if (b.returnPct !== a.returnPct) return b.returnPct - a.returnPct;
    return a.maxDrawdownPct - b.maxDrawdownPct;
  });
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const mode = url.searchParams.get('mode') || 'ALL';
    const scenarioId = url.searchParams.get('scenarioId') || '';
    const sortBy = url.searchParams.get('sort') || 'return';
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50));

    const { entries, storage } = await getAllEntries();

    let filtered = entries;
    if (mode === 'RANDOM') {
      filtered = entries.filter((e) => e.mode === 'RANDOM');
    } else if (mode === 'SCENARIO') {
      filtered = entries.filter((e) => e.mode === 'SCENARIO');
      if (scenarioId) {
        filtered = filtered.filter((e) => e.scenarioId === scenarioId);
      }
    }

    const sorted = sortEntries(filtered, sortBy).slice(0, limit);
    return jsonResponse({
      ok: true,
      storage,
      totalCount: filtered.length,
      entries: sorted,
    });
  } catch (err) {
    console.error('GET /api/leaderboard failed:', err);
    return jsonResponse({ ok: false, error: '排行榜读取失败，请稍后重试' }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    const allowed = await checkRateLimit(ip);
    if (!allowed) {
      return jsonResponse({ ok: false, error: '提交过于频繁，请 1 分钟后再试' }, 429);
    }

    const body = (await request.json()) as Partial<LeaderboardEntry>;
    const username = sanitizeUsername(body.username);
    if (username.length < 2) {
      return jsonResponse({ ok: false, error: '用户名长度需在 2~20 个字符之间' }, 400);
    }

    const id = typeof body.id === 'string' && body.id.length >= 4 && body.id.length <= 64
      ? body.id
      : '';
    if (!id) {
      return jsonResponse({ ok: false, error: '无效的训练会话 ID' }, 400);
    }

    const totalExecutions = Number(body.totalExecutions);
    const closedTradeCount = Number(body.closedTradeCount);
    const returnPct = Number(body.returnPct);
    const netPnl = Number(body.netPnl);
    const maxDrawdownPct = Number(body.maxDrawdownPct);
    const winRatePct = Number(body.winRatePct);
    const payoffRatio = Number.isFinite(Number(body.payoffRatio))
      ? Math.min(99.99, Math.max(0, Number(body.payoffRatio)))
      : 0;
    const durationDays = Math.min(35, Math.max(1, Math.round(Number(body.durationDays) || 7)));

    if (!Number.isFinite(totalExecutions) || totalExecutions < 1) {
      return jsonResponse({ ok: false, error: '至少需要完成 1 笔成交才可参与排行榜' }, 400);
    }
    if (!Number.isFinite(returnPct) || returnPct < -100 || returnPct > 10000) {
      return jsonResponse({ ok: false, error: '收益率数值超出合理范围' }, 400);
    }
    if (!Number.isFinite(maxDrawdownPct) || maxDrawdownPct < 0 || maxDrawdownPct > 100) {
      return jsonResponse({ ok: false, error: '最大回撤数值无效' }, 400);
    }

    const mode: 'RANDOM' | 'SCENARIO' = body.mode === 'SCENARIO' ? 'SCENARIO' : 'RANDOM';
    const sessionLabel =
      typeof body.sessionLabel === 'string'
        ? body.sessionLabel.replace(/[<>&]/g, '').trim().slice(0, 48)
        : 'BTC 动态训练';
    const scenarioId =
      mode === 'SCENARIO' && typeof body.scenarioId === 'string'
        ? body.scenarioId.slice(0, 40)
        : undefined;

    const calmarScore = Number((returnPct / Math.max(1, maxDrawdownPct)).toFixed(2));

    const entry: LeaderboardEntry = {
      id,
      username,
      mode,
      scenarioId,
      sessionLabel,
      durationDays,
      returnPct: Number(returnPct.toFixed(2)),
      netPnl: Number((Number.isFinite(netPnl) ? netPnl : 0).toFixed(2)),
      maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
      winRatePct: Number(
        (Number.isFinite(winRatePct) ? Math.min(100, Math.max(0, winRatePct)) : 0).toFixed(1)
      ),
      payoffRatio: Number(payoffRatio.toFixed(2)),
      closedTradeCount: Math.max(0, Math.round(Number.isFinite(closedTradeCount) ? closedTradeCount : 0)),
      totalExecutions: Math.max(1, Math.round(totalExecutions)),
      calmarScore,
      submittedAt: Date.now(),
    };

    const storage = await saveEntry(entry);
    const { entries } = await getAllEntries();
    const sorted = sortEntries(entries, 'return');
    const rank = sorted.findIndex((e) => e.id === entry.id) + 1;

    return jsonResponse({
      ok: true,
      storage,
      entry,
      rank: rank > 0 ? rank : sorted.length,
      totalCount: sorted.length,
    });
  } catch (err) {
    console.error('POST /api/leaderboard failed:', err);
    return jsonResponse({ ok: false, error: '提交成绩失败，请稍后重试' }, 500);
  }
}
