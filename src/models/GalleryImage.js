const mongoose = require("mongoose");

const galleryImageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Image title is required"],
      trim: true,
      maxlength: 120,
    },
    imageUrl: {
      type: String, // Cloudinary secure_url
      required: true,
    },
    imagePublicId: {
      // Cloudinary public_id, kept so we can delete/replace the asset later
      type: String,
      required: true,
    },
    mediaType: {
      type: String,
      enum: ["image", "video"],
      default: "image", // existing documents are treated as images
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("GalleryImage", galleryImageSchema);