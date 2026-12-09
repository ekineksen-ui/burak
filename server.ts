import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Salted scrypt digest for the requested teacher account when TEACHER_PASSWORD env var is unset
const PREVIEW_TEACHER_USER = 'Erk';
const PREVIEW_PASS_SALT = '41a2f0754d7592fac43aa06d2d878e63';
const PREVIEW_PASS_HASH =
  '3dba1bff0f03e1662ba3325ed7f11be06e445f3d9e1fe1c02ed20a0591e9bc12b6539e48eaf56dca7136948d36c626abba35ef06a8856fdb4e483e11e48db9ef';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'teacher-state.json');

interface TeacherPlanState {
  completedWeeks: Record<string, boolean>;
  notes: Record<string, string>;
  lastGrade: 5 | 6 | 7;
  updatedAt: string;
}

const DEFAULT_STATE: TeacherPlanState = {
  completedWeeks: {},
  notes: {},
  lastGrade: 5,
  updatedAt: new Date().toISOString(),
};

function ensureDataFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(STATE_FILE)) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(DEFAULT_STATE, null, 2), 'utf8');
  }
}

function readTeacherState(): TeacherPlanState {
  try {
    ensureDataFile();
    if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) {
      return {...DEFAULT_STATE};
    }
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<TeacherPlanState>;
    const completedWeeks: Record<string, boolean> = {};
    if (parsed.completedWeeks && typeof parsed.completedWeeks === 'object') {
      for (const [k, v] of Object.entries(parsed.completedWeeks)) {
        if (/^[567]-w\d{2}$/.test(k) && typeof v === 'boolean') {
          completedWeeks[k] = v;
        }
      }
    }
    const notes: Record<string, string> = {};
    if (parsed.notes && typeof parsed.notes === 'object') {
      for (const [k, v] of Object.entries(parsed.notes)) {
        if (/^[567]-w\d{2}$/.test(k) && typeof v === 'string') {
          notes[k] = v.slice(0, 2000);
        }
      }
    }
    const lastGrade = parsed.lastGrade === 6 || parsed.lastGrade === 7 ? parsed.lastGrade : 5;
    return {
      completedWeeks,
      notes,
      lastGrade,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return {...DEFAULT_STATE};
  }
}

function writeTeacherState(state: TeacherPlanState): void {
  ensureDataFile();
  if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid state storage path');
  }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyCredentials(username: string, password: string): boolean {
  const expectedUser = (process.env.TEACHER_USERNAME || PREVIEW_TEACHER_USER).trim();
  if (!timingSafeEqualStr(username.trim(), expectedUser)) {
    return false;
  }
  const envPass = process.env.TEACHER_PASSWORD;
  if (envPass && envPass.length > 0) {
    return timingSafeEqualStr(password, envPass);
  }
  const derived = crypto.scryptSync(password, PREVIEW_PASS_SALT, 64);
  const expected = Buffer.from(PREVIEW_PASS_HASH, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

function createSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + SESSION_TTL_MS,
    }),
    'utf8',
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string): {sub: string; exp: number} | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeEqualStr(signature, expectedSig)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') {
      return null;
    }
    if (Date.now() > decoded.exp) {
      return null;
    }
    return {sub: decoded.sub, exp: decoded.exp};
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  user?: string;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({error: 'Oturum doğrulanamadı. Lütfen giriş yapın.'});
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({error: 'Oturum süresi doldu veya geçersiz.'});
    return;
  }
  req.user = session.sub;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = req.body as {username?: unknown; password?: unknown};
    const username = typeof body?.username === 'string' ? body.username : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username.trim() || !password) {
      res.status(400).json({error: 'Kullanıcı adı ve şifre alanları zorunludur.'});
      return;
    }

    if (!verifyCredentials(username, password)) {
      res.status(401).json({error: 'Kullanıcı adı veya şifre hatalı.'});
      return;
    }

    const canonicalUser = (process.env.TEACHER_USERNAME || PREVIEW_TEACHER_USER).trim();
    const token = createSessionToken(canonicalUser);
    res.json({token, username: canonicalUser});
  });

  app.get('/api/auth/session', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({username: req.user});
  });

  app.get('/api/plan-state', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const state = readTeacherState();
    res.json(state);
  });

  app.put('/api/plan-state', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      completedWeeks?: unknown;
      notes?: unknown;
      lastGrade?: unknown;
    };

    const current = readTeacherState();
    const nextCompleted: Record<string, boolean> = {...current.completedWeeks};
    const nextNotes: Record<string, string> = {...current.notes};

    if (body.completedWeeks !== undefined) {
      if (typeof body.completedWeeks !== 'object' || body.completedWeeks === null || Array.isArray(body.completedWeeks)) {
        res.status(400).json({error: 'Geçersiz tamamlanma verisi.'});
        return;
      }
      for (const key of Object.keys(nextCompleted)) {
        delete nextCompleted[key];
      }
      for (const [k, v] of Object.entries(body.completedWeeks as Record<string, unknown>)) {
        if (/^[567]-w\d{2}$/.test(k) && typeof v === 'boolean' && v) {
          nextCompleted[k] = true;
        }
      }
    }

    if (body.notes !== undefined) {
      if (typeof body.notes !== 'object' || body.notes === null || Array.isArray(body.notes)) {
        res.status(400).json({error: 'Geçersiz not verisi.'});
        return;
      }
      for (const key of Object.keys(nextNotes)) {
        delete nextNotes[key];
      }
      for (const [k, v] of Object.entries(body.notes as Record<string, unknown>)) {
        if (/^[567]-w\d{2}$/.test(k) && typeof v === 'string' && v.trim().length > 0) {
          nextNotes[k] = v.slice(0, 2000);
        }
      }
    }

    let nextGrade: 5 | 6 | 7 = current.lastGrade;
    if (body.lastGrade === 5 || body.lastGrade === 6 || body.lastGrade === 7) {
      nextGrade = body.lastGrade;
    }

    const updated: TeacherPlanState = {
      completedWeeks: nextCompleted,
      notes: nextNotes,
      lastGrade: nextGrade,
      updatedAt: new Date().toISOString(),
    };

    writeTeacherState(updated);
    res.json(updated);
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
