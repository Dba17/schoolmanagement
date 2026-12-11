import { Resend } from "resend";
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

const resend = new Resend(process.env.RESEND_API_KEY);
// PostgreSQL connection pool
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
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

//testing email sending

app.get("/test-email", async (req, res) => {
  try {
    const { data, error } = await resend.emails.send({
      from: "School Management <onboarding@resend.dev>",
      to: ["dbellaxomarkon@gmail.com"],
      subject: "Welcome to School Management System",
      html: `
        <h1>Welcome!</h1>
        <p>Your email service is working successfully.</p>
        <p>Thank you for joining our school management system.</p>
      `,
    });

    if (error) {
      console.error("Email error:", error);
      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Test email sent successfully",
      id: data.id,
    });

  } catch (err) {
    console.error("Email error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to send test email",
    });
  }
});


// Registration route


app.post("/register", async (req, res) => {
  try {
    const { name, fname, lname, email, password } = req.body;

    if (!name || !fname || !lname || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    // 1. Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 2. Save the student and get their generated ID
    const sql = `
      INSERT INTO stds (name, fname, lname, email, password)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, email
    `;

    const result = await db.query(sql, [
      name,
      fname,
      lname,
      email,
      hashedPassword,
    ]);

    const student = result.rows[0];

    // 3. Send notification to the administrator
    const { data, error } = await resend.emails.send({
      from: "School Management <onboarding@resend.dev>",
      to: [process.env.ADMIN_EMAIL],
      subject: "New Student Registered",
      html: `
        <h2>New Student Registration</h2>
        <p><strong>Student ID:</strong> ${student.id}</p>
        <p><strong>Name:</strong> ${student.name}</p>
        <p><strong>Email:</strong> ${student.email}</p>
      `,
    });

    if (error) {
      console.error("Admin notification error:", error);
    }

    return res.status(201).json({
      success: true,
      message: error
        ? "Student registered, but notification email could not be sent."
        : "Student registered and admin notification sent!",
      emailSent: !error,
    });

  } catch (err) {
    console.error("Registration error:", err);

    return res.status(500).json({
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
