
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../database/database");
const jwt = require("jsonwebtoken");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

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
  { userId: user.id },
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
      .prepare("SELECT id FROM users WHERE id = ?")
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
    db.prepare(`
      UPDATE users
      SET full_name = ?, email = ?
      WHERE id = ?
    `).run(updatedName, updatedEmail, userId);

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

    const result = db.prepare(`
      UPDATE users
      SET password = ?
      WHERE id = ? AND password = ?
    `).run(hashedPassword, userId, user.password);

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
module.exports = router;
