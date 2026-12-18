-- file: schema.sql

-- 1. Bảng lưu thông tin Admin/User
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at TEXT
);

-- 2. Bảng lưu mã code thưởng 
CREATE TABLE IF NOT EXISTS codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code_value TEXT UNIQUE NOT NULL,
  amount INTEGER DEFAULT 0
);

-- 2. Bảng lưu lịch sử nhập mã code 
CREATE TABLE history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT,
    code_value TEXT,
    used_at TEXT
);

-- Bảng lưu trữ email nhận được từ Email Routing
CREATE TABLE IF NOT EXISTS emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender TEXT,
  recipient TEXT,
  subject TEXT,
  body TEXT,
  received_at TEXT
);
CREATE TABLE IF NOT EXISTS admin_ip_whitelist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_address TEXT NOT NULL UNIQUE,
  description TEXT,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_ip_lookup
ON admin_ip_whitelist(enabled, ip_address);

CREATE TABLE IF NOT EXISTS admin_route_whitelist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  method TEXT NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'DELETE')),
  route_pattern TEXT NOT NULL,
  description TEXT,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(method, route_pattern)
);

CREATE TABLE IF NOT EXISTS admin_action_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT,
  role TEXT,
  method TEXT NOT NULL,
  route_path TEXT NOT NULL,
  route_pattern TEXT,
  site_id TEXT,
  ip_address TEXT,
  action_result TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_whitelist_lookup
ON admin_route_whitelist(enabled, method, route_pattern);