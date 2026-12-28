CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 kind TEXT NOT NULL CHECK(kind IN ('order','quote')),
 lang TEXT NOT NULL,
 customer TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT NOT NULL,
 details TEXT NOT NULL,
 total_ron INTEGER,
 status TEXT NOT NULL DEFAULT 'new',
 awb TEXT NOT NULL DEFAULT '',
 cod_status TEXT NOT NULL DEFAULT 'pending',
 notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS products (sku TEXT PRIMARY KEY, stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0));
INSERT OR IGNORE INTO products(sku) VALUES ('AIR'),('CORE'),('PRO'),('SIGNATURE'),('BESPOKE');
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
CREATE TABLE IF NOT EXISTS admin_attempts (slot INTEGER PRIMARY KEY, attempts INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS admin_credentials (id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, verifier TEXT NOT NULL, session_key TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS product_availability (sku TEXT PRIMARY KEY, stock INTEGER NOT NULL CHECK(stock>=0 AND stock<=100000), mode TEXT NOT NULL CHECK(mode IN ('in_stock','made_to_order','preorder')));
