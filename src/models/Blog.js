const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  type: { type: String, enum: ["image", "video"], required: true },
});

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: 60,
    },
    excerpt: {
      type: String,
      required: [true, "Excerpt is required"],
      trim: true,
      maxlength: 300,
    },
    content: {
      type: String,
      required: [true, "Content is required"],
    },
    image: {
      type: String, // Cloudinary secure_url
      required: true,
    },
    imagePublicId: {
      type: String, // Cloudinary public_id, needed to delete/replace the asset
      required: true,
    },
    media: [mediaSchema], // extra images and videos
    date: {
      type: String,
      default: () =>
        new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Blog", blogSchema);