import mongoose from 'mongoose';
import Vital from '../models/Vital.model.js';

/**
 * Parses and validates blood pressure payload
 * Supports either { systolic: 120, diastolic: 80 } or string "120/80"
 */
const parseBloodPressure = (bp) => {
  if (!bp) return undefined;

  let systolic;
  let diastolic;

  if (typeof bp === 'string') {
    const parts = bp.split('/');
    if (parts.length === 2) {
      systolic = parseFloat(parts[0].trim());
      diastolic = parseFloat(parts[1].trim());
    }
  } else if (typeof bp === 'object') {
    systolic = bp.systolic != null ? parseFloat(bp.systolic) : undefined;
    diastolic = bp.diastolic != null ? parseFloat(bp.diastolic) : undefined;
  }

  if (systolic == null && diastolic == null) {
    return undefined;
  }

  return { systolic, diastolic };
};

/**
 * Safely parses a float number or returns undefined/NaN
 */
const parseNumericValue = (val) => {
  if (val === undefined || val === null || val === '') return undefined;
  const num = parseFloat(val);
  return Number.isFinite(num) ? num : NaN;
};

/**
 * @route   POST /api/vitals
 * @desc    Save a new vital measurement for the authenticated patient
 * @access  Private (Requires JWT)
 */
export const createVital = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const body = req.body || {};

    const bp = parseBloodPressure(body.bloodPressure);
    if (bp) {
      if (Number.isNaN(bp.systolic) || Number.isNaN(bp.diastolic)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Blood pressure values must be valid numbers (e.g., 120/80).'
        });
      }
    }

    const hr = parseNumericValue(body.heartRate);
    if (Number.isNaN(hr)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Heart rate must be a valid number.'
      });
    }

    const spO2 = parseNumericValue(body.spO2 != null ? body.spO2 : body.oxygenSaturation);
    if (Number.isNaN(spO2)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'SpO2 oxygen saturation must be a valid number.'
      });
    }

    const temp = parseNumericValue(body.bodyTemperature);
    if (Number.isNaN(temp)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Body temperature must be a valid number.'
      });
    }

    const bmi = parseNumericValue(body.bmi);
    if (Number.isNaN(bmi)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'BMI must be a valid number.'
      });
    }

    const glucose = parseNumericValue(body.bloodGlucose);
    if (Number.isNaN(glucose)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Blood glucose must be a valid number.'
      });
    }

    let measuredAt = new Date();
    if (body.measuredAt) {
      const parsedDate = new Date(body.measuredAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid measuredAt date format.'
        });
      }
      measuredAt = parsedDate;
    }

    const hasBP = bp && (bp.systolic != null || bp.diastolic != null);
    const hasHR = hr != null;
    const hasSpO2 = spO2 != null;
    const hasTemp = temp != null;
    const hasBMI = bmi != null;
    const hasGlucose = glucose != null;

    if (!hasBP && !hasHR && !hasSpO2 && !hasTemp && !hasBMI && !hasGlucose) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'At least one vital measurement must be provided.'
      });
    }

    if (hasBP && (bp.systolic == null || bp.diastolic == null)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Both systolic and diastolic values are required for blood pressure.'
      });
    }

    const vital = new Vital({
      userId,
      bloodPressure: bp,
      heartRate: hr,
      spO2,
      bodyTemperature: temp,
      bmi,
      bloodGlucose: glucose,
      notes: typeof body.notes === 'string' ? body.notes.trim() : undefined,
      source: typeof body.source === 'string' && body.source.trim() ? body.source.trim() : 'Patient Reported',
      measuredAt
    });

    await vital.save();

    return res.status(201).json({
      success: true,
      message: 'Vital measurement recorded successfully.',
      vital
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/vitals
 * @desc    Retrieve the authenticated patient's vital measurement history
 * @access  Private (Requires JWT)
 */
export const getVitals = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);

    const vitals = await Vital.find({ userId })
      .sort({ measuredAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      count: vitals.length,
      vitals
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/vitals/latest
 * @desc    Retrieve the latest available measurements for each vital parameter
 * @access  Private (Requires JWT)
 */
export const getLatestVitals = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;

    // Fetch the most recent 50 records for this patient
    const records = await Vital.find({ userId })
      .sort({ measuredAt: -1 })
      .limit(50)
      .lean();

    if (!records || records.length === 0) {
      return res.status(200).json({
        success: true,
        hasAny: false,
        latest: null,
        latestRecord: null,
        recentHistory: []
      });
    }

    const latest = {
      bloodPressure: null,
      heartRate: null,
      spO2: null,
      bodyTemperature: null,
      bmi: null,
      bloodGlucose: null
    };

    // Consolidate the most recent entry for each individual measurement type
    for (const r of records) {
      if (!latest.bloodPressure && r.bloodPressure?.systolic != null && r.bloodPressure?.diastolic != null) {
        latest.bloodPressure = {
          value: `${r.bloodPressure.systolic}/${r.bloodPressure.diastolic}`,
          systolic: r.bloodPressure.systolic,
          diastolic: r.bloodPressure.diastolic,
          unit: 'mmHg',
          measuredAt: r.measuredAt,
          source: r.source,
          notes: r.notes,
          recordId: r._id
        };
      }

      if (!latest.heartRate && r.heartRate != null) {
        latest.heartRate = {
          value: r.heartRate,
          unit: 'bpm',
          measuredAt: r.measuredAt,
          source: r.source,
          notes: r.notes,
          recordId: r._id
        };
      }

      if (!latest.spO2 && r.spO2 != null) {
        latest.spO2 = {
          value: r.spO2,
          unit: '%',
          measuredAt: r.measuredAt,
          source: r.source,
          notes: r.notes,
          recordId: r._id
        };
      }

      if (!latest.bodyTemperature && r.bodyTemperature != null) {
        latest.bodyTemperature = {
          value: r.bodyTemperature,
          unit: '°F',
          measuredAt: r.measuredAt,
          source: r.source,
          notes: r.notes,
          recordId: r._id
        };
      }

      if (!latest.bmi && r.bmi != null) {
        latest.bmi = {
          value: r.bmi,
          unit: 'kg/m²',
          measuredAt: r.measuredAt,
          source: r.source,
          notes: r.notes,
          recordId: r._id
        };
      }

      if (!latest.bloodGlucose && r.bloodGlucose != null) {
        latest.bloodGlucose = {
          value: r.bloodGlucose,
          unit: 'mg/dL',
          measuredAt: r.measuredAt,
          source: r.source,
          notes: r.notes,
          recordId: r._id
        };
      }

      // If all latest measurements are found, break early
      if (
        latest.bloodPressure &&
        latest.heartRate &&
        latest.spO2 &&
        latest.bodyTemperature &&
        latest.bmi &&
        latest.bloodGlucose
      ) {
        break;
      }
    }

    const hasAny = Object.values(latest).some((val) => val !== null);

    return res.status(200).json({
      success: true,
      hasAny,
      latest,
      latestRecord: records[0] || null,
      recentHistory: records.slice(0, 10)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/vitals/:id
 * @desc    Delete a specific vital measurement owned by authenticated patient
 * @access  Private (Requires JWT)
 */
export const deleteVital = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.user?._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid vital ID format.'
      });
    }

    const deleted = await Vital.findOneAndDelete({
      _id: id,
      userId
    });

    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Vital record not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Vital measurement deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};
