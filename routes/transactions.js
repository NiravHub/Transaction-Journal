const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { upload, mapReceiptUploadError } = require("../config/upload");
const { validateTransactionMiddleware } = require("../validators/transactionValidator");
const {
  getTransactions,
  getAvailableYears,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require("../controllers/transactionController");
const cloudinary = require("../config/cloudinary");

// Delete image from Cloudinary
async function deleteFromCloudinary(publicId) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Error deleting from Cloudinary:', err);
  }
}   

function handleReceiptUploadError(err, req, res, next) {
  const mapped = mapReceiptUploadError(err);
  if (mapped) {
    return res.status(mapped.status).json({ error: mapped.message });
  }
  next(err);
}

// Get all transactions (newest first)
router.get("/", requireAuth, getTransactions);

// Get available years for transactions
router.get('/years', requireAuth, getAvailableYears);

// Get single transaction by ID
router.get("/:id", requireAuth, getTransactionById);

// Create new transaction
router.post(
  "/",
  requireAuth,
  upload.single("image"),
  handleReceiptUploadError,
  validateTransactionMiddleware,
  createTransaction
);

// Update transaction
router.put(
  "/:id",
  requireAuth,
  upload.single("image"),
  handleReceiptUploadError,
  validateTransactionMiddleware,
  updateTransaction
);

// Delete transaction
router.delete("/:id", requireAuth, deleteTransaction);

module.exports = router;