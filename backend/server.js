
import express from "express";
import dotenv from "dotenv";
import mysql from "mysql2";
import cors from "cors";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Database connection pool


const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  ssl: {
    rejectUnauthorized: false,
  },

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});



// Test database connection
db.query("SELECT 1", (err) => {
  if (err) {
    console.error("Database connection error:", err);
  } else {
    console.log("Database connected successfully.");
  }
});

// Home route
app.get("/", (req, res) => {
  res.send("Hello, World!");
});

// Registration route
app.post("/register", (req, res) => {
  const {id, name, fname, lname, email, password } = req.body;

  const sql =
    "INSERT INTO stds (id, name, fname, lname, email, password) VALUES (?,?, ?, ?, ?, ?)";

  const values = [id, name, fname, lname, email, password];

  db.query(sql, values, (err, result) => {
    if (err) {
      console.error("Registration error:", err);

      return res.status(500).json({
        success: false,
        error: "Error registering student",
      });
    }

    res.status(200).json({
      success: true,
      message: "Student registered successfully",
    });
  });
});

// Login route
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const sql =
    "SELECT * FROM stds WHERE email = ? AND password = ?";

  db.query(sql, [email, password], (err, result) => {
    if (err) {
      console.error("Login error:", err);

      return res.status(500).json({
        success: false,
        message: "Server error during login",
      });
    }

    if (result.length > 0) {
      return res.status(200).json({
        success: true,
        message: "Login successful",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  });
});

// Local development server
if (process.env.VERCEL !== "1") {
  const port = process.env.PORT || 5000;

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

// Export Express application for Vercel
export default app;
