const GalleryImage = require("../models/GalleryImage");
const { destroyMedia, discardUploads } = require("../utils/media");

const MAX_IMAGES = Number(process.env.MAX_GALLERY_IMAGES) || 10;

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
      discardUploads(req);
      return res.status(400).json({
        message: `Gallery is full. Maximum of ${MAX_IMAGES} images allowed - delete one first.`,
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: "An image or video file is required." });
    }
    if (!req.body?.title) {
      discardUploads(req);
      return res.status(400).json({ message: "Image title is required." });
    }

    const image = await GalleryImage.create({
      title: req.body.title,
      mediaType: req.file.mediaType,
      imageUrl: req.file.path, // Cloudinary secure_url
      imagePublicId: req.file.filename, // Cloudinary public_id
      order: count,
    });

    res.status(201).json(image);
  } catch (err) {
    discardUploads(req);
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/images/:id  (multipart/form-data: image?, title?)
const updateImage = async (req, res) => {
  try {
    const image = await GalleryImage.findById(req.params.id);
    if (!image) {
      discardUploads(req);
      return res.status(404).json({ message: "Image not found." });
    }

    if (req.body?.title) image.title = req.body.title;

    const old = { id: image.imagePublicId, type: image.mediaType };

    if (req.file) {
      image.imageUrl = req.file.path;
      image.imagePublicId = req.file.filename;
      image.mediaType = req.file.mediaType;
    }

    await image.save();
    // Delete the old file only once the new one is saved
    if (req.file) destroyMedia(old.id, old.type);
    res.json(image);
  } catch (err) {
    discardUploads(req);
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/images/:id
const deleteImage = async (req, res) => {
  const image = await GalleryImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found." });

  destroyMedia(image.imagePublicId, image.mediaType);
  await image.deleteOne();

  res.json({ message: "Image deleted." });
};

// PUT /api/images/reorder  { order: [id1, id2, ...] }
const reorderImages = async (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order)) {
    return res
      .status(400)
      .json({ message: "order must be an array of image ids." });
  }

  await Promise.all(
    order.map((id, index) =>
      GalleryImage.findByIdAndUpdate(id, { order: index }),
    ),
  );

  const images = await GalleryImage.find().sort({ order: 1 });
  res.json(images);
};

module.exports = {
  getImages,
  createImage,
  updateImage,
  deleteImage,
  reorderImages,
};