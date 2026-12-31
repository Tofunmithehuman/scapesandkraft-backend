// Files now go from the browser straight to Cloudinary. These middlewares check
// what the browser reports back and shape it like multer did (req.file /
// req.files), so the controllers don't need to change.
const cloudinary = require("../config/cloudinary");

const MAX_BLOG_MEDIA = Number(process.env.MAX_BLOG_MEDIA) || 10;

const badRequest = (message) =>
  Object.assign(new Error(message), { status: 400 });

const toFile = (asset, folder) => {
  const { publicId, url, version, signature, mediaType } = asset || {};
  const { cloud_name, api_secret } = cloudinary.config();

  // Cloudinary signs every upload response, so a made-up asset fails this check
  const expected = cloudinary.utils.api_sign_request(
    { public_id: publicId, version },
    api_secret,
  );
  const valid =
    signature === expected &&
    ["image", "video"].includes(mediaType) &&
    String(publicId).startsWith(`scapesandkraft/${folder}/`) &&
    String(url).startsWith(
      `https://res.cloudinary.com/${cloud_name}/${mediaType}/`,
    ) &&
    String(url).includes(publicId);

  if (!valid) throw badRequest("Invalid upload. Please try the file again.");
  return { path: url, filename: publicId, mediaType };
};

const uploadGalleryMedia = (req, res, next) => {
  if (req.body?.image) req.file = toFile(req.body.image, "gallery");
  next();
};

const uploadBlogMedia = (req, res, next) => {
  const { image, media = [] } = req.body || {};
  if (!Array.isArray(media) || media.length > MAX_BLOG_MEDIA) {
    throw badRequest(`A post can have at most ${MAX_BLOG_MEDIA} media files.`);
  }

  const cover = image ? toFile(image, "blog") : null;
  if (cover && cover.mediaType !== "image") {
    throw badRequest("The cover must be an image.");
  }

  req.files = {
    image: cover ? [cover] : [],
    media: media.map((m) => toFile(m, "blog")),
  };
  next();
};

module.exports = { uploadGalleryMedia, uploadBlogMedia, MAX_BLOG_MEDIA };
