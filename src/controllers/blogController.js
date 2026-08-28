const slugify = require("slugify");
const Blog = require("../models/Blog");
const cloudinary = require("../config/cloudinary");

const MAX_BLOGS = Number(process.env.MAX_BLOG_POSTS) || 6;

// Best-effort cleanup - never let a Cloudinary hiccup break the request
const destroyImage = (publicId) => {
  if (!publicId) return;
  cloudinary.uploader.destroy(publicId).catch((err) => {
    console.error("Cloudinary destroy failed:", err.message);
  });
};

const makeUniqueSlug = async (title, ignoreId = null) => {
  const base = slugify(title, { lower: true, strict: true });
  let slug = base;
  let i = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Blog.findOne({ slug, _id: { $ne: ignoreId } })) {
    slug = `${base}-${i++}`;
  }
  return slug;
};

// GET /api/blogs
const getBlogs = async (req, res) => {
  const blogs = await Blog.find().sort({ createdAt: -1 });
  res.json(blogs);
};

// GET /api/blogs/:slug
const getBlogBySlug = async (req, res) => {
  const blog = await Blog.findOne({ slug: req.params.slug });
  if (!blog) return res.status(404).json({ message: "Blog post not found." });
  res.json(blog);
};

// POST /api/blogs (multipart/form-data: image, title, category, excerpt, content, date?)
const createBlog = async (req, res) => {
  try {
    const count = await Blog.countDocuments();
    if (count >= MAX_BLOGS) {
      if (req.file) destroyImage(req.file.filename);
      return res.status(400).json({
        message: `Blog is full. Maximum of ${MAX_BLOGS} posts allowed - delete one first.`,
      });
    }

    const { title, category, excerpt, content, date } = req.body;
    if (!title || !category || !excerpt || !content) {
      if (req.file) destroyImage(req.file.filename);
      return res.status(400).json({
        message: "title, category, excerpt and content are all required.",
      });
    }
    if (!req.file) {
      return res.status(400).json({ message: "A cover image is required." });
    }

    const slug = await makeUniqueSlug(title);

    const blog = await Blog.create({
      title,
      slug,
      category,
      excerpt,
      content,
      date,
      image: req.file.path, // Cloudinary secure_url
      imagePublicId: req.file.filename, // Cloudinary public_id
    });

    res.status(201).json(blog);
  } catch (err) {
    if (req.file) destroyImage(req.file.filename);
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/blogs/:id
const updateBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      if (req.file) destroyImage(req.file.filename);
      return res.status(404).json({ message: "Blog post not found." });
    }

    const { title, category, excerpt, content, date } = req.body;

    if (title && title !== blog.title) {
      blog.title = title;
      blog.slug = await makeUniqueSlug(title, blog._id);
    }
    if (category) blog.category = category;
    if (excerpt) blog.excerpt = excerpt;
    if (content) blog.content = content;
    if (date) blog.date = date;

    if (req.file) {
      destroyImage(blog.imagePublicId);
      blog.image = req.file.path;
      blog.imagePublicId = req.file.filename;
    }

    await blog.save();
    res.json(blog);
  } catch (err) {
    if (req.file) destroyImage(req.file.filename);
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/blogs/:id
const deleteBlog = async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ message: "Blog post not found." });

  destroyImage(blog.imagePublicId);
  await blog.deleteOne();

  res.json({ message: "Blog post deleted." });
};

module.exports = { getBlogs, getBlogBySlug, createBlog, updateBlog, deleteBlog };