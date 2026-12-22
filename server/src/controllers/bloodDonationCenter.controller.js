import mongoose from 'mongoose';
import BloodDonationCenter, { CENTER_VERIFICATION_STATUSES } from '../models/BloodDonationCenter.model.js';

/**
 * Escapes user input to safely construct RegExp queries without ReDoS vulnerabilities.
 * @param {string} str - Raw user input
 * @returns {string} Escaped string safe for RegExp
 */
function escapeRegex(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Format clean, safe public representation of a Blood Donation Center.
 * Excludes internal Mongoose fields and ensures reliable JSON structure.
 * @param {Object} center - BloodDonationCenter document
 * @returns {Object} Cleaned donation center response object
 */
export const formatCenterResponse = (center) => {
  if (!center) return null;
  const doc = center.toObject ? center.toObject({ virtuals: true }) : center;

  return {
    id: doc._id?.toString() || doc.id,
    centerName: doc.centerName,
    centerCode: doc.centerCode,
    address: doc.address,
    city: doc.city,
    state: doc.state || '',
    zipCode: doc.zipCode || '',
    contactNumber: doc.contactNumber,
    email: doc.email || '',
    operatingHours: doc.operatingHours || '08:00 AM - 05:00 PM (Mon-Sat)',
    verificationStatus: doc.verificationStatus,
    isVerified: doc.verificationStatus === 'Verified',
    verifiedBy: doc.verifiedBy || '',
    verifiedAt: doc.verifiedAt || null,
    rejectionReason: doc.rejectionReason || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
};

/**
 * @route   POST /api/blood-donor/manage/centers
 * @desc    Register a new regional blood donation center (Starts in 'Pending' status)
 * @access  Private (Admin only)
 */
export const createDonationCenter = async (req, res, next) => {
  try {
    const {
      centerName,
      centerCode,
      address,
      city,
      state,
      zipCode,
      contactNumber,
      email,
      operatingHours
    } = req.body;

    // 1. Validate required fields
    if (!centerName || !centerName.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Center name is required.'
      });
    }

    if (centerName.trim().length < 3 || centerName.trim().length > 200) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Center name must be between 3 and 200 characters long.'
      });
    }

    if (!centerCode || !centerCode.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Center code is required.'
      });
    }

    const normalizedCode = centerCode.trim().toUpperCase();

    if (!address || !address.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Street address is required.'
      });
    }

    if (!city || !city.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'City is required.'
      });
    }

    if (!contactNumber || !contactNumber.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Contact number is required.'
      });
    }

    // Optional email format validation
    if (email && email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Please provide a valid email address or leave blank.'
        });
      }
    }

    // 2. Uniqueness checks: prevent duplicate center code and name
    const existingCode = await BloodDonationCenter.findOne({ centerCode: normalizedCode });
    if (existingCode) {
      return res.status(409).json({
        error: 'Conflict',
        message: `A donation center with center code '${normalizedCode}' already exists.`
      });
    }

    const existingName = await BloodDonationCenter.findOne({
      centerName: { $regex: new RegExp(`^${escapeRegex(centerName.trim())}$`, 'i') }
    });
    if (existingName) {
      return res.status(409).json({
        error: 'Conflict',
        message: `A donation center named '${existingName.centerName}' already exists.`
      });
    }

    // 3. Security: enforce 'Pending' status regardless of request body
    const center = new BloodDonationCenter({
      centerName: centerName.trim(),
      centerCode: normalizedCode,
      address: address.trim(),
      city: city.trim(),
      state: state ? state.trim() : '',
      zipCode: zipCode ? zipCode.trim() : '',
      contactNumber: contactNumber.trim(),
      email: email ? email.trim().toLowerCase() : '',
      operatingHours: operatingHours && operatingHours.trim() ? operatingHours.trim() : '08:00 AM - 05:00 PM (Mon-Sat)',
      verificationStatus: 'Pending',
      verifiedBy: '',
      verifiedAt: null,
      rejectionReason: ''
    });

    await center.save();

    return res.status(201).json({
      message: 'Blood donation center registered successfully.',
      center: formatCenterResponse(center)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A donation center with this code or name already exists.'
      });
    }
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/centers
 * @desc    List blood donation centers with pagination and filters
 * @access  Private (Admin only)
 */
export const getAllDonationCenters = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    // 1. Filter by verificationStatus
    if (req.query.verificationStatus) {
      const status = req.query.verificationStatus.trim();
      if (!CENTER_VERIFICATION_STATUSES.includes(status)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid verificationStatus filter '${status}'. Allowed values: ${CENTER_VERIFICATION_STATUSES.join(', ')}`
        });
      }
      filter.verificationStatus = status;
    }

    // 2. Filter by city (safe case-insensitive match)
    if (req.query.city && req.query.city.trim()) {
      filter.city = { $regex: new RegExp(escapeRegex(req.query.city.trim()), 'i') };
    }

    // 3. Search query across centerName or centerCode
    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [{ centerName: searchRegex }, { centerCode: searchRegex }];
    }

    const total = await BloodDonationCenter.countDocuments(filter);
    const centers = await BloodDonationCenter.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      count: centers.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 0
      },
      centers: centers.map(formatCenterResponse)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/centers/:id
 * @desc    Get detailed donation center information by ID
 * @access  Private (Admin only)
 */
export const getDonationCenterById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid donation center ID format.'
      });
    }

    const center = await BloodDonationCenter.findById(id);
    if (!center) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Donation center not found.'
      });
    }

    return res.status(200).json({
      success: true,
      center: formatCenterResponse(center)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/blood-donor/manage/centers/:id
 * @desc    Update editable donation center profile details (whitelist-only; protected audit fields locked)
 * @access  Private (Admin only)
 */
export const updateDonationCenter = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid donation center ID format.'
      });
    }

    const center = await BloodDonationCenter.findById(id);
    if (!center) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Donation center not found.'
      });
    }

    const {
      centerName,
      address,
      city,
      state,
      zipCode,
      contactNumber,
      email,
      operatingHours
    } = req.body;

    const updates = {};

    // Validate and whitelist editable fields
    if (centerName !== undefined) {
      if (!centerName || !centerName.trim() || centerName.trim().length < 3) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Center name must be at least 3 characters long.'
        });
      }
      const trimmedName = centerName.trim();
      // Check duplicate name on other centers
      if (trimmedName.toLowerCase() !== center.centerName.toLowerCase()) {
        const duplicate = await BloodDonationCenter.findOne({
          _id: { $ne: id },
          centerName: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') }
        });
        if (duplicate) {
          return res.status(409).json({
            error: 'Conflict',
            message: `Another donation center named '${trimmedName}' already exists.`
          });
        }
      }
      updates.centerName = trimmedName;
    }

    if (address !== undefined) {
      if (!address || !address.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Address cannot be empty.'
        });
      }
      updates.address = address.trim();
    }

    if (city !== undefined) {
      if (!city || !city.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'City cannot be empty.'
        });
      }
      updates.city = city.trim();
    }

    if (state !== undefined) {
      updates.state = state.trim();
    }

    if (zipCode !== undefined) {
      updates.zipCode = zipCode.trim();
    }

    if (contactNumber !== undefined) {
      if (!contactNumber || !contactNumber.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Contact number cannot be empty.'
        });
      }
      updates.contactNumber = contactNumber.trim();
    }

    if (email !== undefined) {
      if (email.trim()) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
          return res.status(400).json({
            error: 'Validation Error',
            message: 'Please provide a valid email address.'
          });
        }
        updates.email = email.trim().toLowerCase();
      } else {
        updates.email = '';
      }
    }

    if (operatingHours !== undefined) {
      updates.operatingHours = operatingHours.trim();
    }

    // Apply updates
    Object.assign(center, updates);
    await center.save();

    return res.status(200).json({
      message: 'Donation center updated successfully.',
      center: formatCenterResponse(center)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A donation center with this information already exists.'
      });
    }
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/centers/:id/verify
 * @desc    Approve and verify a Pending donation center
 * @access  Private (Admin only)
 */
export const verifyDonationCenter = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid donation center ID format.'
      });
    }

    const center = await BloodDonationCenter.findById(id);
    if (!center) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Donation center not found.'
      });
    }

    // Transition guards
    if (center.verificationStatus === 'Verified') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'This donation center is already verified.'
      });
    }

    if (center.verificationStatus === 'Rejected') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot verify a rejected donation center. A new application is required.'
      });
    }

    // Derive verifiedBy strictly from authenticated Admin identity (never from req.body/query)
    const adminAccount = req.user.account;
    const verifierName = adminAccount?.name ? `${adminAccount.name} (Admin)` : `Admin ${req.user.id}`;

    // Atomic conditional update: only update if still 'Pending'
    const updated = await BloodDonationCenter.findOneAndUpdate(
      { _id: id, verificationStatus: 'Pending' },
      {
        $set: {
          verificationStatus: 'Verified',
          verifiedBy: verifierName,
          verifiedAt: new Date(),
          rejectionReason: ''
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Donation center was modified by another concurrent request or is no longer in Pending status.'
      });
    }

    return res.status(200).json({
      message: 'Donation center verified successfully.',
      center: formatCenterResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/centers/:id/reject
 * @desc    Reject a Pending donation center application with justification
 * @access  Private (Admin only)
 */
export const rejectDonationCenter = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid donation center ID format.'
      });
    }

    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'A rejection reason is required.'
      });
    }

    if (rejectionReason.trim().length > 500) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Rejection reason cannot exceed 500 characters.'
      });
    }

    const center = await BloodDonationCenter.findById(id);
    if (!center) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Donation center not found.'
      });
    }

    // Transition guards
    if (center.verificationStatus === 'Rejected') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'This donation center has already been rejected and cannot be rejected again.'
      });
    }

    if (center.verificationStatus === 'Verified') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot reject an already verified donation center.'
      });
    }

    const adminAccount = req.user.account;
    const verifierName = adminAccount?.name ? `${adminAccount.name} (Admin)` : `Admin ${req.user.id}`;

    // Atomic conditional update: only update if still 'Pending'
    const updated = await BloodDonationCenter.findOneAndUpdate(
      { _id: id, verificationStatus: 'Pending' },
      {
        $set: {
          verificationStatus: 'Rejected',
          verifiedBy: verifierName,
          verifiedAt: new Date(),
          rejectionReason: rejectionReason.trim()
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Donation center was modified by another concurrent request or is no longer in Pending status.'
      });
    }

    return res.status(200).json({
      message: 'Donation center rejected successfully.',
      center: formatCenterResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};
