const express = require("express");
const { login, verify } = require("../controllers/authController");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/login", login);
router.get("/verify", requireAdmin, verify);

module.exports = router;
