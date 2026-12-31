const express = require("express");
const {
  getImages,
  createImage,
  updateImage,
  deleteImage,
  reorderImages,
} = require("../controllers/imageController");
const { requireAdmin } = require("../middleware/auth");
const { uploadGalleryMedia } = require("../middleware/upload");

const router = express.Router();

router.get("/", getImages);
router.post("/", requireAdmin, uploadGalleryMedia, createImage);
router.put("/reorder", requireAdmin, reorderImages);
router.put("/:id", requireAdmin, uploadGalleryMedia, updateImage);
router.delete("/:id", requireAdmin, deleteImage);

module.exports = router;