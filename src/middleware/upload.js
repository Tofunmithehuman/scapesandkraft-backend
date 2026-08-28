const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const slugifyBase = (name) =>
  name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "image";

// subfolder: "gallery" | "blog" - keeps uploads organized in Cloudinary
const makeStorage = (subfolder) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `scapesandkraft/${subfolder}`,
      allowed_formats: ALLOWED_FORMATS,
      // auto-optimize delivery (format/quality) without touching the original
      transformation: [{ quality: "auto", fetch_format: "auto" }],
      public_id: (req, file) => `${slugifyBase(file.originalname)}-${Date.now()}`,
    },
  });

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME.includes(file.mimetype)) {
    return cb(new Error("Only JPEG, PNG, WEBP or GIF images are allowed."));
  }
  cb(null, true);
};

const uploadGalleryImage = multer({
  storage: makeStorage("gallery"),
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

const uploadBlogImage = multer({
  storage: makeStorage("blog"),
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

module.exports = { uploadGalleryImage, uploadBlogImage };