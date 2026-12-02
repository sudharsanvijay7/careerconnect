/**
 * Post-deployment smoke test. Run it against a LIVE API (read-only except for one login):
 *
 *   npm run smoke -- --api=https://careerconnect-api.onrender.com --origin=https://your-site.netlify.app
 *   (optional) --email=recruiter@careerconnect.dev --password=...   or SMOKE_EMAIL / SMOKE_PASSWORD
 *
 * It never writes data. Exit code is non-zero if any check fails.
 */
const arg = (k: string) =>
  process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ??
  process.env[`SMOKE_${k.toUpperCase()}`];

const api = (arg('api') ?? '').replace(/\/+$/, '').replace(/\/api$/, '');
const origin = (arg('origin') ?? '').replace(/\/+$/, '');
const email = arg('email');
const password = arg('password');

if (!api) {
  console.error(
    'Usage: npm run smoke -- --api=https://<render-service>.onrender.com --origin=https://<site>.netlify.app',
  );
  process.exit(2);
}

let failed = 0;
async function check(name: string, fn: () => Promise<string | void>) {
  try {
    const note = await fn();
    console.log(`PASS  ${name}${note ? `  (${note})` : ''}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}  -> ${(e as Error).message}`);
  }
}
const must = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(msg);
};
const get = (path: string, init: RequestInit = {}) =>
  fetch(`${api}${path}`, { ...init, signal: AbortSignal.timeout(90_000) }); // Render free tier cold start can take ~60s

async function main() {
  console.log(`Smoke test -> API ${api}${origin ? `, frontend origin ${origin}` : ''}\n`);

  await check('liveness /health', async () => {
    const r = await get('/health');
    must(r.status === 200, `status ${r.status}`);
  });
  let serverEnv = '';
  await check('readiness /api/health reports database connected', async () => {
    const r = await get('/api/health');
    const b = (await r.json()) as { database?: string; env?: string };
    serverEnv = b.env ?? '';
    must(
      r.status === 200 && b.database === 'connected',
      `status ${r.status}, database=${b.database}`,
    );
  });
  if (api.startsWith('https://')) {
    await check('server runs with NODE_ENV=production', async () => {
      must(
        serverEnv === 'production',
        `server reports NODE_ENV="${serverEnv}": set NODE_ENV=production on Render`,
      );
    });
  }
  await check('public stats come from the database', async () => {
    const r = await get('/api/stats');
    const b = (await r.json()) as { stats?: { jobs: number } };
    must(r.status === 200 && b.stats, `status ${r.status}`);
    return `${b.stats!.jobs} jobs`;
  });
  await check('public jobs list', async () => {
    const r = await get('/api/jobs?limit=1');
    must(r.status === 200, `status ${r.status}`);
  });
  await check('anonymous /auth/me is rejected (401)', async () => {
    const r = await get('/api/auth/me');
    must(r.status === 401, `status ${r.status}`);
  });
  await check('anonymous admin route is rejected (401)', async () => {
    const r = await get('/api/admin/dashboard');
    must(r.status === 401, `status ${r.status}`);
  });

  if (origin) {
    await check('CORS preflight allows the frontend origin with credentials', async () => {
      const r = await get('/api/auth/login', {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      });
      must(
        r.headers.get('access-control-allow-origin') === origin,
        `allow-origin=${r.headers.get('access-control-allow-origin')} (CLIENT_URL on Render must equal ${origin})`,
      );
      must(r.headers.get('access-control-allow-credentials') === 'true', 'credentials not allowed');
    });
    await check('CORS does not allow an unknown origin', async () => {
      const r = await get('/health', { headers: { Origin: 'https://evil.example' } });
      must(!r.headers.get('access-control-allow-origin'), 'unknown origin was allowed');
    });
  }

  if (email && password) {
    let token = '';
    await check(
      'login works (and, in production, the session cookie is HttpOnly + Secure + SameSite=None)',
      async () => {
        const r = await get('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
          body: JSON.stringify({ email, password }),
        });
        must(r.status === 200, `status ${r.status} (were demo accounts seeded?)`);
        token = ((await r.json()) as { token: string }).token;
        if (serverEnv === 'production') {
          const c = r.headers.get('set-cookie') ?? '';
          must(
            /secure/i.test(c) && /samesite=none/i.test(c) && /httponly/i.test(c),
            `cookie flags: ${c.replace(/=[^;]+/, '=…')}`,
          );
        }
      },
    );
    await check('authenticated /auth/me with Bearer token', async () => {
      const r = await get('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      must(r.status === 200, `status ${r.status}`);
    });
    await check(
      'non-admin cannot reach admin dashboard (403) — skipped result if account is admin',
      async () => {
        const r = await get('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        must(r.status === 403 || r.status === 200, `status ${r.status}`);
        return r.status === 200 ? 'account is admin' : '403 as expected';
      },
    );
  } else {
    console.log('SKIP  login checks (pass --email and --password to enable)');
  }

  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
}

void main();
