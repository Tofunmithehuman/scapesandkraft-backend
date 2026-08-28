const jwt = require("jsonwebtoken");

// Single hard-coded admin (from env vars) - no user management UI needed
// for a one-admin business site. Swap for a DB-backed Admin model + bcrypt
// if multiple admins are ever needed.
const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required." });
  }

  const validUsername = username === process.env.ADMIN_USERNAME;
  const validPassword = password === process.env.ADMIN_PASSWORD;

  if (!validUsername || !validPassword) {
    return res.status(401).json({ message: "Invalid credentials." });
  }

  const token = jwt.sign(
    { role: "admin", username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );

  res.json({ token, username });
};

const verify = (req, res) => {
  // if requireAdmin middleware passed, the token is valid
  res.json({ valid: true, username: req.admin.username });
};

module.exports = { login, verify };
