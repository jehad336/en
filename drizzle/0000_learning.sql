CREATE TABLE accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, email TEXT UNIQUE, identity TEXT UNIQUE, role TEXT NOT NULL CHECK(role IN ('admin','teacher','student')), group_id TEXT, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, teacher_id TEXT REFERENCES accounts(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE progress (student_id TEXT NOT NULL REFERENCES accounts(id), lesson INTEGER NOT NULL, stars INTEGER NOT NULL CHECK(stars BETWEEN 0 AND 3), correct INTEGER NOT NULL, total INTEGER NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(student_id, lesson));
--> statement-breakpoint
CREATE TABLE assignments (id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id), teacher_id TEXT NOT NULL REFERENCES accounts(id), lesson INTEGER NOT NULL, title TEXT NOT NULL, due_date TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
