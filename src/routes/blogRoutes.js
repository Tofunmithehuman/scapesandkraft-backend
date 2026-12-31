const express = require("express");
const {
  getBlogs,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
} = require("../controllers/blogController");
const { requireAdmin } = require("../middleware/auth");
const { uploadBlogMedia } = require("../middleware/upload");

const router = express.Router();

router.get("/", getBlogs);
router.get("/:slug", getBlogBySlug);
router.post("/", requireAdmin, uploadBlogMedia, createBlog);
router.put("/:id", requireAdmin, uploadBlogMedia, updateBlog);
router.delete("/:id", requireAdmin, deleteBlog);

module.exports = router;