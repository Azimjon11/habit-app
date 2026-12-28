import express from "express";
import db from "../db.js";
const router = express.Router();
function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}
function getHabitColor(color) {
  return typeof color === "string" && /^#[\da-f]{6}$/i.test(color)
    ? color
    : "#ffffff";
}

router.get("/", (req, res) => {
  const habits = db
    .prepare("SELECT * FROM habits WHERE user_id = ?")
    .all(req.userId);
  const getEntries = db.prepare(`
    SELECT entry_date, completed, amount
    FROM habit_entries
    WHERE habit_id = ?
  `);
  res.json(
    habits.map((habit) => ({
      ...habit,
      entries: Object.fromEntries(
        getEntries.all(habit.id).map((entry) => [
          entry.entry_date,
          {
            completed:
              entry.completed === null ? null : Boolean(entry.completed),
            amount: entry.amount,
          },
        ]),
      ),
    })),
  );
});
router.post("/", (req, res) => {
  try {
    const { type, name, question, unit, target, frequency, notes, color } = req.body;
    const insertHabit = db.prepare(
      `INSERT INTO habits(user_id, type, name, question, unit, target, frequency, notes, color) VALUES(?,?,?,?,?,?,?,?,?)`,
    );
    const result = insertHabit.run(
      req.userId,
      type,
      name,
      question,
      type === "measurable" ? unit : null,
      type === "measurable" ? target : null,
      frequency,
      notes,
      getHabitColor(color),
    );
    res.status(201).json({ id: result.lastInsertRowid });
  } catch (error) {
    console.error("Unable to create habit:", error);
    res.status(400).json({ message: "Invalid habit data" });
  }
});
router.put("/:id", (req, res) => {
  const { type, name, question, unit, target, frequency, notes, color } = req.body;
  const updateHabit = db.prepare(`
    UPDATE habits
    SET type = ?, name = ?, question = ?, unit = ?, target = ?,
        frequency = ?, notes = ?, color = ?
    WHERE id = ? AND user_id = ?
  `);
  const result = updateHabit.run(
    type,
    name,
    question,
    type === "measurable" ? unit : null,
    type === "measurable" ? target : null,
    frequency,
    notes,
    getHabitColor(color),
    req.params.id,
    req.userId,
  );

  if (result.changes === 0) {
    return res.status(404).json({ message: "Habit not found" });
  }

  res.json({ id: Number(req.params.id) });
});

router.put("/:id/entries/:date", (req, res) => {
  const { id, date } = req.params;
  if (!isValidDate(date)) {
    return res.status(400).json({ message: "Invalid entry date" });
  }

  const habit = db
    .prepare("SELECT type FROM habits WHERE id = ? AND user_id = ?")
    .get(id, req.userId);
  if (!habit) {
    return res.status(404).json({ message: "Habit not found" });
  }

  if (typeof req.body.completed === "boolean") {
    if (habit.type !== "yesOrNo" && habit.type !== "boolean") {
      return res.status(400).json({ message: "This habit does not use completion status" });
    }

    db.prepare(`
      INSERT INTO habit_entries (habit_id, entry_date, completed, amount)
      VALUES (?, ?, ?, NULL)
      ON CONFLICT (habit_id, entry_date) DO UPDATE SET
        completed = excluded.completed,
        amount = NULL
    `).run(id, date, req.body.completed ? 1 : 0);

    return res.json({ id: Number(id), date, completed: req.body.completed });
  }

  if (
    typeof req.body.amount !== "number" ||
    !Number.isFinite(req.body.amount) ||
    req.body.amount < 0
  ) {
    return res.status(400).json({ message: "amount must be a non-negative number" });
  }

  if (habit.type !== "measurable" && habit.type !== "quantity") {
    return res.status(400).json({ message: "This habit does not use amounts" });
  }

  db.prepare(`
    INSERT INTO habit_entries (habit_id, entry_date, completed, amount)
    VALUES (?, ?, NULL, ?)
    ON CONFLICT (habit_id, entry_date) DO UPDATE SET
      completed = NULL,
      amount = excluded.amount
  `).run(id, date, req.body.amount);

  res.json({ id: Number(id), date, amount: req.body.amount });
});

router.delete("/:id", (req, res) => {
  const { id } = req.params;
  const userId = req.userId;
  const deleteHabit = db.prepare(`DELETE FROM habits WHERE id=? AND user_id=?`);
  const result = deleteHabit.run(id, userId);
  res.json({
    message: `Todo with id ${id} deleted successfully`,
    changes: result.changes,
  });
});
export default router;
