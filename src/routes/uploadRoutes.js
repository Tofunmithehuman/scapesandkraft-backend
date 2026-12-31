const express = require("express");
const cloudinary = require("../config/cloudinary");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// POST /api/uploads/signature  { folder: "gallery" | "blog", type: "image" | "video" }
// Lets the logged-in admin upload one kind of file straight to Cloudinary
router.post("/signature", requireAdmin, (req, res) => {
  const { folder, type } = req.body || {};
  if (!["gallery", "blog"].includes(folder) || !["image", "video"].includes(type)) {
    return res.status(400).json({ message: "Invalid upload request." });
  }

  const { cloud_name, api_key, api_secret } = cloudinary.config();
  const params = {
    folder: `scapesandkraft/${folder}`,
    timestamp: Math.round(Date.now() / 1000),
    allowed_formats: type === "video" ? "mp4,webm,mov" : "jpg,jpeg,png,webp,gif",
    ...(type === "image" && { transformation: "f_auto,q_auto" }),
  };
  const signature = cloudinary.utils.api_sign_request(params, api_secret);

  res.json({
    url: `https://api.cloudinary.com/v1_1/${cloud_name}/${type}/upload`,
    fields: { ...params, signature, api_key },
  });
});

module.exports = router;