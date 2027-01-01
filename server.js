'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA = process.env.AITDIN_DATA_DIR || path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true });
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
const IS_PROD = process.env.NODE_ENV === 'production';
const DEMO_ENABLED = !IS_PROD && process.env.AITDIN_DEMO_MODE !== 'false';
const DB = new DatabaseSync(path.join(DATA, 'aitdin.sqlite'));
DB.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA temp_store = MEMORY; PRAGMA cache_size = -8000;');
DB.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'white' CHECK(theme IN ('white','black','gold')),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE TABLE IF NOT EXISTS likes (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY(post_id, user_id)
);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS communities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS community_members (
  community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL,
  PRIMARY KEY(community_id, user_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(sender_id, recipient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(recipient_id, read_at, created_at);
CREATE TABLE IF NOT EXISTS blocks (
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY(blocker_id, blocked_id)
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS follows (
  follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY(follower_id, following_id),
  CHECK(follower_id <> following_id)
);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id, created_at DESC);
CREATE TABLE IF NOT EXISTS bookmarks (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY(user_id, post_id)
);
CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  settings_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
`);
const postColumns = DB.prepare('PRAGMA table_info(posts)').all().map(column => column.name);
if (!postColumns.includes('community_id')) DB.exec('ALTER TABLE posts ADD COLUMN community_id TEXT REFERENCES communities(id) ON DELETE SET NULL');
DB.exec('CREATE INDEX IF NOT EXISTS idx_posts_community_created ON posts(community_id, created_at DESC)');
DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());

const now = () => new Date().toISOString();
const uid = (prefix = '') => prefix + crypto.randomBytes(9).toString('base64url');
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) => ({
  salt,
  hash: crypto.scryptSync(password, salt, 64).toString('hex')
});
const verifyPassword = (password, salt, stored) => {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(stored, 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
};
const demoUsers = [
  { id: 'usr_aya', handle: 'aya.notes', displayName: 'Ая Нур', bio: 'Замечаю детали, собираю истории и делюсь тем, что вдохновляет.' },
  { id: 'usr_timur', handle: 'timur.builds', displayName: 'Тимур Алиев', bio: 'Делаю небольшие вещи с большим вниманием к деталям.' },
  { id: 'usr_mira', handle: 'mira.green', displayName: 'Мира Чен', bio: 'Природа, книги и спокойный ритм.' },
  { id: 'usr_lev', handle: 'lev.draws', displayName: 'Лев Орлов', bio: 'Рисую, исследую и задаю вопросы.' }
];
const seedUser = DB.prepare('SELECT id FROM users WHERE id = ?');
if (DEMO_ENABLED) for (const user of demoUsers) {
  if (!seedUser.get(user.id)) {
    const pass = hashPassword('AitdinDemo2027!');
    DB.prepare(`INSERT INTO users(id,handle,display_name,bio,password_hash,password_salt,theme,created_at)
      VALUES(?,?,?,?,?,?,?,?)`).run(user.id, user.handle, user.displayName, user.bio, pass.hash, pass.salt, 'white', now());
  }
}
const communitySeeds = [
  ['com_nature','nature-journal','Nature Journal','Наблюдения за природой, маршруты и бережные привычки.','Природа'],
  ['com_design','design-room','Design Room','Обсуждаем визуальные идеи, интерфейсы и творческие процессы.','Дизайн'],
  ['com_tech','thoughtful-tech','Thoughtful Tech','Технологии без шума: проекты, инструменты и объяснения.','Технологии'],
  ['com_books','reading-table','Reading Table','Книги, заметки на полях и разговоры после последней страницы.','Книги'],
  ['com_photo','slow-photography','Slow Photography','Фотография, свет, композиция и истории кадров.','Фотография'],
  ['com_learning','open-notes','Open Notes','Совместное обучение и обмен полезными материалами.','Обучение']
];
for (const c of communitySeeds) {
  DB.prepare(`INSERT OR IGNORE INTO communities(id,slug,name,description,category,created_by,created_at)
    VALUES(?,?,?,?,?,?,?)`).run(...c, DEMO_ENABLED ? 'usr_aya' : null, now());
}
const postCount = DB.prepare('SELECT COUNT(*) AS n FROM posts').get().n;
if (!postCount && DEMO_ENABLED) {
  const items = [
    ['post_1','usr_aya','Сегодня вышла на короткую прогулку без маршрута. В итоге нашла тихую улицу, которую раньше совсем не замечала. Иногда полезно оставить план немного свободным.'],
    ['post_2','usr_timur','Собрал небольшой прототип за вечер. Самое полезное оказалось не в новой функции, а в том, что я убрал три лишних шага.'],
    ['post_3','usr_mira','В книге попалась мысль: хорошая заметка не обязана быть длинной — она должна возвращать к важному. Записала её здесь, чтобы не потерять.'],
    ['post_4','usr_lev','Пробую делать быстрые зарисовки предметов вокруг. Десять минут наблюдения дают больше, чем попытка сразу сделать идеально.']
  ];
  for (const p of items) DB.prepare('INSERT INTO posts(id,user_id,body,created_at) VALUES(?,?,?,?)').run(...p, now());
  DB.prepare('INSERT INTO likes(post_id,user_id,created_at) VALUES(?,?,?)').run('post_1','usr_timur',now());
  DB.prepare('INSERT INTO likes(post_id,user_id,created_at) VALUES(?,?,?)').run('post_1','usr_mira',now());
  DB.prepare('INSERT INTO likes(post_id,user_id,created_at) VALUES(?,?,?)').run('post_2','usr_aya',now());
  DB.prepare('INSERT INTO comments(id,post_id,user_id,body,created_at) VALUES(?,?,?,?,?)').run('c_1','post_1','usr_mira','Люблю такие находки. Спасибо, что поделилась!',now());
  DB.prepare('INSERT INTO comments(id,post_id,user_id,body,created_at) VALUES(?,?,?,?,?)').run('c_2','post_2','usr_aya','Три шага — это уже заметная разница.',now());
  for (const [communityId, userId] of [['com_nature','usr_aya'],['com_nature','usr_mira'],['com_design','usr_aya'],['com_design','usr_lev'],['com_tech','usr_timur'],['com_books','usr_mira'],['com_photo','usr_lev'],['com_learning','usr_timur']]) {
    DB.prepare('INSERT OR IGNORE INTO community_members(community_id,user_id,joined_at) VALUES(?,?,?)').run(communityId,userId,now());
  }
  const demoMessages = [
    ['msg_1','usr_aya','usr_mira','Увидела твою заметку о книге. Как тебе финал?'],
    ['msg_2','usr_mira','usr_aya','Мне понравилось, что всё осталось немного открытым.'],
    ['msg_3','usr_aya','usr_timur','Привет! Как продвигается прототип?'],
    ['msg_4','usr_timur','usr_aya','Уже лучше. Сегодня убрал лишние шаги в форме.']
  ];
  for (const m of demoMessages) DB.prepare('INSERT INTO messages(id,sender_id,recipient_id,body,created_at) VALUES(?,?,?,?,?)').run(...m, now());
}

const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.json':'application/json; charset=utf-8', '.webmanifest':'application/manifest+json; charset=utf-8', '.svg':'image/svg+xml' };
const rateBuckets = new Map();
const eventClients = new Map();
const DEFAULT_SETTINGS = Object.freeze({ replies:true, messages:true, communities:true, profileHints:true, messagePreview:true });
function getSettings(userId) {
  const row = DB.prepare('SELECT settings_json AS value FROM user_settings WHERE user_id=?').get(userId);
  let saved = {}; try { saved = row ? JSON.parse(row.value) : {}; } catch {}
  return { ...DEFAULT_SETTINGS, ...saved };
}
function pushEvent(userId, event, payload) {
  const clients = eventClients.get(userId); if (!clients) return;
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) { try { client.write(frame); } catch { clients.delete(client); } }
}
function createNotification(userId, actorId, type, entityType, entityId, body) {
  if (!userId || userId === actorId) return null;
  const id = uid('ntf_'), createdAt = now();
  DB.prepare('INSERT INTO notifications(id,user_id,actor_id,type,entity_type,entity_id,body,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(id,userId,actorId,type,entityType,entityId,body,createdAt);
  const notification = { id, userId, actorId, type, entityType, entityId, body, createdAt, readAt:null };
  pushEvent(userId, 'notification', notification);
  return notification;
}
function rateLimit(key, limit = 20, windowMs = 60_000) {
  const t = Date.now();
  if (rateBuckets.size > 10000) for (const [k, v] of rateBuckets) if (t > v.until) rateBuckets.delete(k);
  const entry = rateBuckets.get(key);
  if (!entry || t > entry.until) { rateBuckets.set(key, { count: 1, until: t + windowMs }); return true; }
  entry.count++;
  return entry.count <= limit;
}
function send(res, status, data, headers = {}) {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': typeof data === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'same-origin', ...headers });
  res.end(payload);
}
function cookieValue(req, name) {
  const raw = req.headers.cookie || '';
  const part = raw.split(';').map(x => x.trim()).find(x => x.startsWith(name + '='));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : '';
}
function currentUser(req) {
  const token = cookieValue(req, 'aitdin_session');
  if (!token) return null;
  const row = DB.prepare(`SELECT u.id,u.handle,u.display_name AS displayName,u.bio,u.theme,u.created_at AS createdAt
    FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`).get(sha(token), Date.now());
  return row || null;
}
function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) send(res, 401, { error:'Требуется войти в аккаунт.' });
  return user;
}
async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1_000_000) throw Object.assign(new Error('Слишком большой запрос.'), { status:413 });
  }
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw Object.assign(new Error('Некорректный JSON.'), { status:400 }); }
}
function clean(value, max = 500) { return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0,max); }
function setSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(sha(token),userId,Date.now()+30*24*60*60*1000);
  const secure = IS_PROD ? '; Secure' : '';
  res.setHeader('Set-Cookie', `aitdin_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30*24*60*60}${secure}`);
}
function userById(id) { return DB.prepare('SELECT id,handle,display_name AS displayName,bio,theme,created_at AS createdAt FROM users WHERE id=?').get(id); }
function isBlocked(a,b) { return !!DB.prepare('SELECT 1 FROM blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(a,b,b,a); }
function listPosts(viewerId) {
  return DB.prepare(`SELECT p.id,p.body,p.created_at AS createdAt,u.id AS authorId,u.handle,u.display_name AS displayName,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) AS comments,
    EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id=p.id AND l2.user_id=?) AS liked,
    EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id=p.id AND b.user_id=?) AS bookmarked,
    p.community_id AS communityId
    FROM posts p JOIN users u ON u.id=p.user_id
    WHERE NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=p.user_id) OR (b.blocker_id=p.user_id AND b.blocked_id=?))
    ORDER BY p.created_at DESC LIMIT 40`).all(viewerId || '', viewerId || '', viewerId || '', viewerId || '');
}
function listCommunities(viewerId) {
  return DB.prepare(`SELECT c.id,c.slug,c.name,c.description,c.category,c.created_at AS createdAt,
    (SELECT COUNT(*) FROM community_members m WHERE m.community_id=c.id) AS members,
    EXISTS(SELECT 1 FROM community_members mine WHERE mine.community_id=c.id AND mine.user_id=?) AS joined
    FROM communities c ORDER BY members DESC, c.name`).all(viewerId || '');
}
function listConversations(viewerId) {
  return DB.prepare(`SELECT u.id,u.handle,u.display_name AS displayName,u.bio,
    (SELECT body FROM messages m WHERE (m.sender_id=u.id AND m.recipient_id=?) OR (m.sender_id=? AND m.recipient_id=u.id) ORDER BY created_at DESC LIMIT 1) AS lastMessage,
    (SELECT created_at FROM messages m WHERE (m.sender_id=u.id AND m.recipient_id=?) OR (m.sender_id=? AND m.recipient_id=u.id) ORDER BY created_at DESC LIMIT 1) AS lastAt,
    (SELECT COUNT(*) FROM messages m WHERE m.sender_id=u.id AND m.recipient_id=? AND m.read_at IS NULL) AS unread
    FROM users u WHERE u.id<>? AND EXISTS(SELECT 1 FROM messages x WHERE (x.sender_id=u.id AND x.recipient_id=?) OR (x.sender_id=? AND x.recipient_id=u.id))
    AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.blocker_id=u.id AND b.blocked_id=?) OR (b.blocker_id=? AND b.blocked_id=u.id))
    ORDER BY lastAt DESC`).all(viewerId,viewerId,viewerId,viewerId,viewerId,viewerId,viewerId,viewerId,viewerId,viewerId);
}
function bootstrap(user) {
  if (!user) return { user:null, posts:listPosts(''), communities:listCommunities(''), conversations:[], people:DB.prepare('SELECT id,handle,display_name AS displayName,bio FROM users ORDER BY display_name LIMIT 30').all(), stats:null };
  const settings=getSettings(user.id);
  const savedPosts=DB.prepare(`SELECT p.id,p.body,p.created_at AS createdAt,u.id AS authorId,u.handle,u.display_name AS displayName,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) AS comments,
    EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id=p.id AND l2.user_id=?) AS liked,
    1 AS bookmarked,p.community_id AS communityId
    FROM bookmarks b JOIN posts p ON p.id=b.post_id JOIN users u ON u.id=p.user_id
    WHERE b.user_id=? ORDER BY b.created_at DESC LIMIT 40`).all(user.id,user.id);
  const notifications=DB.prepare(`SELECT n.id,n.type,n.entity_type AS entityType,n.entity_id AS entityId,n.body,n.read_at AS readAt,n.created_at AS createdAt,
    u.id AS actorId,u.handle AS actorHandle,u.display_name AS actorDisplayName
    FROM notifications n LEFT JOIN users u ON u.id=n.actor_id WHERE n.user_id=? ORDER BY n.created_at DESC LIMIT 15`).all(user.id);
  return { user, posts:listPosts(user.id), savedPosts, communities:listCommunities(user.id), conversations:listConversations(user.id),
    people:DB.prepare(`SELECT u.id,u.handle,u.display_name AS displayName,u.bio,EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.following_id=u.id) AS following
      FROM users u WHERE u.id<>? AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?)) ORDER BY u.display_name LIMIT 30`).all(user.id,user.id,user.id,user.id),
    notifications, unreadNotifications:DB.prepare('SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read_at IS NULL').get(user.id).n,
    settings, stats:{
      posts:DB.prepare('SELECT COUNT(*) n FROM posts WHERE user_id=?').get(user.id).n,
      followers:DB.prepare('SELECT COUNT(*) n FROM follows WHERE following_id=?').get(user.id).n,
      following:DB.prepare('SELECT COUNT(*) n FROM follows WHERE follower_id=?').get(user.id).n
    } };
}
function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  try {
    if (pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && !checkOrigin(req)) return send(res,403,{error:'Запрос отклонён.'});
      if (req.method === 'GET' && pathname === '/api/health') { DB.prepare('SELECT 1 AS ok').get(); return send(res,200,{status:'ok',database:'ok'}); }
      if (req.method === 'GET' && pathname === '/api/events') {
        const user=currentUser(req); if(!user) return send(res,401,{error:'Войди в аккаунт, чтобы продолжить.'});
        res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
        res.write('event: ready\ndata: {}\n\n');
        if(!eventClients.has(user.id)) eventClients.set(user.id,new Set());
        const clients=eventClients.get(user.id); clients.add(res);
        const heartbeat=setInterval(()=>{try{res.write(': keep-alive\n\n');}catch{}},25000); heartbeat.unref?.();
        res.on('close',()=>{clearInterval(heartbeat);clients.delete(res);if(!clients.size)eventClients.delete(user.id);});
        return;
      }
      if (req.method === 'GET' && pathname === '/api/session') return send(res,200,{user:currentUser(req),demoEnabled:DEMO_ENABLED});
      if (req.method === 'GET' && pathname === '/api/bootstrap') return send(res,200,bootstrap(currentUser(req)));

      if (pathname === '/api/auth/register' && req.method === 'POST') {
        if (!rateLimit((req.socket.remoteAddress||'')+':register',5,15*60_000)) return send(res,429,{error:'Слишком много попыток. Попробуй позже.'});
        const b = await readBody(req);
        const handle = clean(b.handle,24).toLowerCase().replace(/[^a-z0-9_.]/g,'');
        const displayName = clean(b.displayName,40);
        const password = String(b.password||'');
        if (!/^[a-z0-9_][a-z0-9_.]{2,23}$/.test(handle)) return send(res,400,{error:'Ник должен содержать 3–24 символа: латинские буквы, цифры, точку или _. Начни с буквы или цифры.'});
        if (displayName.length < 2) return send(res,400,{error:'Укажи имя длиной хотя бы 2 символа.'});
        if (password.length < 10 || password.length > 128) return send(res,400,{error:'Пароль должен содержать от 10 до 128 символов.'});
        if (DB.prepare('SELECT 1 FROM users WHERE handle=?').get(handle)) return send(res,409,{error:'Этот ник уже занят.'});
        const id=uid('usr_'), pass=hashPassword(password);
        DB.prepare('INSERT INTO users(id,handle,display_name,bio,password_hash,password_salt,theme,created_at) VALUES(?,?,?,?,?,?,?,?)').run(id,handle,displayName,'',pass.hash,pass.salt,'white',now());
        setSession(res,id);
        return send(res,201,{user:userById(id)});
      }
      if (pathname === '/api/auth/login' && req.method === 'POST') {
        if (!rateLimit((req.socket.remoteAddress||'')+':login',12,15*60_000)) return send(res,429,{error:'Слишком много попыток. Попробуй позже.'});
        const b=await readBody(req), handle=clean(b.handle,24).toLowerCase(), password=String(b.password||'');
        const row=DB.prepare('SELECT * FROM users WHERE handle=?').get(handle);
        if (!row || !verifyPassword(password,row.password_salt,row.password_hash)) return send(res,401,{error:'Неверный ник или пароль.'});
        setSession(res,row.id); return send(res,200,{user:userById(row.id)});
      }
      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        const token=cookieValue(req,'aitdin_session'); if(token) DB.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(token));
        res.setHeader('Set-Cookie',`aitdin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${IS_PROD?'; Secure':''}`);
        return send(res,200,{ok:true});
      }

      const user = currentUser(req);
      if (!user) return send(res,401,{error:'Войди в аккаунт, чтобы продолжить.'});
      if (pathname === '/api/me' && req.method === 'PATCH') {
        const b=await readBody(req), displayName=clean(b.displayName,40), bio=clean(b.bio,180);
        if(displayName.length<2) return send(res,400,{error:'Имя должно содержать минимум 2 символа.'});
        DB.prepare('UPDATE users SET display_name=?,bio=? WHERE id=?').run(displayName,bio,user.id);
        return send(res,200,{user:userById(user.id)});
      }
      if (pathname === '/api/me/password' && req.method === 'POST') {
        const b=await readBody(req), currentPassword=String(b.currentPassword||''), newPassword=String(b.newPassword||'');
        const row=DB.prepare('SELECT password_hash,password_salt FROM users WHERE id=?').get(user.id);
        if(!verifyPassword(currentPassword,row.password_salt,row.password_hash)) return send(res,400,{error:'Текущий пароль указан неверно.'});
        if(newPassword.length<10||newPassword.length>128) return send(res,400,{error:'Новый пароль должен содержать от 10 до 128 символов.'});
        const pass=hashPassword(newPassword);
        DB.prepare('UPDATE users SET password_hash=?,password_salt=? WHERE id=?').run(pass.hash,pass.salt,user.id);
        const sessionToken=cookieValue(req,'aitdin_session');DB.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(user.id,sha(sessionToken));
        return send(res,200,{ok:true});
      }
      if (pathname === '/api/settings/theme' && req.method === 'PATCH') {
        const b=await readBody(req); if(!['white','black','gold'].includes(b.theme)) return send(res,400,{error:'Недопустимая тема.'});
        DB.prepare('UPDATE users SET theme=? WHERE id=?').run(b.theme,user.id);
        return send(res,200,{theme:b.theme});
      }
      if (pathname === '/api/me/preferences' && req.method === 'PATCH') {
        const b=await readBody(req), allowed=Object.keys(DEFAULT_SETTINGS), current=getSettings(user.id), next={...current};
        for (const key of allowed) if (typeof b[key] === 'boolean') next[key]=b[key];
        DB.prepare(`INSERT INTO user_settings(user_id,settings_json,updated_at) VALUES(?,?,?)
          ON CONFLICT(user_id) DO UPDATE SET settings_json=excluded.settings_json,updated_at=excluded.updated_at`)
          .run(user.id,JSON.stringify(next),now());
        return send(res,200,{settings:next});
      }
      if (pathname === '/api/me/export' && req.method === 'GET') {
        const profile=userById(user.id);
        const posts=DB.prepare('SELECT * FROM posts WHERE user_id=? ORDER BY created_at DESC').all(user.id);
        const comments=DB.prepare('SELECT * FROM comments WHERE user_id=? ORDER BY created_at DESC').all(user.id);
        const follows=DB.prepare('SELECT * FROM follows WHERE follower_id=? OR following_id=?').all(user.id,user.id);
        const memberships=DB.prepare('SELECT * FROM community_members WHERE user_id=?').all(user.id);
        const messages=DB.prepare('SELECT * FROM messages WHERE sender_id=? OR recipient_id=? ORDER BY created_at').all(user.id,user.id);
        const payload=JSON.stringify({exportedAt:now(),profile,settings:getSettings(user.id),posts,comments,follows,memberships,messages},null,2);
        res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="aitdin-account-export.json"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(payload);return;
      }
      if (pathname === '/api/me' && req.method === 'DELETE') {
        const b=await readBody(req), row=DB.prepare('SELECT password_hash,password_salt FROM users WHERE id=?').get(user.id);
        if(!row || !verifyPassword(String(b.password||''),row.password_salt,row.password_hash)) return send(res,400,{error:'Пароль указан неверно.'});
        DB.prepare('DELETE FROM users WHERE id=?').run(user.id);
        res.setHeader('Set-Cookie',`aitdin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${IS_PROD?'; Secure':''}`);
        return send(res,200,{ok:true});
      }
      if (pathname === '/api/notifications/read' && req.method === 'POST') {
        DB.prepare('UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL').run(now(),user.id);
        return send(res,200,{ok:true});
      }
      if (pathname === '/api/posts' && req.method === 'POST') {
        if(!rateLimit(user.id+':posts',12,60_000))return send(res,429,{error:'Слишком часто публикуешь. Сделай небольшую паузу.'});
        const b=await readBody(req), body=clean(b.body,1200), communityId=clean(b.communityId,80)||null;
        if(body.length<1) return send(res,400,{error:'Добавь текст записи.'});
        if(communityId && !DB.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,user.id)) return send(res,403,{error:'Сначала вступи в это сообщество.'});
        const id=uid('post_'); DB.prepare('INSERT INTO posts(id,user_id,body,created_at,community_id) VALUES(?,?,?,?,?)').run(id,user.id,body,now(),communityId);
        if (communityId) {
          const members=DB.prepare('SELECT user_id FROM community_members WHERE community_id=? AND user_id<>? LIMIT 500').all(communityId,user.id);
          for (const member of members) if (getSettings(member.user_id).communities) createNotification(member.user_id,user.id,'community_post','community',communityId,'Новая публикация в сообществе.');
        }
        return send(res,201,{post:DB.prepare(`SELECT p.id,p.body,p.created_at AS createdAt,u.id AS authorId,u.handle,u.display_name AS displayName,0 AS likes,0 AS comments,0 AS liked,0 AS bookmarked,p.community_id AS communityId FROM posts p JOIN users u ON u.id=p.user_id WHERE p.id=?`).get(id)});
      }
      const likeMatch=pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
      if(likeMatch && req.method==='POST') {
        const post=DB.prepare('SELECT id FROM posts WHERE id=?').get(likeMatch[1]); if(!post)return send(res,404,{error:'Запись не найдена.'});
        const old=DB.prepare('SELECT 1 FROM likes WHERE post_id=? AND user_id=?').get(post.id,user.id);
        if(old) DB.prepare('DELETE FROM likes WHERE post_id=? AND user_id=?').run(post.id,user.id);
        else { DB.prepare('INSERT INTO likes(post_id,user_id,created_at) VALUES(?,?,?)').run(post.id,user.id,now()); const author=DB.prepare('SELECT user_id FROM posts WHERE id=?').get(post.id); if(getSettings(author.user_id).replies) createNotification(author.user_id,user.id,'like','post',post.id,'Отметил(а) твою запись.'); }
        return send(res,200,{liked:!old,count:DB.prepare('SELECT COUNT(*) n FROM likes WHERE post_id=?').get(post.id).n});
      }
      const bookmarkMatch=pathname.match(/^\/api\/posts\/([^/]+)\/bookmark$/);
      if(bookmarkMatch && req.method==='POST') {
        const post=DB.prepare('SELECT id FROM posts WHERE id=?').get(bookmarkMatch[1]);if(!post)return send(res,404,{error:'Запись не найдена.'});
        const old=DB.prepare('SELECT 1 FROM bookmarks WHERE user_id=? AND post_id=?').get(user.id,post.id);
        if(old)DB.prepare('DELETE FROM bookmarks WHERE user_id=? AND post_id=?').run(user.id,post.id);
        else DB.prepare('INSERT INTO bookmarks(user_id,post_id,created_at) VALUES(?,?,?)').run(user.id,post.id,now());
        return send(res,200,{bookmarked:!old});
      }
      const commentsMatch=pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
      if(commentsMatch && req.method==='GET') {
        const items=DB.prepare(`SELECT c.id,c.body,c.created_at AS createdAt,u.handle,u.display_name AS displayName FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? ORDER BY c.created_at ASC`).all(commentsMatch[1]);
        return send(res,200,{comments:items});
      }
      if(commentsMatch && req.method==='POST') {
        if(!rateLimit(user.id+':comments',30,60_000))return send(res,429,{error:'Слишком много комментариев за короткое время.'});
        const b=await readBody(req), body=clean(b.body,500); if(!body)return send(res,400,{error:'Комментарий пустой.'});
        const post=DB.prepare('SELECT user_id FROM posts WHERE id=?').get(commentsMatch[1]); if(!post)return send(res,404,{error:'Запись не найдена.'});
        const id=uid('c_'); DB.prepare('INSERT INTO comments(id,post_id,user_id,body,created_at) VALUES(?,?,?,?,?)').run(id,commentsMatch[1],user.id,body,now());
        if(getSettings(post.user_id).replies) createNotification(post.user_id,user.id,'comment','post',commentsMatch[1],'Оставил(а) комментарий к твоей записи.');
        return send(res,201,{comment:DB.prepare(`SELECT c.id,c.body,c.created_at AS createdAt,u.handle,u.display_name AS displayName FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?`).get(id)});
      }
      if(pathname==='/api/communities' && req.method==='POST') {
        const b=await readBody(req), name=clean(b.name,44), description=clean(b.description,180), category=clean(b.category,24)||'Общее';
        const slug=name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9а-яё]+/gi,'-').replace(/^-|-$/g,'').slice(0,38)+'-'+crypto.randomBytes(2).toString('hex');
        if(name.length<3||description.length<12)return send(res,400,{error:'Название — от 3 символов, описание — от 12.'});
        const id=uid('com_'); DB.prepare('INSERT INTO communities(id,slug,name,description,category,created_by,created_at) VALUES(?,?,?,?,?,?,?)').run(id,slug,name,description,category,user.id,now());
        DB.prepare('INSERT INTO community_members(community_id,user_id,joined_at) VALUES(?,?,?)').run(id,user.id,now());
        return send(res,201,{community:{id,slug,name,description,category,members:1,joined:1}});
      }
      const communityViewMatch=pathname.match(/^\/api\/communities\/([^/]+)$/);
      if(communityViewMatch && req.method==='GET') {
        const community=DB.prepare(`SELECT c.id,c.slug,c.name,c.description,c.category,c.created_at AS createdAt,
          (SELECT COUNT(*) FROM community_members m WHERE m.community_id=c.id) AS members,
          EXISTS(SELECT 1 FROM community_members mine WHERE mine.community_id=c.id AND mine.user_id=?) AS joined
          FROM communities c WHERE c.id=?`).get(user.id,communityViewMatch[1]);
        if(!community)return send(res,404,{error:'Сообщество не найдено.'});
        const posts=DB.prepare(`SELECT p.id,p.body,p.created_at AS createdAt,u.id AS authorId,u.handle,u.display_name AS displayName,
          (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes,(SELECT COUNT(*) FROM comments cm WHERE cm.post_id=p.id) AS comments,
          EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id=p.id AND l2.user_id=?) AS liked,
          EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id=p.id AND b.user_id=?) AS bookmarked,p.community_id AS communityId
          FROM posts p JOIN users u ON u.id=p.user_id WHERE p.community_id=?
          AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=p.user_id) OR (b.blocker_id=p.user_id AND b.blocked_id=?))
          ORDER BY p.created_at DESC LIMIT 60`).all(user.id,user.id,community.id,user.id,user.id);
        return send(res,200,{community,posts});
      }
      const deletePostMatch=pathname.match(/^\/api\/posts\/([^/]+)$/);
      if(deletePostMatch && req.method==='DELETE') {
        const post=DB.prepare('SELECT id,user_id AS userId FROM posts WHERE id=?').get(deletePostMatch[1]);
        if(!post)return send(res,404,{error:'Запись не найдена.'});
        if(post.userId!==user.id)return send(res,403,{error:'Можно удалить только свою запись.'});
        DB.prepare('DELETE FROM posts WHERE id=?').run(post.id);
        return send(res,200,{ok:true});
      }
      const joinMatch=pathname.match(/^\/api\/communities\/([^/]+)\/join$/);
      if(joinMatch && req.method==='POST') {
        const com=DB.prepare('SELECT id FROM communities WHERE id=?').get(joinMatch[1]); if(!com)return send(res,404,{error:'Сообщество не найдено.'});
        const old=DB.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(com.id,user.id);
        if(old) DB.prepare('DELETE FROM community_members WHERE community_id=? AND user_id=?').run(com.id,user.id);
        else DB.prepare('INSERT INTO community_members(community_id,user_id,joined_at) VALUES(?,?,?)').run(com.id,user.id,now());
        return send(res,200,{joined:!old,members:DB.prepare('SELECT COUNT(*) n FROM community_members WHERE community_id=?').get(com.id).n});
      }
      const messageMatch=pathname.match(/^\/api\/messages\/([^/]+)$/);
      if(messageMatch && req.method==='GET') {
        const other=messageMatch[1]; if(!userById(other))return send(res,404,{error:'Пользователь не найден.'});
        if(isBlocked(user.id,other))return send(res,403,{error:'Этот диалог недоступен.'});
        DB.prepare('UPDATE messages SET read_at=? WHERE sender_id=? AND recipient_id=? AND read_at IS NULL').run(now(),other,user.id);
        const messages=DB.prepare(`SELECT m.id,m.body,m.created_at AS createdAt,m.sender_id AS senderId,m.recipient_id AS recipientId FROM messages m WHERE (m.sender_id=? AND m.recipient_id=?) OR (m.sender_id=? AND m.recipient_id=?) ORDER BY m.created_at ASC LIMIT 300`).all(user.id,other,other,user.id);
        return send(res,200,{messages,person:userById(other)});
      }
      if(messageMatch && req.method==='POST') {
        if(!rateLimit(user.id+':messages',60,60_000))return send(res,429,{error:'Слишком много сообщений за короткое время.'});
        const other=messageMatch[1], b=await readBody(req), body=clean(b.body,2000);
        if(!userById(other))return send(res,404,{error:'Пользователь не найден.'});
        if(isBlocked(user.id,other))return send(res,403,{error:'Нельзя отправить сообщение в этот диалог.'});
        if(!body)return send(res,400,{error:'Сообщение пустое.'});
        const id=uid('msg_'), createdAt=now(); DB.prepare('INSERT INTO messages(id,sender_id,recipient_id,body,created_at) VALUES(?,?,?,?,?)').run(id,user.id,other,body,createdAt);
        const message={id,body,createdAt,senderId:user.id,recipientId:other};
        if(getSettings(other).messages) createNotification(other,user.id,'message','user',user.id,'Отправил(а) тебе сообщение.');
        pushEvent(other,'message',message);
        return send(res,201,{message});
      }
      const followMatch=pathname.match(/^\/api\/users\/([^/]+)\/follow$/);
      if(followMatch && req.method==='POST') {
        const target=followMatch[1];if(target===user.id)return send(res,400,{error:'Нельзя подписаться на собственный профиль.'});
        if(!userById(target))return send(res,404,{error:'Пользователь не найден.'});
        if(isBlocked(user.id,target))return send(res,403,{error:'Это действие недоступно.'});
        const old=DB.prepare('SELECT 1 FROM follows WHERE follower_id=? AND following_id=?').get(user.id,target);
        if(old)DB.prepare('DELETE FROM follows WHERE follower_id=? AND following_id=?').run(user.id,target);
        else { DB.prepare('INSERT INTO follows(follower_id,following_id,created_at) VALUES(?,?,?)').run(user.id,target,now()); createNotification(target,user.id,'follow','user',user.id,'Подписался(ась) на твой профиль.'); }
        return send(res,200,{following:!old,followers:DB.prepare('SELECT COUNT(*) n FROM follows WHERE following_id=?').get(target).n});
      }
      const profileMatch=pathname.match(/^\/api\/users\/([^/]+)$/);
      if(profileMatch && req.method==='GET') {
        const person=DB.prepare('SELECT id,handle,display_name AS displayName,bio,created_at AS createdAt FROM users WHERE handle=? OR id=?').get(profileMatch[1],profileMatch[1]);
        if(!person)return send(res,404,{error:'Профиль не найден.'});
        if(isBlocked(user.id,person.id))return send(res,403,{error:'Профиль недоступен.'});
        const posts=DB.prepare(`SELECT p.id,p.body,p.created_at AS createdAt,(SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes FROM posts p WHERE p.user_id=? ORDER BY p.created_at DESC LIMIT 30`).all(person.id);
        const following=!!DB.prepare('SELECT 1 FROM follows WHERE follower_id=? AND following_id=?').get(user.id,person.id);
        const stats={followers:DB.prepare('SELECT COUNT(*) n FROM follows WHERE following_id=?').get(person.id).n,following:DB.prepare('SELECT COUNT(*) n FROM follows WHERE follower_id=?').get(person.id).n,posts:posts.length};
        return send(res,200,{person,posts,following,stats,own:person.id===user.id});
      }
      const blockMatch=pathname.match(/^\/api\/users\/([^/]+)\/block$/);
      if(blockMatch && req.method==='POST') {
        if(!userById(blockMatch[1]))return send(res,404,{error:'Пользователь не найден.'});
        if(blockMatch[1]===user.id)return send(res,400,{error:'Нельзя заблокировать собственный аккаунт.'});
        DB.prepare('INSERT OR IGNORE INTO blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?)').run(user.id,blockMatch[1],now());
        return send(res,200,{blocked:true});
      }
      if(pathname==='/api/reports' && req.method==='POST') {
        if(!rateLimit(user.id+':reports',8,60*60_000))return send(res,429,{error:'Слишком много жалоб за короткое время.'});
        const b=await readBody(req), targetType=clean(b.targetType,20), targetId=clean(b.targetId,100), reason=clean(b.reason,300);
        if(!['user','post','message'].includes(targetType)||!targetId||reason.length<4)return send(res,400,{error:'Укажи объект и причину жалобы.'});
        DB.prepare('INSERT INTO reports(id,reporter_id,target_type,target_id,reason,created_at) VALUES(?,?,?,?,?,?)').run(uid('rep_'),user.id,targetType,targetId,reason,now());
        return send(res,201,{ok:true});
      }
      if(pathname==='/api/search' && req.method==='GET') {
        const q=clean(url.searchParams.get('q'),60).toLowerCase();
        const users=DB.prepare(`SELECT id,handle,display_name AS displayName,bio FROM users WHERE (lower(handle) LIKE ? OR lower(display_name) LIKE ?) AND id<>? AND id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id=?) AND id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id=?) LIMIT 12`).all('%'+q+'%','%'+q+'%',user.id,user.id,user.id);
        return send(res,200,{users});
      }
      return send(res,404,{error:'API-маршрут не найден.'});
    }

    const safePath = pathname === '/' ? '/index.html' : pathname;
    const file = path.resolve(PUBLIC, '.' + safePath);
    const relative = path.relative(PUBLIC, file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) return send(res,403,'Forbidden');
    fs.readFile(file,(err,buf)=>{
      if(err) return send(res,404,'Not found');
      const ext=path.extname(file);
      const cache=['.html','.webmanifest','.js','.css'].includes(ext)?'no-cache':'public, max-age=31536000, immutable';
      const etag='"'+crypto.createHash('sha1').update(buf).digest('hex')+'"';
      const common={'Content-Type':MIME[ext]||'application/octet-stream','Cache-Control':cache,'ETag':etag,'Vary':'Accept-Encoding','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"};
      if(req.headers['if-none-match']===etag){res.writeHead(304,common);return res.end();}
      const compressible=['.html','.css','.js','.json','.webmanifest'].includes(ext)&&buf.length>1024;
      const accept=req.headers['accept-encoding']||'';
      const finish=(payload,encoding)=>{if(encoding)common['Content-Encoding']=encoding;res.writeHead(200,{...common,'Content-Length':payload.length});res.end(payload);};
      if(compressible&&/br/.test(accept)) return zlib.brotliCompress(buf,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:4}},(error,payload)=>error?finish(buf,''):finish(payload,'br'));
      if(compressible&&/gzip/.test(accept)) return zlib.gzip(buf,{level:6},(error,payload)=>error?finish(buf,''):finish(payload,'gzip'));
      finish(buf,'');
    });
  } catch (error) {
    const status=error.status||500;
    if(status>=500) console.error(error);
    if(!res.headersSent) send(res,status,{error:status>=500?'Внутренняя ошибка сервера.':error.message});
    else res.end();
  }
});

server.keepAliveTimeout=5000; server.headersTimeout=10000; server.requestTimeout=15000;
server.listen(PORT,HOST,()=>console.log(`Aitdin is running at http://${HOST}:${PORT}`));
function shutdown(){ for(const clients of eventClients.values())for(const client of clients){try{client.end();}catch{}} DB.close(); server.close(()=>process.exit(0)); setTimeout(()=>process.exit(0),3000).unref(); }
process.on('SIGINT',shutdown); process.on('SIGTERM',shutdown);
