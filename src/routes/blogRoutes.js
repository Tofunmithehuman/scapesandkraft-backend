const express = require("express");
const {
  getBlogs,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
} = require("../controllers/blogController");
const { requireAdmin } = require("../middleware/auth");
const { uploadBlogImage } = require("../middleware/upload");

const router = express.Router();

router.get("/", getBlogs);
router.get("/:slug", getBlogBySlug);
router.post("/", requireAdmin, uploadBlogImage.single("image"), createBlog);
router.put("/:id", requireAdmin, uploadBlogImage.single("image"), updateBlog);
router.delete("/:id", requireAdmin, deleteBlog);

module.exports = router;