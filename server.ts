import express from "express";
import path from "path";
import dotenv from "dotenv";
import { Resend } from "resend";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Resend
const resendApiKey = process.env.RESEND_API_KEY || "re_fM93twGD_AgToJJi9Jiaff9X1naauJ11q";
const resend = new Resend(resendApiKey);

// API route to send email
app.post("/api/send-email", async (req, res) => {
  try {
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({ error: "Missing required fields: to, subject, html" });
    }

    const fromEmail = process.env.VITE_RESEND_FROM_EMAIL || "makeriadeal06@gmail.com";

    // In Resend sandbox mode, you can only send to your own registered email.
    // We will send it from fromEmail to 'makeriadeal06@gmail.com' or the requested 'to' address.
    const data = await resend.emails.send({
      from: `NØIRSON System <onboarding@resend.dev>`,
      to: [to],
      replyTo: fromEmail,
      subject: subject,
      html: html,
    });

    return res.json({ success: true, data });
  } catch (error: any) {
    console.error("Error sending email via Resend:", error);
    return res.status(500).json({ error: error.message || "Failed to send email" });
  }
});

// API health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
