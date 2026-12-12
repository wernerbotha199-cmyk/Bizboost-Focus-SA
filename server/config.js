// Production configuration checks. Only strict when NODE_ENV=production; development behaves as before.
const PLACEHOLDERS = ['replace-this', 'replace-with', 'changethis', 'change-this', 'local-development'];
const looksPlaceholder = v => PLACEHOLDERS.some(p => String(v || '').toLowerCase().includes(p));

export const isProduction = () => process.env.NODE_ENV === 'production';

export function configProblems(env = process.env) {
  if (env.NODE_ENV !== 'production') return [];
  const p = [];
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || looksPlaceholder(env.JWT_SECRET)) p.push('JWT_SECRET must be a unique random string of at least 32 characters (not the example value).');
  if (!env.APP_ORIGIN || /localhost|127\.0\.0\.1/.test(env.APP_ORIGIN)) p.push('APP_ORIGIN must be the public https origin of the site (for example https://bizboost-sa.online).');
  return p;
}

export function adminSeedProblem(env = process.env) {
  if (env.NODE_ENV !== 'production') return null;
  const pw = env.ADMIN_PASSWORD || '';
  if (pw.length < 12 || looksPlaceholder(pw)) return 'ADMIN_PASSWORD must be set to a unique password of at least 12 characters before the first production start (the first administrator is created from it).';
  return null;
}

export function trustProxySetting(v = process.env.TRUST_PROXY) {
  if (v === undefined || v === '' || v === 'false') return false;
  if (v === 'true') return true;
  return /^\d+$/.test(v) ? Number(v) : v;
}
