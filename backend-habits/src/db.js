import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
const db = new DatabaseSync(
  fileURLToPath(new URL("../habits.sqlite", import.meta.url)),
);
db.exec("PRAGMA foreign_keys = ON;");
db.exec(`
    CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT, 
    name TEXT,
    email TEXT UNIQUE,
    password TEXT
    )
    `);

db.exec(`
    CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        type TEXT NOT NULL
            CHECK (type IN ('yesOrNo', 'measurable')),
        name TEXT NOT NULL CHECK (length(trim(name)) > 0),
        question TEXT,
        unit TEXT,
        target REAL,
        frequency TEXT NOT NULL DEFAULT 'everyDay'
            CHECK (frequency IN ('everyDay', 'everyWeek', 'everyMonth')),
        notes TEXT,
        color TEXT NOT NULL DEFAULT '#ffffff',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CHECK (
            (type = 'measurable' AND unit IS NOT NULL
                AND length(trim(unit)) > 0 AND target > 0)
            OR
            (type = 'yesOrNo' AND unit IS NULL AND target IS NULL)
        )
    )
`);
const habitsSchema = db
  .prepare(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'habits'",
  )
  .get()?.sql;

if (habitsSchema?.includes("'boolean'") || habitsSchema?.includes("'quantity'")) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN;
    ALTER TABLE habits RENAME TO habits_old;
    CREATE TABLE habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        type TEXT NOT NULL
            CHECK (type IN ('yesOrNo', 'measurable')),
        name TEXT NOT NULL CHECK (length(trim(name)) > 0),
        question TEXT,
        unit TEXT,
        target REAL,
        frequency TEXT NOT NULL DEFAULT 'everyDay'
            CHECK (frequency IN ('everyDay', 'everyWeek', 'everyMonth')),
        notes TEXT,
        color TEXT NOT NULL DEFAULT '#ccc1fd',
        values_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CHECK (
            (type = 'measurable' AND unit IS NOT NULL
                AND length(trim(unit)) > 0 AND target > 0)
            OR
            (type = 'yesOrNo' AND unit IS NULL AND target IS NULL)
        )
    );
    INSERT INTO habits (
      id, user_id, type, name, question, unit, target, frequency,
      notes, color, values_json, created_at
    )
    SELECT
      id, user_id,
      CASE WHEN type = 'boolean' THEN 'yesOrNo' ELSE 'measurable' END,
      name, question,
      CASE WHEN type = 'quantity' THEN unit ELSE NULL END,
      CASE WHEN type = 'quantity' THEN target ELSE NULL END,
      frequency,
      notes,
      COALESCE(color, '#8b77e8'),
      COALESCE(values_json, '{}'),
      created_at
    FROM habits_old;
    DROP TABLE habits_old;
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}
const habitColumns = db.prepare("PRAGMA table_info(habits)").all();
if (!habitColumns.some((column) => column.name === "color")) {
  db.exec("ALTER TABLE habits ADD COLUMN color TEXT NOT NULL DEFAULT '#ffffff'");
}
db.exec(`
    CREATE TABLE IF NOT EXISTS habit_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        habit_id INTEGER NOT NULL,
        entry_date TEXT NOT NULL,
        completed INTEGER CHECK (completed IN (0, 1)),
        amount REAL CHECK (amount >= 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
        UNIQUE (habit_id, entry_date),
        CHECK (
            (completed IS NOT NULL AND amount IS NULL)
            OR
            (completed IS NULL AND amount IS NOT NULL)
        )
    )
`);
const entriesReferenceOldHabits = db
  .prepare("PRAGMA foreign_key_list(habit_entries)")
  .all()
  .some((foreignKey) => foreignKey.table === "habits_old");

if (entriesReferenceOldHabits) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN;
    CREATE TABLE habit_entries_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        habit_id INTEGER NOT NULL,
        entry_date TEXT NOT NULL,
        completed INTEGER CHECK (completed IN (0, 1)),
        amount REAL CHECK (amount >= 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
        UNIQUE (habit_id, entry_date),
        CHECK (
            (completed IS NOT NULL AND amount IS NULL)
            OR
            (completed IS NULL AND amount IS NOT NULL)
        )
    );
    INSERT INTO habit_entries_new (
      id, habit_id, entry_date, completed, amount, created_at
    )
    SELECT id, habit_id, entry_date, completed, amount, created_at
    FROM habit_entries;
    DROP TABLE habit_entries;
    ALTER TABLE habit_entries_new RENAME TO habit_entries;
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_habits_user_id
    ON habits(user_id)
`);
export default db;
