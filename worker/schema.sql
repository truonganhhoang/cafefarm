-- Máy chủ đồng bộ Cà phê Tây Bắc (Cloudflare D1)
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, phone TEXT UNIQUE, name TEXT, role TEXT, cids TEXT, htx TEXT, hid TEXT, pin_hash TEXT, locked INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS households(hid TEXT PRIMARY KEY, cid TEXT, htx TEXT);
CREATE TABLE IF NOT EXISTS docs(c TEXT, id TEXT, data TEXT, updated_at INTEGER, cid TEXT, hid TEXT, htx TEXT, seq INTEGER, PRIMARY KEY(c,id));
CREATE INDEX IF NOT EXISTS docs_seq ON docs(seq);
