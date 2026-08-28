const GalleryImage = require("../models/GalleryImage");
const cloudinary = require("../config/cloudinary");

const MAX_IMAGES = Number(process.env.MAX_GALLERY_IMAGES) || 10;

// Best-effort cleanup - never let a Cloudinary hiccup break the request
const destroyImage = (publicId) => {
  if (!publicId) return;
  cloudinary.uploader.destroy(publicId).catch((err) => {
    console.error("Cloudinary destroy failed:", err.message);
  });
};

// GET /api/images
const getImages = async (req, res) => {
  const images = await GalleryImage.find().sort({ order: 1, createdAt: 1 });
  res.json(images);
};

// POST /api/images  (multipart/form-data: image, title)
const createImage = async (req, res) => {
  try {
    const count = await GalleryImage.countDocuments();
    if (count >= MAX_IMAGES) {
      if (req.file) destroyImage(req.file.filename);
      return res.status(400).json({
        message: `Gallery is full. Maximum of ${MAX_IMAGES} images allowed - delete one first.`,
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: "An image file is required." });
    }
    if (!req.body.title) {
      destroyImage(req.file.filename);
      return res.status(400).json({ message: "Image title is required." });
    }

    const image = await GalleryImage.create({
      title: req.body.title,
      imageUrl: req.file.path, // Cloudinary secure_url
      imagePublicId: req.file.filename, // Cloudinary public_id
      order: count,
    });

    res.status(201).json(image);
  } catch (err) {
    if (req.file) destroyImage(req.file.filename);
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/images/:id  (multipart/form-data: image?, title?)
const updateImage = async (req, res) => {
  try {
    const image = await GalleryImage.findById(req.params.id);
    if (!image) {
      if (req.file) destroyImage(req.file.filename);
      return res.status(404).json({ message: "Image not found." });
    }

    if (req.body.title) image.title = req.body.title;

    if (req.file) {
      destroyImage(image.imagePublicId);
      image.imageUrl = req.file.path;
      image.imagePublicId = req.file.filename;
    }

    await image.save();
    res.json(image);
  } catch (err) {
    if (req.file) destroyImage(req.file.filename);
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/images/:id
const deleteImage = async (req, res) => {
  const image = await GalleryImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found." });

  destroyImage(image.imagePublicId);
  await image.deleteOne();

  res.json({ message: "Image deleted." });
};

// PUT /api/images/reorder  { order: [id1, id2, ...] }
const reorderImages = async (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order)) {
    return res.status(400).json({ message: "order must be an array of image ids." });
  }

  await Promise.all(
    order.map((id, index) => GalleryImage.findByIdAndUpdate(id, { order: index })),
  );

  const images = await GalleryImage.find().sort({ order: 1 });
  res.json(images);
};

module.exports = { getImages, createImage, updateImage, deleteImage, reorderImages };