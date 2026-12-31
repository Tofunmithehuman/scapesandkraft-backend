const slugify = require("slugify");
const Blog = require("../models/Blog");
const { destroyMedia, discardUploads } = require("../utils/media");
const { MAX_BLOG_MEDIA } = require("../middleware/upload");

const MAX_BLOGS = Number(process.env.MAX_BLOG_POSTS) || 6;

const toMedia = (files = []) =>
  files.map((f) => ({
    url: f.path,
    publicId: f.filename,
    type: f.mediaType,
  }));

const makeUniqueSlug = async (title, ignoreId = null) => {
  const base = slugify(title, { lower: true, strict: true });
  let slug = base;
  let i = 1;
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

// POST /api/blogs (multipart/form-data: image, media[]?, title, category, excerpt, content, date?)
const createBlog = async (req, res) => {
  try {
    const count = await Blog.countDocuments();
    if (count >= MAX_BLOGS) {
      discardUploads(req);
      return res.status(400).json({
        message: `Blog is full. Maximum of ${MAX_BLOGS} posts allowed - delete one first.`,
      });
    }

    const { title, category, excerpt, content, date } = req.body || {};
    if (!title || !category || !excerpt || !content) {
      discardUploads(req);
      return res.status(400).json({
        message: "title, category, excerpt and content are all required.",
      });
    }
    const cover = req.files?.image?.[0];
    if (!cover) {
      discardUploads(req);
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
      image: cover.path, // Cloudinary secure_url
      imagePublicId: cover.filename, // Cloudinary public_id
      media: toMedia(req.files.media),
    });

    res.status(201).json(blog);
  } catch (err) {
    discardUploads(req);
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/blogs/:id  (same fields, all optional, plus removeMedia[]: media _ids)
// New "media" files are added to the existing ones
const updateBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      discardUploads(req);
      return res.status(404).json({ message: "Blog post not found." });
    }

    const { title, category, excerpt, content, date } = req.body || {};

    const removeIds = [req.body?.removeMedia ?? []].flat();
    const removed = blog.media.filter((m) => removeIds.includes(m.id));
    const kept = blog.media.filter((m) => !removeIds.includes(m.id));
    const added = toMedia(req.files?.media);

    if (kept.length + added.length > MAX_BLOG_MEDIA) {
      discardUploads(req);
      return res.status(400).json({
        message: `A post can have at most ${MAX_BLOG_MEDIA} media files.`,
      });
    }

    if (title && title !== blog.title) {
      blog.title = title;
      blog.slug = await makeUniqueSlug(title, blog._id);
    }
    if (category) blog.category = category;
    if (excerpt) blog.excerpt = excerpt;
    if (content) blog.content = content;
    if (date) blog.date = date;
    blog.media = [...kept, ...added];

    const oldCoverId = blog.imagePublicId;
    const cover = req.files?.image?.[0];
    if (cover) {
      blog.image = cover.path;
      blog.imagePublicId = cover.filename;
    }

    await blog.save();

    // Delete old files only once the post has saved
    if (cover) destroyMedia(oldCoverId);
    removed.forEach((m) => destroyMedia(m.publicId, m.type));
    res.json(blog);
  } catch (err) {
    discardUploads(req);
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/blogs/:id
const deleteBlog = async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ message: "Blog post not found." });

  await blog.deleteOne();
  destroyMedia(blog.imagePublicId);
  blog.media.forEach((m) => destroyMedia(m.publicId, m.type));

  res.json({ message: "Blog post deleted." });
};

module.exports = {
  getBlogs,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
};