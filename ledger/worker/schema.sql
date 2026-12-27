-- 家庭记账本 / Family Ledger — D1 schema
-- 金额一律用整数「分」存储，避免浮点误差。All money is stored as integer cents.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,          -- 登录名，区分大小写；存小写副本用于比对
  display_name  TEXT NOT NULL,
  pwd_hash      TEXT NOT NULL,                 -- HMAC-SHA256(pepper, clientPBKDF2(password))
  avatar        TEXT,                          -- 'emoji:cat' 或 'data:image/webp;base64,...'
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS households (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  invite_code       TEXT,
  invite_expires_at INTEGER,
  created_at        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_households_invite ON households(invite_code);

CREATE TABLE IF NOT EXISTS household_members (
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL DEFAULT 'member',   -- owner | member
  joined_at    INTEGER NOT NULL,
  PRIMARY KEY (household_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_members_user ON household_members(user_id);

CREATE TABLE IF NOT EXISTS categories (
  id           TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  emoji        TEXT NOT NULL DEFAULT '📦',
  direction    TEXT NOT NULL DEFAULT 'expense', -- expense | income
  sort         INTEGER NOT NULL DEFAULT 0,
  archived_at  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_categories_household ON categories(household_id);

CREATE TABLE IF NOT EXISTS entries (
  id           TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  created_by   TEXT NOT NULL REFERENCES users(id),
  amount_cents INTEGER NOT NULL,                -- 永远为正，方向由 direction 决定
  direction    TEXT NOT NULL DEFAULT 'expense', -- expense | income
  category_id  TEXT NOT NULL,
  note         TEXT NOT NULL DEFAULT '',
  occurred_on  TEXT NOT NULL,                   -- YYYY-MM-DD（本地日期）
  client_uuid  TEXT NOT NULL,                   -- 离线幂等键
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  deleted_at   INTEGER                          -- 软删除：非空即视为已删
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_entries_client_uuid ON entries(household_id, client_uuid);
CREATE INDEX IF NOT EXISTS idx_entries_month ON entries(household_id, occurred_on);
CREATE INDEX IF NOT EXISTS idx_entries_author ON entries(household_id, created_by, occurred_on);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,                  -- SHA-256(session token)，库里不存明文
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS entry_log (            -- 变更历史：谁改了什么
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id   TEXT NOT NULL,
  actor_id   TEXT NOT NULL,
  action     TEXT NOT NULL,                     -- create | update | delete | restore
  detail     TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_entry_log_entry ON entry_log(entry_id);

-- V14 只增表。存量库可重复运行本文件，保留原账本、编号和历史。
-- 记录版本用该笔 entry_log 的条数，未留历史的旧记录从 0 开始。
CREATE TABLE IF NOT EXISTS active_households (
  user_id      TEXT PRIMARY KEY,
  household_id TEXT NOT NULL,
  FOREIGN KEY (household_id, user_id)
    REFERENCES household_members(household_id, user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS monthly_budgets (
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  month        TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents BETWEEN 1 AND 100000000),
  PRIMARY KEY (household_id, month)
);

CREATE TABLE IF NOT EXISTS household_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  actor_id     TEXT NOT NULL REFERENCES users(id),
  action       TEXT NOT NULL,
  detail       TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_household_log ON household_log(household_id, id);

CREATE TABLE IF NOT EXISTS handovers(
  household_id TEXT PRIMARY KEY REFERENCES households(id) ON DELETE CASCADE,
  sender TEXT NOT NULL, recipient TEXT NOT NULL, expires INTEGER NOT NULL,
  FOREIGN KEY(household_id,sender) REFERENCES household_members(household_id,user_id) ON DELETE CASCADE,
  FOREIGN KEY(household_id,recipient) REFERENCES household_members(household_id,user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS refunds(
  id TEXT PRIMARY KEY, entry_id TEXT NOT NULL REFERENCES entries(id),
  cents INTEGER NOT NULL CHECK(cents>0), day TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','paid','cancelled')),
  actor TEXT NOT NULL REFERENCES users(id), changed INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS refunds_entry ON refunds(entry_id,status);
CREATE VIEW IF NOT EXISTS ledger_rows AS
  SELECT e.rowid AS seq,e.id,e.household_id,e.created_by,e.amount_cents,e.direction,e.category_id,e.note,
    e.occurred_on,e.client_uuid,e.created_at,e.updated_at,e.deleted_at,NULL AS source_id FROM entries e
  UNION ALL
  SELECT -r.rowid,'refund-'||r.id,e.household_id,e.created_by,-r.cents,'expense',e.category_id,'退款 · '||e.note,
    r.day,'refund-'||r.id,r.changed,r.changed,e.deleted_at,e.id
    FROM refunds r JOIN entries e ON e.id=r.entry_id WHERE r.status='paid';
CREATE TABLE IF NOT EXISTS month_checks(
  household_id TEXT NOT NULL, user_id TEXT NOT NULL, month TEXT NOT NULL, revision TEXT NOT NULL,
  confirmed INTEGER NOT NULL, expense INTEGER NOT NULL,
  PRIMARY KEY(household_id,user_id,month)
);
