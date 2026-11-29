const nodemailer = require("nodemailer");

let transporterPromise;

// Create a test email account for development.
async function createTransporter() {
  const testAccount = await nodemailer.createTestAccount();

  return nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
}

// Send the password reset email.
async function sendPasswordResetEmail(email, fullName, token) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Production email service is not configured.");
  }

  if (!transporterPromise) {
    transporterPromise = createTransporter().catch((error) => {
      transporterPromise = null;
      throw error;
    });
  }

  const transporter = await transporterPromise;

  const resetLink = new URL(
    "/",
    process.env.FRONTEND_URL || "http://localhost:5173"
  );

  resetLink.searchParams.set("page", "reset-password");
  resetLink.searchParams.set("token", token);

  const emailMessage = await transporter.sendMail({
    from: '"AccessPilot" <no-reply@accesspilot.test>',
    to: email,
    subject: "Reset your AccessPilot password",

    text: `
Hello ${fullName},

We received a request to reset your AccessPilot password.

Use the link below to create a new password:

${resetLink.toString()}

This link will expire in 15 minutes and can only be used once.

If you did not request a password reset, please ignore this email.

Thank you,
AccessPilot Team
    `.trim(),
  });

  console.log("Password reset test email created.");

  console.log(
    "Email preview:",
    nodemailer.getTestMessageUrl(emailMessage)
  );
}

module.exports = { sendPasswordResetEmail };