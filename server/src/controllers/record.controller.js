import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import HealthRecord from '../models/HealthRecord.model.js';
import { UPLOADS_ROOT } from '../middleware/upload.middleware.js';
import { createNotification } from '../services/notification.service.js';

/**
 * Safely removes a file from disk if it exists
 */
const cleanupFile = async (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  } catch (err) {
    console.warn(`[Cleanup Warning] Could not remove file at ${filePath}:`, err.message);
  }
};

/**
 * Formats byte size into human-readable string (e.g., "1.2 MB", "450 KB")
 */
const formatFileSize = (bytes) => {
  if (!bytes || isNaN(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

/**
 * Validates whether a given string is a valid date
 */
const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string' || !dateStr.trim()) return false;
  const parsed = new Date(dateStr);
  return !isNaN(parsed.getTime());
};

/**
 * @route   POST /api/records
 * @desc    Create a new health record for the authenticated user, with optional document upload
 * @access  Private (requires JWT)
 */
export const createRecord = async (req, res, next) => {
  try {
    const {
      title,
      recordType,
      category,
      date,
      doctor,
      department,
      notes,
      description,
      summary,
      status,
      fileType,
      size,
      labDetails,
      doctorComments
    } = req.body;

    // Validate title
    if (!title || typeof title !== 'string' || !title.trim()) {
      if (req.file) await cleanupFile(req.file.path);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Record title is required.'
      });
    }

    // Validate recordType or category
    const typeValue = (recordType || category || '').trim();
    if (!typeValue) {
      if (req.file) await cleanupFile(req.file.path);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Record type or category is required.'
      });
    }

    // Validate date
    if (!date || typeof date !== 'string' || !date.trim()) {
      if (req.file) await cleanupFile(req.file.path);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Record date is required.'
      });
    }

    if (!isValidDateString(date)) {
      if (req.file) await cleanupFile(req.file.path);
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid record date format. Please provide a valid date string (e.g. YYYY-MM-DD).'
      });
    }

    // Consolidate notes and summary
    const consolidatedNotes = (notes || description || summary || '').trim();

    // Prepare file metadata if a file was uploaded via multipart/form-data
    let hasFile = false;
    let fileName = '';
    let originalName = '';
    let filePath = '';
    let mimeType = '';
    let fileSize = 0;
    let computedFileType = typeof fileType === 'string' && fileType.trim() ? fileType.trim() : 'PDF';
    let computedSize = typeof size === 'string' && size.trim() ? size.trim() : '';

    if (req.file) {
      hasFile = true;
      fileName = req.file.filename;
      originalName = req.file.originalname || req.file.filename;
      filePath = req.file.filename;
      mimeType = req.file.mimetype || 'application/octet-stream';
      fileSize = req.file.size || 0;
      computedFileType = path.extname(originalName).replace('.', '').toUpperCase() || 'PDF';
      computedSize = formatFileSize(fileSize);
    }

    // Parse labDetails if submitted as a JSON string from FormData
    let parsedLabDetails = [];
    if (labDetails) {
      if (Array.isArray(labDetails)) {
        parsedLabDetails = labDetails;
      } else if (typeof labDetails === 'string') {
        try {
          const parsed = JSON.parse(labDetails);
          if (Array.isArray(parsed)) parsedLabDetails = parsed;
        } catch {
          parsedLabDetails = [];
        }
      }
    }

    // Create record with userId strictly bound to req.user.id
    const record = await HealthRecord.create({
      userId: req.user.id,
      title: title.trim(),
      recordType: typeValue,
      category: typeValue,
      date: date.trim(),
      doctor: typeof doctor === 'string' ? doctor.trim() : '',
      department: typeof department === 'string' ? department.trim() : '',
      notes: consolidatedNotes,
      summary: (summary || description || consolidatedNotes).trim(),
      status: typeof status === 'string' && status.trim() ? status.trim() : 'Verified',
      fileType: computedFileType,
      size: computedSize,
      labDetails: parsedLabDetails,
      doctorComments: typeof doctorComments === 'string' ? doctorComments.trim() : '',
      // Storage metadata (stored separately from binary content)
      hasFile,
      fileName,
      originalName,
      filePath,
      mimeType,
      fileSize
    });

    // Generate health record uploaded notification
    await createNotification({
      userId: req.user.id,
      title: 'Health Record Uploaded',
      message: `Your health document "${record.title}" (${record.recordType || 'General'}) has been securely stored.`,
      type: 'health-record',
      relatedId: record._id
    });

    return res.status(201).json({
      message: 'Health record created successfully.',
      record
    });
  } catch (error) {
    if (req.file) await cleanupFile(req.file.path);
    next(error);
  }
};

/**
 * @route   GET /api/records
 * @desc    Get all health records for the authenticated user only
 * @access  Private (requires JWT)
 */
export const getRecords = async (req, res, next) => {
  try {
    const records = await HealthRecord.find({ userId: req.user.id }).sort({
      date: -1,
      createdAt: -1
    });

    return res.status(200).json({
      count: records.length,
      records
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/records/:id
 * @desc    Get a single health record by ID (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const getRecordById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid record ID format.'
      });
    }

    const record = await HealthRecord.findOne({
      _id: id,
      userId: req.user.id
    });

    if (!record) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Health record not found.'
      });
    }

    return res.status(200).json({
      record
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/records/:id/download
 * @desc    Securely download a record document file (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const downloadRecordFile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid record ID format.'
      });
    }

    // Enforce strict tenant isolation: user can only access their own documents
    const record = await HealthRecord.findOne({
      _id: id,
      userId: req.user.id
    });

    if (!record) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Health record not found.'
      });
    }

    if (!record.hasFile || !record.fileName) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'This health record does not have an attached document file.'
      });
    }

    // Prevent directory traversal attacks by isolating to filename base
    const safeDiskFileName = path.basename(record.fileName);
    const resolvedPath = path.resolve(UPLOADS_ROOT, safeDiskFileName);

    // Verify resolved path strictly resides inside UPLOADS_ROOT
    const rootResolved = path.resolve(UPLOADS_ROOT);
    if (!resolvedPath.startsWith(rootResolved)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access to files outside storage directory is forbidden.'
      });
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Attached file was not found on local storage server.'
      });
    }

    // Determine download filename (fallback to safeDiskFileName if originalName is absent)
    const downloadName = record.originalName ? path.basename(record.originalName) : safeDiskFileName;

    // Set content headers and stream the file securely
    if (record.mimeType) {
      res.setHeader('Content-Type', record.mimeType);
    }

    return res.download(resolvedPath, downloadName, (err) => {
      if (err && !res.headersSent) {
        next(err);
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/records/:id
 * @desc    Update a health record (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const updateRecord = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid record ID format.'
      });
    }

    const record = await HealthRecord.findOne({
      _id: id,
      userId: req.user.id
    });

    if (!record) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Health record not found.'
      });
    }

    const {
      title,
      recordType,
      category,
      date,
      doctor,
      department,
      notes,
      description,
      summary,
      status,
      fileType,
      size,
      labDetails,
      doctorComments
    } = req.body;

    // Validate title if supplied
    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Record title cannot be empty.'
        });
      }
      record.title = title.trim();
    }

    // Validate recordType/category if supplied
    if (recordType !== undefined || category !== undefined) {
      const typeValue = (recordType || category || '').trim();
      if (!typeValue) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Record type or category cannot be empty.'
        });
      }
      record.recordType = typeValue;
      record.category = typeValue;
    }

    // Validate date if supplied
    if (date !== undefined) {
      if (typeof date !== 'string' || !isValidDateString(date)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid record date format. Please provide a valid date string (e.g. YYYY-MM-DD).'
        });
      }
      record.date = date.trim();
    }

    // Optional updates
    if (doctor !== undefined) record.doctor = typeof doctor === 'string' ? doctor.trim() : '';
    if (department !== undefined) record.department = typeof department === 'string' ? department.trim() : '';
    if (notes !== undefined || description !== undefined || summary !== undefined) {
      const n = (notes !== undefined ? notes : (description !== undefined ? description : summary)) || '';
      record.notes = typeof n === 'string' ? n.trim() : '';
      record.summary = typeof summary === 'string' ? summary.trim() : record.notes;
    }
    if (status !== undefined) record.status = typeof status === 'string' ? status.trim() : 'Verified';
    if (fileType !== undefined) record.fileType = typeof fileType === 'string' ? fileType.trim() : 'PDF';
    if (size !== undefined) record.size = typeof size === 'string' ? size.trim() : '';
    if (labDetails !== undefined && Array.isArray(labDetails)) record.labDetails = labDetails;
    if (doctorComments !== undefined) record.doctorComments = typeof doctorComments === 'string' ? doctorComments.trim() : '';

    await record.save();

    return res.status(200).json({
      message: 'Health record updated successfully.',
      record
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/records/:id
 * @desc    Delete a health record and any associated storage file (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const deleteRecord = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid record ID format.'
      });
    }

    const record = await HealthRecord.findOneAndDelete({
      _id: id,
      userId: req.user.id
    });

    if (!record) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Health record not found.'
      });
    }

    // Delete associated physical storage file if present
    if (record.hasFile && record.fileName) {
      const safeDiskFileName = path.basename(record.fileName);
      const filePath = path.resolve(UPLOADS_ROOT, safeDiskFileName);
      if (filePath.startsWith(path.resolve(UPLOADS_ROOT))) {
        await cleanupFile(filePath);
      }
    }

    return res.status(200).json({
      message: 'Health record and associated document deleted successfully.',
      id: record._id
    });
  } catch (error) {
    next(error);
  }
};
