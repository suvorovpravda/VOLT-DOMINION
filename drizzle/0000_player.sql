CREATE TABLE mw_player (
 id INTEGER PRIMARY KEY CHECK(id=1),
 pin_salt TEXT NOT NULL, pin_hash TEXT NOT NULL,
 totp_enc TEXT NOT NULL, last_totp INTEGER NOT NULL,
 game TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0,
 speed INTEGER NOT NULL DEFAULT 0, clock_at INTEGER NOT NULL, lease_until INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE mw_session (sig TEXT PRIMARY KEY, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE mw_limiter (k TEXT PRIMARY KEY, slot INTEGER NOT NULL, count INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE mw_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL);
