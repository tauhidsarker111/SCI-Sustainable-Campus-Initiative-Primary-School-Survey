CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, union_code TEXT NOT NULL, emis TEXT,
  lat REAL, lng REAL, loc TEXT NOT NULL DEFAULT 'survey', data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS answers (
  school_id TEXT NOT NULL REFERENCES schools(id), question_id TEXT NOT NULL,
  status TEXT, condition INTEGER, priority TEXT, details TEXT, comment TEXT,
  hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (school_id, question_id)
);
CREATE INDEX IF NOT EXISTS answers_question ON answers(question_id);
CREATE TABLE IF NOT EXISTS needs (
  school_id TEXT NOT NULL REFERENCES schools(id), rank INTEGER NOT NULL,
  need TEXT, reason TEXT, cost TEXT, body TEXT, hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (school_id, rank)
);
CREATE TABLE IF NOT EXISTS notes (
  school_id TEXT NOT NULL REFERENCES schools(id), section TEXT NOT NULL, title TEXT,
  problems TEXT, actions TEXT, budget REAL, timeline TEXT, body TEXT, hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (school_id, section)
);
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT NOT NULL REFERENCES schools(id),
  question_id TEXT, section TEXT, source TEXT UNIQUE, mime TEXT NOT NULL, bytes BLOB NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS photos_school ON photos(school_id, approved);
CREATE TABLE IF NOT EXISTS location_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT NOT NULL, old_lat REAL, old_lng REAL,
  new_lat REAL, new_lng REAL, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS edits (
  id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT NOT NULL, item TEXT NOT NULL,
  old TEXT, new TEXT, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS edits_school ON edits(school_id, id);
CREATE TABLE IF NOT EXISTS assets (key TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL);
