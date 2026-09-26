const multer = require("multer");
const path = require("path");
const cloudinary = require("./cloudinary");

const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|gif|webp)$/i;
const ALLOWED_IMAGE_MIME = /^image\/(jpe?g|png|gif|webp|jpg)$/i;

function isAllowedReceiptFile(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();

  if (ALLOWED_IMAGE_MIME.test(mime)) {
    return true;
  }

  if (ALLOWED_IMAGE_EXT.test(ext)) {
    // Some runtimes (including serverless) omit or genericize multipart MIME types.
    return mime === "" || mime === "application/octet-stream" || mime.startsWith("image/");
  }

  return false;
}

function assertCloudinaryConfigured() {
  const required = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ];
  const missing = required.filter((key) => !process.env[key]?.trim());

  if (missing.length > 0) {
    console.error(
      "Cloudinary configuration incomplete. Missing environment variables:",
      missing.join(", ")
    );
    const error = new Error("Cloudinary is not configured");
    error.code = "CLOUDINARY_NOT_CONFIGURED";
    throw error;
  }
}

// Configure multer for in-memory storage (for Cloudinary upload)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (isAllowedReceiptFile(file)) {
      cb(null, true);
      return;
    }
    cb(new Error("Only image files are allowed"));
  },
});

// Upload image to Cloudinary (buffer upload — reliable on Vercel/serverless)
async function uploadToCloudinary(file) {
  assertCloudinaryConfigured();

  if (!file?.buffer?.length) {
    const error = new Error("Empty upload buffer");
    error.code = "EMPTY_UPLOAD_BUFFER";
    throw error;
  }

  const mimeType = file.mimetype && ALLOWED_IMAGE_MIME.test(file.mimetype)
    ? file.mimetype
    : "image/jpeg";

  try {
    const result = await cloudinary.uploader.upload(
      `data:${mimeType};base64,${file.buffer.toString("base64")}`,
      { folder: "transactions", resource_type: "image" }
    );

    return {
      url: result.secure_url,
      public_id: result.public_id,
    };
  } catch (error) {
    console.error("Cloudinary upload failed:", error.message || error);
    throw error;
  }
}

function mapReceiptUploadError(error) {
  if (!error) {
    return null;
  }

  if (error.code === "CLOUDINARY_NOT_CONFIGURED") {
    return {
      status: 503,
      message:
        "Receipt upload is not available right now. Please try again later or save without a receipt.",
    };
  }

  if (error.code === "EMPTY_UPLOAD_BUFFER") {
    return {
      status: 400,
      message: "The receipt file could not be read. Please try selecting it again.",
    };
  }

  if (error.name === "MulterError") {
    if (error.code === "LIMIT_FILE_SIZE") {
      return { status: 413, message: "Receipt file is too large." };
    }
    return { status: 400, message: "Invalid receipt upload." };
  }

  if (error.message === "Only image files are allowed") {
    return { status: 400, message: "Only image receipts are allowed." };
  }

  if (typeof error.http_code === "number") {
    return {
      status: 502,
      message: "Failed to upload receipt. Please try again.",
    };
  }

  return null;
}

module.exports = {
  upload,
  uploadToCloudinary,
  mapReceiptUploadError,
};
