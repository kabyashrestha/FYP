const path = require("path");
const multer = require("multer");
const fs = require("fs");

// Ensure upload directories exist
const vendorDocsDir = path.join(__dirname, "../uploads/vendor-documents");
if (!fs.existsSync(vendorDocsDir)) {
  fs.mkdirSync(vendorDocsDir, { recursive: true });
}

const vendorDocStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, vendorDocsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `doc-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /\.(jpg|jpeg|png|gif|webp|pdf)$/i;
  const ext = path.extname(file.originalname);
  if (allowed.test(ext) || allowed.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only images (jpg, png, gif, webp) and PDF are allowed."), false);
  }
};

const uploadVendorDocument = multer({
  storage: vendorDocStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter,
});

module.exports = { uploadVendorDocument, vendorDocsDir };
