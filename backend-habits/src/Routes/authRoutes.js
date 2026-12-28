import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../db.js";
import authMiddleWare from "../middleware/authMiddleWare.js";
import "dotenv/config";
const router = express.Router();
router.get("/me", authMiddleWare, (req, res) => {
  const user = db.prepare("SELECT name FROM users WHERE id = ?").get(req.userId);
  if (!user) {
    return res.status(401).json({ message: "User no longer exists" });
  }
  res.json({ name: user.name });
});

router.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 8);
  try {
    const insertdata = db.prepare(`
            INSERT INTO users(name, email, password) VALUES(?,?,?)
            `);
    const result = insertdata.run(name, email, hashedPassword);

    const token = jwt.sign(
      { id: result.lastInsertRowid },
      process.env.JWT_SECRET,
      { expiresIn: "24h" },
    );
    res.json({ token });
  } catch (err) {
    console.log(err);
    res.sendStatus(503);
  }
});
router.post("/login", async (req, res) => {
  const {email, password} = req.body;
  try {
    const getUser = db.prepare(`SELECT * FROM users WHERE email=?`);
    const user = getUser.get(email);
    if (!user) {
      return res.status(401).send({ message: "Invalid email or password" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).send({ message: "Invalid email or password" });
    }
    const token = jwt.sign(
      {
        id: user.id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      },
    );
    res.json({token})
  } catch (err) {
    console.log(err);
    res.sendStatus(503);

  }
});
export default router;
