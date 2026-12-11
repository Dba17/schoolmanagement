import nodemailer from "nodemailer";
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

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});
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

    // 1. Validate registration fields
    if (!name || !fname || !lname || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 3. Save student in Neon and retrieve student details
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

    // 4. Send welcome email using Nodemailer
    try {
      await transporter.sendMail({
        from: `"School Management" <${process.env.SENDER_EMAIL}>`,
        to: student.email,
        subject: "Welcome to School Management System!",
        html: `
          <h2>Welcome, ${student.name}!</h2>
          <p>Your student account has been successfully created.</p>
          <p><strong>Student ID:</strong> ${student.id}</p>
          <p>Thank you for joining our School Management System!</p>
        `,
      });

      return res.status(201).json({
        success: true,
        message: "Registration successful. Welcome email sent!",
        emailSent: true,
      });

    } catch (emailError) {
      console.error("Email sending error:", emailError);

      return res.status(201).json({
        success: true,
        message: "Registration successful, but welcome email could not be sent.",
        emailSent: false,
      });
    }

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



app.get("/test-smtp", async (req, res) => {
  try {
    await transporter.verify();

    res.json({
      success: true,
      message: "Mailjet SMTP connection successful!",
    });
  } catch (error) {
    console.error("SMTP connection error:", error);

    res.status(500).json({
      success: false,
      message: "Mailjet SMTP connection failed.",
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
