const multer = require("multer");
const cloudinary = require("../config/cloudinary");

const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const VIDEO_MIME = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = (Number(process.env.MAX_VIDEO_MB) || 100) * 1024 * 1024;
const MAX_BLOG_MEDIA = Number(process.env.MAX_BLOG_MEDIA) || 10;

const slugifyBase = (name) =>
  name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "image";

const badRequest = (message) =>
  Object.assign(new Error(message), { status: 400 });

// Custom multer storage: handles images and videos, each with its own size limit
const makeStorage = (subfolder) => ({
  _handleFile(req, file, cb) {
    const isVideo = VIDEO_MIME.includes(file.mimetype);
    const mediaType = isVideo ? "video" : "image";
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    let size = 0;

    const upload = cloudinary.uploader.upload_stream(
      {
        folder: `scapesandkraft/${subfolder}`,
        public_id: `${slugifyBase(file.originalname)}-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
        resource_type: mediaType,
        allowed_formats: isVideo
          ? ["mp4", "webm", "mov"]
          : ["jpg", "jpeg", "png", "webp", "gif"],
        // No incoming transformation for videos: large ones can fail to process
        ...(!isVideo && {
          transformation: [{ quality: "auto", fetch_format: "auto" }],
        }),
      },
      (error, result) => {
        if (error) return cb(badRequest(error.message));

        if (size > maxSize) {
          cloudinary.uploader
            .destroy(result.public_id, { resource_type: mediaType })
            .catch((err) => console.error(err.message));
          return cb(
            badRequest(
              `${file.originalname} is too large. Max ${mediaType} size is ${maxSize / 1024 / 1024}MB.`,
            ),
          );
        }

        cb(null, {
          path: result.secure_url,
          filename: result.public_id,
          size,
          mediaType,
        });
      },
    );

    file.stream.on("data", (chunk) => (size += chunk.length));
    file.stream.pipe(upload);
  },

  // Called by multer to clean up if another part of the same request fails
  _removeFile(req, file, cb) {
    cloudinary.uploader
      .destroy(file.filename, { resource_type: file.mediaType })
      .then(() => cb(null))
      .catch(cb);
  },
});

const fileFilter = (req, file, cb) => {
  const isImage = IMAGE_MIME.includes(file.mimetype);
  const isVideo = VIDEO_MIME.includes(file.mimetype);

  if (!isImage && !isVideo) {
    return cb(
      badRequest(
        "Only JPEG, PNG, WEBP, GIF, MP4, WEBM or MOV files are allowed.",
      ),
    );
  }
  // The blog cover ("image" on the blog route) stays an image
  if (isVideo && req.baseUrl === "/api/blogs" && file.fieldname === "image") {
    return cb(
      badRequest("The cover must be an image. Send videos as 'media'."),
    );
  }
  cb(null, true);
};

const uploadGalleryMedia = multer({
  storage: makeStorage("gallery"),
  fileFilter,
  limits: { fileSize: MAX_VIDEO_SIZE, files: 1 },
}).single("image");

const uploadBlogMedia = multer({
  storage: makeStorage("blog"),
  fileFilter,
  limits: { fileSize: MAX_VIDEO_SIZE, files: MAX_BLOG_MEDIA + 1 },
}).fields([
  { name: "image", maxCount: 1 },
  { name: "media", maxCount: MAX_BLOG_MEDIA },
]);

module.exports = { uploadGalleryMedia, uploadBlogMedia, MAX_BLOG_MEDIA };
