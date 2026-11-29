
const jwt = require("jsonwebtoken");
const db = require("../database/database");

function verifyToken(req, res, next) {
  const token = req.cookies.accessToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Please log in to access this resource.",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Check whether the login session is still valid.
const user = db.prepare(`
  SELECT session_version
  FROM users
  WHERE id = ?
`).get(decoded.userId);

if (
  !user ||
  decoded.sessionVersion !== user.session_version
) {
  return res.status(401).json({
    success: false,
    message: "Your session has expired. Please log in again.",
  });
}

    req.user = {
      userId: decoded.userId,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    });
  }
}

module.exports = { verifyToken };
