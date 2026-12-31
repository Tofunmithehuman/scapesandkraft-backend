const cloudinary = require("../config/cloudinary");

// Cloudinary needs resource_type to delete videos; it assumes "image" otherwise.
const destroyMedia = (publicId, type = "image") => {
  if (!publicId) return;
  cloudinary.uploader
    .destroy(publicId, { resource_type: type, invalidate: true })
    .catch((err) => console.error("Cloudinary destroy failed:", err.message));
};

// Removes everything uploaded during this request (used when a request fails)
const discardUploads = (req) => {
  const files = [req.file, ...Object.values(req.files || {}).flat()];
  files.filter(Boolean).forEach((f) => destroyMedia(f.filename, f.mediaType));
};

module.exports = { destroyMedia, discardUploads };