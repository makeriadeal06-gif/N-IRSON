import express from "express";
import path from "path";
import dotenv from "dotenv";
import { Resend } from "resend";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// ==============================================================================
// EMAIL SENDER CONFIGURATION (única fonte de verdade)
// ==============================================================================
const EMAIL_FROM_NAME = process.env.EMAIL_FROM_NAME || 'NØIRSON System';
const EMAIL_FROM_ADDRESS = process.env.EMAIL_FROM_ADDRESS || 'onboarding@resend.dev';
const EMAIL_REPLY_TO = process.env.EMAIL_REPLY_TO || process.env.VITE_RESEND_FROM_EMAIL || 'makeriadeal06@gmail.com';
const emailFrom = `${EMAIL_FROM_NAME} <${EMAIL_FROM_ADDRESS}>`;

// Initialize Resend
const resendApiKey = process.env.RESEND_API_KEY || "re_aNN3dNa9_B4ke8DQRxKNpfnTEcLtqiE41";
const resend = new Resend(resendApiKey);

// API route to send email
app.post("/api/send-email", async (req, res) => {
  try {
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({ error: "Missing required fields: to, subject, html" });
    }

    const result = await resend.emails.send({
      from: emailFrom,
      to: [to],
      replyTo: EMAIL_REPLY_TO,
      subject: subject,
      html: html,
    });

    // TAREFA 1: tratar resposta com error sem exceção
    if (result.error) {
      console.error("[Resend API Error]", JSON.stringify(result.error, null, 2));
      const statusCode = result.error.statusCode || 500;
      return res.status(statusCode).json({
        error: result.error.message || "Resend API returned an error",
        name: result.error.name,
        statusCode,
      });
    }

    return res.json({ success: true, data: result.data });
  } catch (error: any) {
    console.error("[Resend Exception] Error sending email:", error.message);
    console.error("error.name:", error.name);
    console.error("error.statusCode:", error.statusCode);
    console.error("error.response:", JSON.stringify(error.response, null, 2));
    return res.status(500).json({
      error: error.message || "Failed to send email",
      name: error.name,
    });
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
