const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../database/database");
const jwt = require("jsonwebtoken");
const { verifyToken } = require("../Middleware/authMiddleware");
const crypto = require("node:crypto");
const { rateLimit } = require("express-rate-limit");
const { sendPasswordResetEmail } = require("../services/emailService");

const router = express.Router();

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again in 15 minutes.",
  },
});

router.post("/signup", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email.trim().toLowerCase());

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = db
      .prepare(`
        INSERT INTO users (full_name, email, password)
        VALUES (?, ?, ?)
      `)
      .run(
        fullName.trim(),
        email.trim().toLowerCase(),
        hashedPassword
      );

    return res.status(201).json({
      success: true,
      message: "Your account has been created successfully.",
      userId: result.lastInsertRowid,
    });
  } catch (error) {
    console.error("Signup error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create your account. Please try again.",
    });
  }
});


router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email and password.",
      });
    }

    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email.trim().toLowerCase());

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

   const token = jwt.sign(
  {
    userId: user.id,
    sessionVersion: user.session_version,
  },
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
);

res.cookie("accessToken", token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000,
});

return res.status(200).json({
  success: true,
  message: "Login successful.",
  user: {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
  },
});
  }
catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to log in. Please try again.",
    });
  }
});

router.get("/me", verifyToken, (req, res) => {
  try {
    const user = db
      .prepare(`
        SELECT id, full_name, email, created_at
        FROM users
        WHERE id = ?
      `)
      .get(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error("Profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user details.",
    });
  }
});

/*logout api*/

router.post("/logout", (req, res) => {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});

// Update the logged-in user's profile.
router.put("/profile", verifyToken, (req, res) => {
  try {
    const { fullName, email } = req.body;
    const userId = req.user.userId;

    // Validate the submitted information.
    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      !fullName.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter your full name and email.",
      });
    }

    const updatedName = fullName.trim();
    const updatedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(updatedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // Check whether the current account exists.
    const currentUser = db
      .prepare("SELECT id, email FROM users WHERE id = ?")
      .get(userId);

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    // Prevent duplicate email addresses.
    const existingUser = db
      .prepare(`
        SELECT id FROM users
        WHERE email = ? AND id != ?
      `)
      .get(updatedEmail, userId);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already used by another account.",
      });
    }

    // Save the updated profile.
    const updateProfile = db.transaction(() => {
  db.prepare(`
    UPDATE users
    SET full_name = ?, email = ?
    WHERE id = ?
  `).run(updatedName, updatedEmail, userId);

  // Invalidate reset tokens if the email has changed.
  if (currentUser.email !== updatedEmail) {
    db.prepare(`
      UPDATE password_reset_tokens
      SET used_at = ?
      WHERE user_id = ?
        AND used_at IS NULL
    `).run(Date.now(), userId);
  }
});

updateProfile();

    const updatedUser = db
      .prepare(`
        SELECT id, full_name, email, created_at
        FROM users
        WHERE id = ?
      `)
      .get(userId);

    return res.status(200).json({
      success: true,
      message: "Your profile has been updated successfully.",
      user: {
        id: updatedUser.id,
        fullName: updatedUser.full_name,
        email: updatedUser.email,
        createdAt: updatedUser.created_at,
      },
    });

  } catch (error) {
    console.error("Profile update error:", error.message);

    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        success: false,
        message: "This email is already used by another account.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update your profile. Please try again.",
    });
  }
});
// Change the logged-in user's password.
router.put("/password", verifyToken, async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body;

    const userId = req.user.userId;

    // Check whether all password fields are completed.
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string" ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all password fields.",
      });
    }

    // Validate the new password.
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters.",
      });
    }

    // bcrypt supports a maximum of 72 password bytes.
    if (Buffer.byteLength(newPassword, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "New password is too long.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    // Retrieve the current user's password hash.
    const user = db
      .prepare("SELECT id, password FROM users WHERE id = ?")
      .get(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    // Verify the current password.
    const passwordMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!passwordMatch) {
      return res.status(400).json({
        success: false,
        message: "Your current password is incorrect.",
      });
    }

    // Prevent reuse of the current password.
    const samePassword = await bcrypt.compare(
      newPassword,
      user.password
    );

    if (samePassword) {
      return res.status(400).json({
        success: false,
        message: "Please choose a different password.",
      });
    }

    // Hash the new password before saving it.
    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    const updatePassword = db.transaction(() => {
  const result = db.prepare(`
    UPDATE users
    SET password = ?
    WHERE id = ? AND password = ?
  `).run(hashedPassword, userId, user.password);

  // Invalidate previous password reset links.
  if (result.changes === 1) {
    db.prepare(`
      UPDATE password_reset_tokens
      SET used_at = ?
      WHERE user_id = ?
        AND used_at IS NULL
    `).run(Date.now(), userId);
  }

  return result;
});

const result = updatePassword();

    if (result.changes === 0) {
      return res.status(409).json({
        success: false,
        message: "Your account has changed. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Your password has been updated successfully.",
    });

  } catch (error) {
    console.error("Password update error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update your password. Please try again.",
    });
  }
});

// Request a password reset link.
router.post(
  "/forgot-password",
  passwordResetLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (
        typeof email !== "string" ||
        !emailPattern.test(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address.",
        });
      }

      const user = db
        .prepare(`
          SELECT id, full_name, email
          FROM users
          WHERE email = ?
        `)
        .get(email.trim().toLowerCase());

      const successMessage =
        "If an account exists with this email, a password reset link will be sent.";

      // Do not reveal whether an email is registered.
      if (!user) {
        return res.status(200).json({
          success: true,
          message: successMessage,
        });
      }

      // Generate a secure random token.
      const resetToken = crypto
        .randomBytes(32)
        .toString("hex");

      const tokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      const expiresAt = Date.now() + 15 * 60 * 1000;

      // Replace previous reset tokens.
      const saveToken = db.transaction(() => {
        db.prepare(`
          DELETE FROM password_reset_tokens
          WHERE user_id = ?
        `).run(user.id);

        db.prepare(`
          INSERT INTO password_reset_tokens
          (user_id, token_hash, expires_at)
          VALUES (?, ?, ?)
        `).run(user.id, tokenHash, expiresAt);
      });

      saveToken();

      // Send the reset link to the registered email.
      try {
        await sendPasswordResetEmail(
          user.email,
          user.full_name,
          resetToken
        );
      } catch (error) {
        db.prepare(`
          DELETE FROM password_reset_tokens
          WHERE token_hash = ?
        `).run(tokenHash);

       console.error("Password reset email delivery failed:", error.message);
      }

      return res.status(200).json({
        success: true,
        message: successMessage,
      });

    } catch (error) {
      console.error("Forgot password request failed.");

      return res.status(500).json({
        success: false,
        message: "Unable to process your request. Please try again.",
      });
    }
  }
);
// Reset the password using a valid reset token.
router.post(
  "/reset-password",
  passwordResetLimiter,
  async (req, res) => {
    try {
      const {
        token,
        newPassword,
        confirmPassword,
      } = req.body;

      if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token) ||
        typeof newPassword !== "string" ||
        typeof confirmPassword !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid reset request.",
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters.",
        });
      }

      if (Buffer.byteLength(newPassword, "utf8") > 72) {
        return res.status(400).json({
          success: false,
          message: "Password is too long.",
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "Passwords do not match.",
        });
      }

      const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

      const resetRecord = db.prepare(`
        SELECT id, user_id
        FROM password_reset_tokens
        WHERE token_hash = ?
          AND used_at IS NULL
          AND expires_at > ?
      `).get(tokenHash, Date.now());

      if (!resetRecord) {
        return res.status(400).json({
          success: false,
          message: "This reset link is invalid or has expired.",
        });
      }

      const hashedPassword = await bcrypt.hash(
        newPassword,
        12
      );

      // Update the password and consume the token together.
      const resetPassword = db.transaction(() => {
        const now = Date.now();

        const result = db.prepare(`
          UPDATE password_reset_tokens
          SET used_at = ?
          WHERE id = ?
            AND used_at IS NULL
            AND expires_at > ?
        `).run(now, resetRecord.id, now);

        if (result.changes !== 1) {
          return false;
        }

        const updatedUser = db.prepare(`
          UPDATE users
          SET password = ?,
              session_version = session_version + 1
          WHERE id = ?
        `).run(
          hashedPassword,
          resetRecord.user_id
        );

        if (updatedUser.changes !== 1) {
          throw new Error("User account not found.");
        }

        // Invalidate any other reset tokens.
        db.prepare(`
          UPDATE password_reset_tokens
          SET used_at = ?
          WHERE user_id = ?
            AND used_at IS NULL
        `).run(now, resetRecord.user_id);

        return true;
      });

      if (!resetPassword()) {
        return res.status(400).json({
          success: false,
          message: "This reset link is invalid or has expired.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Your password has been reset successfully.",
      });

    } catch (error) {
      console.error("Password reset failed.");

      return res.status(500).json({
        success: false,
        message: "Unable to reset your password. Please try again.",
      });
    }
  }
);
module.exports = router;
