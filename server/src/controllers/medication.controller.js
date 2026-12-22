import mongoose from 'mongoose';
import Medication, { MEDICATION_STATUSES, isValidDate } from '../models/Medication.model.js';

/**
 * Validates date range constraints
 * Returns an error message string if invalid, or null if valid.
 */
const validateDateRange = (startDate, endDate) => {
  if (startDate && !isValidDate(startDate)) {
    return 'Invalid start date format. Please provide a valid date string (e.g. YYYY-MM-DD).';
  }
  if (endDate && !isValidDate(endDate)) {
    return 'Invalid end date format. Please provide a valid date string (e.g. YYYY-MM-DD).';
  }
  if (startDate && endDate) {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    if (end < start) {
      return 'End date cannot be earlier than start date.';
    }
  }
  return null;
};

/**
 * @route   GET /api/medications
 * @desc    Retrieve all medications for the authenticated patient
 * @access  Private (Requires JWT)
 */
export const getMedications = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { status, search } = req.query;

    const query = { userId };

    if (status && typeof status === 'string' && MEDICATION_STATUSES.includes(status.trim().toLowerCase())) {
      query.status = status.trim().toLowerCase();
    }

    if (search && typeof search === 'string' && search.trim()) {
      query.name = { $regex: search.trim(), $options: 'i' };
    }

    const medications = await Medication.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: medications.length,
      medications
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/medications/:id
 * @desc    Retrieve a single medication by ID (strictly patient-scoped)
 * @access  Private (Requires JWT)
 */
export const getMedicationById = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid medication ID format.'
      });
    }

    const medication = await Medication.findOne({ _id: id, userId });

    if (!medication) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Medication record not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      medication
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/medications
 * @desc    Add a new medication record for the authenticated patient
 * @access  Private (Requires JWT)
 */
export const createMedication = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const {
      name,
      dosage,
      frequency,
      instructions,
      indication,
      startDate,
      endDate,
      status,
      prescribedBy,
      isSampleData
    } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Medication name is required.'
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Medication name must be at least 2 characters.'
      });
    }

    // Validate dates
    const dateError = validateDateRange(startDate, endDate);
    if (dateError) {
      return res.status(400).json({
        error: 'Validation Error',
        message: dateError
      });
    }

    // Validate status if supplied
    let normalizedStatus = 'active';
    if (status !== undefined && status !== null) {
      if (typeof status !== 'string' || !MEDICATION_STATUSES.includes(status.trim().toLowerCase())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Status must be one of: ${MEDICATION_STATUSES.join(', ')}`
        });
      }
      normalizedStatus = status.trim().toLowerCase();
    }

    const medication = await Medication.create({
      userId,
      name: name.trim(),
      dosage: typeof dosage === 'string' ? dosage.trim() : '',
      frequency: typeof frequency === 'string' ? frequency.trim() : '',
      instructions: typeof instructions === 'string' ? instructions.trim() : '',
      indication: typeof indication === 'string' ? indication.trim() : '',
      startDate: typeof startDate === 'string' ? startDate.trim() : '',
      endDate: typeof endDate === 'string' ? endDate.trim() : '',
      status: normalizedStatus,
      prescribedBy: typeof prescribedBy === 'string' ? prescribedBy.trim() : '',
      isSampleData: Boolean(isSampleData)
    });

    return res.status(201).json({
      success: true,
      message: 'Medication record added successfully.',
      medication
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/medications/:id
 * @desc    Update a medication record (strictly patient-scoped)
 * @access  Private (Requires JWT)
 */
export const updateMedication = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid medication ID format.'
      });
    }

    const medication = await Medication.findOne({ _id: id, userId });

    if (!medication) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Medication record not found or access denied.'
      });
    }

    const {
      name,
      dosage,
      frequency,
      instructions,
      indication,
      startDate,
      endDate,
      status,
      prescribedBy,
      isSampleData
    } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length < 2) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Medication name must be at least 2 characters.'
        });
      }
      medication.name = name.trim();
    }

    const candidateStartDate = startDate !== undefined ? startDate : medication.startDate;
    const candidateEndDate = endDate !== undefined ? endDate : medication.endDate;

    const dateError = validateDateRange(candidateStartDate, candidateEndDate);
    if (dateError) {
      return res.status(400).json({
        error: 'Validation Error',
        message: dateError
      });
    }

    if (startDate !== undefined) medication.startDate = typeof startDate === 'string' ? startDate.trim() : '';
    if (endDate !== undefined) medication.endDate = typeof endDate === 'string' ? endDate.trim() : '';

    if (status !== undefined) {
      if (typeof status !== 'string' || !MEDICATION_STATUSES.includes(status.trim().toLowerCase())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Status must be one of: ${MEDICATION_STATUSES.join(', ')}`
        });
      }
      medication.status = status.trim().toLowerCase();
    }

    if (dosage !== undefined) medication.dosage = typeof dosage === 'string' ? dosage.trim() : '';
    if (frequency !== undefined) medication.frequency = typeof frequency === 'string' ? frequency.trim() : '';
    if (instructions !== undefined) medication.instructions = typeof instructions === 'string' ? instructions.trim() : '';
    if (indication !== undefined) medication.indication = typeof indication === 'string' ? indication.trim() : '';
    if (prescribedBy !== undefined) medication.prescribedBy = typeof prescribedBy === 'string' ? prescribedBy.trim() : '';
    if (isSampleData !== undefined) medication.isSampleData = Boolean(isSampleData);

    await medication.save();

    return res.status(200).json({
      success: true,
      message: 'Medication record updated successfully.',
      medication
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/medications/:id/status
 * @desc    Update only the status of a medication (active, completed, discontinued)
 * @access  Private (Requires JWT)
 */
export const updateMedicationStatus = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid medication ID format.'
      });
    }

    if (!status || typeof status !== 'string' || !MEDICATION_STATUSES.includes(status.trim().toLowerCase())) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Status must be one of: ${MEDICATION_STATUSES.join(', ')}`
      });
    }

    const medication = await Medication.findOne({ _id: id, userId });

    if (!medication) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Medication record not found or access denied.'
      });
    }

    medication.status = status.trim().toLowerCase();
    await medication.save();

    return res.status(200).json({
      success: true,
      message: 'Medication status updated successfully.',
      medication
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/medications/:id
 * @desc    Delete a medication record (strictly patient-scoped)
 * @access  Private (Requires JWT)
 */
export const deleteMedication = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid medication ID format.'
      });
    }

    const medication = await Medication.findOneAndDelete({ _id: id, userId });

    if (!medication) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Medication record not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Medication record deleted successfully.',
      id: medication._id
    });
  } catch (error) {
    next(error);
  }
};
