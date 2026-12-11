
import express from "express";
import dotenv from "dotenv";
import pg from "pg";
import cors from "cors";
import bcrypt from "bcryptjs";

dotenv.config();

const { Pool } = pg;

const app = express();

app.use(cors());
app.use(express.json());

// PostgreSQL connection pool
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

// Test database connection
db.query("SELECT 1")
  .then(() => {
    console.log("PostgreSQL connected successfully.");
  })
  .catch((err) => {
    console.error("Database connection error:", err);
  });

// Home route
app.get("/", (req, res) => {
  res.send("Hello, World!");
});

// Registration route
app.post("/register", async (req, res) => {
  try {
    const { name, fname, lname, email, password } = req.body;

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);

    const sql = `
      INSERT INTO stds (name, fname, lname, email, password)
      VALUES ($1, $2, $3, $4, $5)
    `;

    await db.query(sql, [
      name,
      fname,
      lname,
      email,
      hashedPassword,
    ]);

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
    });

  } catch (err) {
    console.error("Registration error:", err);

    res.status(500).json({
      success: false,
      error: "Error registering student",
    });
  }
});

// Login route

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const sql = `
      SELECT id, email, password
      FROM stds
      WHERE email = $1
    `;

    const result = await db.query(sql, [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const student = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      password,
      student.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: student.id,
        email: student.email,
      },
    });

  } catch (err) {
    console.error("Login error:", err);

    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
});


// Local development server
if (process.env.VERCEL !== "1") {
  const port = process.env.PORT || 5000;

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

export default app;
