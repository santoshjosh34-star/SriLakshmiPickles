import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type StaffRole = 'OWNER' | 'MASTER_ADMIN';

interface StoredCredential {
  usernameHash: string;
  passwordSalt: string;
  passwordHash: string;
  codeSalt?: string;
  codeHash?: string;
  recoveryEmail: string;
  envManaged: boolean;
}

const SESSION_SECRET = process.env.PORTAL_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function hashWithSalt(value: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(value, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function hashIdentifier(value: string): string {
  return crypto.createHash('sha256').update(value.trim()).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifySecret(plain: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashWithSalt(plain, salt);
  return safeEqualHex(hash, expectedHash);
}

function maskEmail(email: string): string {
  const trimmed = (email || '').trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}${'*'.repeat(Math.max(3, local.length - prefix.length))}@${domain}`;
}

function buildCredentialFromEnv(role: StaffRole): StoredCredential | null {
  if (role === 'OWNER') {
    const u = process.env.OWNER_USERNAME?.trim();
    const p = process.env.OWNER_PASSWORD;
    const r = process.env.OWNER_RECOVERY_EMAIL?.trim() || '';
    if (u && p) {
      const pw = hashWithSalt(p);
      return {
        usernameHash: hashIdentifier(u),
        passwordSalt: pw.salt,
        passwordHash: pw.hash,
        recoveryEmail: r,
        envManaged: true,
      };
    }
    return null;
  }
  const u = process.env.MASTER_USERNAME?.trim();
  const p = process.env.MASTER_PASSWORD;
  const c = process.env.MASTER_ACCESS_CODE;
  const r = process.env.MASTER_RECOVERY_EMAIL?.trim() || '';
  if (u && p && c) {
    const pw = hashWithSalt(p);
    const cd = hashWithSalt(c);
    return {
      usernameHash: hashIdentifier(u),
      passwordSalt: pw.salt,
      passwordHash: pw.hash,
      codeSalt: cd.salt,
      codeHash: cd.hash,
      recoveryEmail: r,
      envManaged: true,
    };
  }
  return null;
}

const credentialStore: Record<StaffRole, StoredCredential | null> = {
  OWNER: buildCredentialFromEnv('OWNER'),
  MASTER_ADMIN: buildCredentialFromEnv('MASTER_ADMIN'),
};

function getEffectiveCredential(role: StaffRole): StoredCredential | null {
  const fromEnv = buildCredentialFromEnv(role);
  if (fromEnv) return fromEnv;
  return credentialStore[role];
}

interface SignedPayload {
  role: StaffRole;
  sub: string;
  exp: number;
}

function signToken(payload: SignedPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SignedPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    if (parsed.role !== 'OWNER' && parsed.role !== 'MASTER_ADMIN') return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): SignedPayload | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

// Simple in-memory rate limiter for auth endpoints
const attemptsMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 12;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = attemptsMap.get(key);
  if (!entry || entry.resetAt < now) {
    attemptsMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

function clearRateLimit(key: string): void {
  attemptsMap.delete(key);
}

const setupSchema = z.object({
  role: z.enum(['OWNER', 'MASTER_ADMIN']),
  username: z.string().trim().min(4).max(80),
  password: z.string().min(8).max(120),
  accessCode: z.string().min(6).max(80).optional(),
  recoveryEmail: z.string().trim().email().max(160),
});

const loginSchema = z.object({
  role: z.enum(['OWNER', 'MASTER_ADMIN']),
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(120),
  accessCode: z.string().max(80).optional(),
});

const orderValidateSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  fulfillment: z.enum(['delivery', 'pickup']),
  address: z.string().trim().max(500),
  city: z.string().trim().max(100),
  pinCode: z.string().trim().max(12),
  paymentMethod: z.enum(['cod', 'upi']),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(128),
        sizeId: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1)
    .max(50),
});

const updateOwnerCredsSchema = z.object({
  username: z.string().trim().min(4).max(80).optional(),
  password: z.string().min(8).max(120).optional(),
  recoveryEmail: z.string().trim().email().max(160).optional(),
});

const recoveryTargetSchema = z.object({
  role: z.enum(['OWNER', 'MASTER_ADMIN']),
  username: z.string().trim().min(1).max(80).optional(),
});

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.get('/api/auth/status', (_req: Request, res: Response) => {
  const owner = getEffectiveCredential('OWNER');
  const master = getEffectiveCredential('MASTER_ADMIN');
  res.json({
    ownerConfigured: Boolean(owner),
    masterConfigured: Boolean(master),
    ownerEnvManaged: Boolean(buildCredentialFromEnv('OWNER')),
    masterEnvManaged: Boolean(buildCredentialFromEnv('MASTER_ADMIN')),
    ownerMaskedRecoveryEmail: owner ? maskEmail(owner.recoveryEmail) : '',
    masterMaskedRecoveryEmail: master ? maskEmail(master.recoveryEmail) : '',
  });
});

app.post('/api/auth/setup', (req: Request, res: Response) => {
  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please fill all required setup fields accurately.' });
    return;
  }
  const { role, username, password, accessCode, recoveryEmail } = parsed.data;
  if (buildCredentialFromEnv(role)) {
    res.status(403).json({ error: 'Credentials for this portal are managed via server secrets.' });
    return;
  }
  if (credentialStore[role]) {
    res.status(409).json({ error: 'This portal has already been initialized.' });
    return;
  }
  if (role === 'MASTER_ADMIN' && (!accessCode || accessCode.trim().length < 6)) {
    res.status(400).json({ error: 'Master Admin requires an access number code (at least 6 characters).' });
    return;
  }

  const pw = hashWithSalt(password);
  const cd = role === 'MASTER_ADMIN' && accessCode ? hashWithSalt(accessCode.trim()) : undefined;
  credentialStore[role] = {
    usernameHash: hashIdentifier(username),
    passwordSalt: pw.salt,
    passwordHash: pw.hash,
    codeSalt: cd?.salt,
    codeHash: cd?.hash,
    recoveryEmail: recoveryEmail.toLowerCase(),
    envManaged: false,
  };

  const expiresAt = Date.now() + SESSION_TTL_MS;
  const token = signToken({ role, sub: hashIdentifier(username).slice(0, 16), exp: expiresAt });
  res.status(201).json({
    role,
    username,
    token,
    expiresAt,
    maskedRecoveryEmail: maskEmail(recoveryEmail),
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid login request.' });
    return;
  }
  const { role, username, password, accessCode } = parsed.data;
  const ip = req.ip || 'unknown';
  const rateKey = `${ip}:${role}`;
  if (!checkRateLimit(rateKey)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes and try again.' });
    return;
  }

  const stored = getEffectiveCredential(role);
  if (!stored) {
    res.status(404).json({ error: 'Portal credentials have not been configured yet.' });
    return;
  }

  const incomingUserHash = hashIdentifier(username);
  const userMatches = safeEqualHex(incomingUserHash, stored.usernameHash);
  const passMatches = verifySecret(password, stored.passwordSalt, stored.passwordHash);
  let codeMatches = true;
  if (role === 'MASTER_ADMIN') {
    codeMatches =
      Boolean(accessCode && stored.codeSalt && stored.codeHash) &&
      verifySecret(accessCode!.trim(), stored.codeSalt!, stored.codeHash!);
  }

  if (!userMatches || !passMatches || !codeMatches) {
    res.status(401).json({
      error:
        role === 'MASTER_ADMIN'
          ? 'Invalid username, password, or access number code.'
          : 'Invalid username or password.',
    });
    return;
  }

  clearRateLimit(rateKey);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const token = signToken({ role, sub: incomingUserHash.slice(0, 16), exp: expiresAt });
  res.json({
    role,
    username,
    token,
    expiresAt,
    maskedRecoveryEmail: maskEmail(stored.recoveryEmail),
  });
});

app.post('/api/auth/session', (req: Request, res: Response) => {
  const payload = extractBearer(req);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  res.json({ role: payload.role, expiresAt: payload.exp });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/auth/resolve-recovery-email', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`${ip}:recovery`)) {
    res.status(429).json({ error: 'Too many recovery requests. Please try again later.' });
    return;
  }
  const parsed = recoveryTargetSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request.' });
    return;
  }
  const { role, username } = parsed.data;
  const session = extractBearer(req);
  const stored = getEffectiveCredential(role);
  if (!stored || !stored.recoveryEmail) {
    res.status(404).json({ error: 'No recovery email is configured for this portal yet.' });
    return;
  }

  const authorizedBySession = session && (session.role === 'MASTER_ADMIN' || session.role === role);
  const authorizedByUsername =
    Boolean(username) && safeEqualHex(hashIdentifier(username!), stored.usernameHash);

  if (!authorizedBySession && !authorizedByUsername) {
    res.status(403).json({ error: 'Enter the matching portal username to send the Firebase reset link.' });
    return;
  }

  res.json({
    recoveryEmail: stored.recoveryEmail,
    maskedRecoveryEmail: maskEmail(stored.recoveryEmail),
  });
});

app.post('/api/auth/update-owner-credentials', (req: Request, res: Response) => {
  const session = extractBearer(req);
  if (!session || session.role !== 'MASTER_ADMIN') {
    res.status(403).json({ error: 'Master Admin authorization required.' });
    return;
  }
  if (buildCredentialFromEnv('OWNER')) {
    res.status(403).json({
      error: 'Owner credentials are set via server environment secrets. Update them in Settings → Secrets.',
    });
    return;
  }
  const parsed = updateOwnerCredsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid credential update payload.' });
    return;
  }
  const current = credentialStore.OWNER;
  if (!current && (!parsed.data.username || !parsed.data.password)) {
    res.status(400).json({ error: 'Both username and password are required to create Owner credentials.' });
    return;
  }

  const pw = parsed.data.password ? hashWithSalt(parsed.data.password) : null;
  credentialStore.OWNER = {
    usernameHash: parsed.data.username ? hashIdentifier(parsed.data.username) : current!.usernameHash,
    passwordSalt: pw ? pw.salt : current!.passwordSalt,
    passwordHash: pw ? pw.hash : current!.passwordHash,
    recoveryEmail: parsed.data.recoveryEmail
      ? parsed.data.recoveryEmail.toLowerCase()
      : current?.recoveryEmail || '',
    envManaged: false,
  };

  res.json({
    ok: true,
    maskedRecoveryEmail: maskEmail(credentialStore.OWNER.recoveryEmail),
  });
});

app.post('/api/orders/validate', (req: Request, res: Response) => {
  const parsed = orderValidateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check your order details and try again.' });
    return;
  }
  const data = parsed.data;
  const digits = data.phone.replace(/\D/g, '');
  const normalizedPhone = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }
  if (data.fulfillment === 'delivery') {
    if (data.address.length < 6 || data.city.length < 2 || !/^\d{6}$/.test(data.pinCode)) {
      res.status(400).json({ error: 'Delivery orders require a full address, city, and 6-digit PIN code.' });
      return;
    }
  }
  res.json({ ok: true, normalizedPhone });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    const indexHtml = fs.existsSync(path.join(distDir, 'index.html'))
      ? path.join(distDir, 'index.html')
      : path.resolve(__dirname, '../dist/index.html');
    const staticRoot = path.dirname(indexHtml);
    app.use(express.static(staticRoot));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(indexHtml);
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Sri Lakshmi Pickles server running on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
