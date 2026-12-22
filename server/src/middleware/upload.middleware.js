import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Secure local storage directory for patient health documents
export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads/records');

// Ensure destination storage directory exists
if (!fs.existsSync(UPLOADS_ROOT)) {
  fs.mkdirSync(UPLOADS_ROOT, { recursive: true });
}

// 10MB default file size limit, configurable via environment
export const MAX_FILE_SIZE_BYTES = parseInt(process.env.MAX_FILE_SIZE_BYTES, 10) || 10 * 1024 * 1024;

// Whitelist of approved extensions and MIME types
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png'
]);

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png'
]);

/**
 * Configure secure disk storage
 * Disk filenames are randomly generated with crypto hash to prevent path traversal,
 * filename collision, or trusting client-provided filenames.
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_ROOT);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.bin';
    const randomHash = crypto.randomBytes(12).toString('hex');
    const safeDiskName = `rec_${Date.now()}_${randomHash}${ext}`;
    cb(null, safeDiskName);
  }
});

/**
 * Secure file filter validating both MIME type and file extension
 */
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);
  const isMimeAllowed = ALLOWED_MIME_TYPES.has(mime);

  if (!isExtAllowed || !isMimeAllowed) {
    const error = new Error('Invalid file type. Only PDF, JPG, JPEG, and PNG documents are allowed.');
    error.code = 'INVALID_FILE_TYPE';
    return cb(error, false);
  }

  cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1
  },
  fileFilter
});

/**
 * Express middleware wrapper to cleanly handle upload errors (e.g. file size, invalid type)
 * Returning consistent JSON responses instead of crashing or serving default HTML errors.
 */
export const handleRecordUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const maxMb = Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024));
        return res.status(400).json({
          error: 'Validation Error',
          message: `File size exceeds the allowed limit of ${maxMb}MB.`
        });
      }

      return res.status(400).json({
        error: 'Validation Error',
        message: err.message || 'File upload failed.'
      });
    }

    next();
  });
};
