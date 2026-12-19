-- 台帳データを 1 件の JSON ドキュメントとして保存する（模擬システム向けの簡易構成）
CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT NOT NULL,
  version INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
