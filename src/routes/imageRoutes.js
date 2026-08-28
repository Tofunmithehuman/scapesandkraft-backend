const express = require("express");
const {
  getImages,
  createImage,
  updateImage,
  deleteImage,
  reorderImages,
} = require("../controllers/imageController");
const { requireAdmin } = require("../middleware/auth");
const { uploadGalleryImage } = require("../middleware/upload");

const router = express.Router();

router.get("/", getImages);
router.post("/", requireAdmin, uploadGalleryImage.single("image"), createImage);
router.put("/reorder", requireAdmin, reorderImages);
router.put("/:id", requireAdmin, uploadGalleryImage.single("image"), updateImage);
router.delete("/:id", requireAdmin, deleteImage);

module.exports = router;