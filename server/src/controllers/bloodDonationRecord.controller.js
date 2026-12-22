import mongoose from 'mongoose';
import BloodDonationRecord from '../models/BloodDonationRecord.model.js';
import BloodDonorAppointment from '../models/BloodDonorAppointment.model.js';
import BloodDonorProfile, { VALID_BLOOD_GROUPS } from '../models/BloodDonorProfile.model.js';
import BloodDonationCenter from '../models/BloodDonationCenter.model.js';
import BloodDonorEligibilityAssessment from '../models/BloodDonorEligibilityAssessment.model.js';

/**
 * Clean response formatter for Blood Donation Record
 * Omits sensitive donor contact details, auth tokens, and passwords.
 */
export const formatDonationRecordResponse = (record) => ({
  id: record._id?.toString() || record.id,
  appointmentId: record.appointmentId?._id?.toString() || record.appointmentId?.toString() || null,
  donorId: record.donorId?._id?.toString() || record.donorId?.toString() || null,
  donorName: record.donorName,
  bloodGroup: record.bloodGroup,
  donationDate: record.donationDate,
  unitsDonated: record.unitsDonated,
  centerId: record.centerId?._id?.toString() || record.centerId?.toString() || null,
  city: record.city,
  status: record.status,
  recordedBy: record.recordedBy,
  notes: record.notes || '',
  createdAt: record.createdAt,
  updatedAt: record.updatedAt
});

/**
 * Clean response formatter for detailed Blood Donation Record
 * Includes safe summary of center and donor (excluding passwords/tokens/phone/email/address).
 */
export const formatDonationRecordDetails = (record) => {
  const formatted = formatDonationRecordResponse(record);

  if (record.centerId && typeof record.centerId === 'object' && record.centerId._id) {
    formatted.center = {
      id: record.centerId._id.toString(),
      centerName: record.centerId.centerName,
      centerCode: record.centerId.centerCode,
      address: record.centerId.address,
      city: record.centerId.city,
      state: record.centerId.state || '',
      contactNumber: record.centerId.contactNumber,
      operatingHours: record.centerId.operatingHours || ''
    };
  }

  if (record.donorId && typeof record.donorId === 'object' && record.donorId._id) {
    formatted.donor = {
      id: record.donorId._id.toString(),
      fullName: record.donorId.fullName,
      bloodGroup: record.donorId.bloodGroup,
      age: record.donorId.age,
      gender: record.donorId.gender,
      city: record.donorId.city,
      totalDonations: record.donorId.totalDonations,
      availabilityStatus: record.donorId.availabilityStatus
    };
  }

  return formatted;
};

/**
 * @route   POST /api/blood-donor/manage/records
 * @route   POST /api/blood-donor/records
 * @desc    Create an immutable blood donation record from a confirmed appointment using an ACID transaction
 * @access  Private (Verified Doctor or Active Admin only)
 */
export const createDonationRecord = async (req, res, next) => {
  const { appointmentId, unitsDonated, donationDate, notes } = req.body;

  // 1. Validation: appointmentId is required
  if (!appointmentId) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Appointment ID is required.'
    });
  }

  // 2. Validation: valid MongoDB ObjectId format
  if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Invalid appointment ID format.'
    });
  }

  // 3. Validation: unitsDonated (optional, max 50 chars)
  if (unitsDonated !== undefined && unitsDonated !== null) {
    if (typeof unitsDonated !== 'string' || !unitsDonated.trim() || unitsDonated.trim().length > 50) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Units donated must be a valid non-empty string not exceeding 50 characters.'
      });
    }
  }

  // 4. Validation: notes (optional, max 1000 chars)
  if (notes !== undefined && notes !== null) {
    if (typeof notes !== 'string' || notes.length > 1000) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Notes cannot exceed 1000 characters.'
      });
    }
  }

  // 5. Validation: donationDate (optional, max 50 chars, defaults to current date)
  let effectiveDonationDate;
  if (donationDate !== undefined && donationDate !== null) {
    if (typeof donationDate !== 'string' || !donationDate.trim() || donationDate.trim().length > 50) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Donation date must be a valid non-empty string not exceeding 50 characters.'
      });
    }
    effectiveDonationDate = donationDate.trim();
  } else {
    effectiveDonationDate = new Date().toISOString().split('T')[0];
  }

  // 6. Derive recorder identity strictly from authenticated account (Doctor or Admin)
  let recordedByIdentifier = 'Attending Clinical Staff';
  if (req.user?.role === 'doctor') {
    const docName = req.user.account?.fullName || 'Attending Physician';
    const license = req.user.account?.licenseNumber ? ` (${req.user.account.licenseNumber})` : '';
    recordedByIdentifier = `${docName}${license}`.slice(0, 100);
  } else if (req.user?.role === 'admin') {
    const adminName = req.user.account?.name || 'Hospital Administrator';
    const dept = req.user.account?.department ? ` (${req.user.account.department})` : '';
    recordedByIdentifier = `${adminName}${dept}`.slice(0, 100);
  }

  // 7. Initialize Mongoose Session & Transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 8. Fetch appointment within session
    const appointment = await BloodDonorAppointment.findById(appointmentId).session(session);

    if (!appointment) {
      await session.abortTransaction();
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // 9. Enforce status rule: Appointment MUST be in 'Confirmed' status
    if (appointment.status !== 'Confirmed') {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot create donation record: appointment status is '${appointment.status}'. Only appointments in 'Confirmed' status can be processed.`
      });
    }

    // 10. Prevent duplicate donation records for the same appointment
    const existingRecord = await BloodDonationRecord.findOne({ appointmentId: appointment._id }).session(session);
    if (existingRecord) {
      await session.abortTransaction();
      return res.status(409).json({
        error: 'Conflict',
        message: 'A blood donation record has already been created for this appointment.'
      });
    }

    // 11. Verify associated donation center exists and is Verified
    if (!appointment.recommendedCenter) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Appointment does not have an associated donation center.'
      });
    }

    const center = await BloodDonationCenter.findById(appointment.recommendedCenter).session(session);
    if (!center) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Associated donation center does not exist.'
      });
    }

    if (center.verificationStatus !== 'Verified') {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: `Associated donation center is not verified (status: ${center.verificationStatus}). Donation record creation denied.`
      });
    }

    // 12. Verify associated donor profile exists
    if (!appointment.donorId) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Appointment does not have an associated donor profile.'
      });
    }

    const donorProfile = await BloodDonorProfile.findById(appointment.donorId).session(session);
    if (!donorProfile) {
      await session.abortTransaction();
      return res.status(404).json({
        error: 'Not Found',
        message: 'Associated donor profile not found.'
      });
    }

    // 12b. Mandatory Clinical Eligibility Prerequisite Guard
    // A donation completion cannot occur unless a valid, finalized 'Eligible' assessment
    // exists for the exact donor and appointment, and is not superseded.
    const latestAssessment = await BloodDonorEligibilityAssessment.findOne({
      donorId: donorProfile._id,
      appointmentId: appointment._id
    })
      .sort({ createdAt: -1 })
      .session(session);

    if (!latestAssessment) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot record donation: No clinical eligibility assessment exists for this appointment.'
      });
    }

    if (latestAssessment.eligibilityStatus === 'Pending' || latestAssessment.finalizedAt === null) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot record donation: Clinical eligibility assessment is still pending physician sign-off.'
      });
    }

    if (latestAssessment.eligibilityStatus !== 'Eligible') {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot record donation: Donor was not cleared as clinically eligible for this appointment.'
      });
    }

    if (
      latestAssessment.donorId.toString() !== donorProfile._id.toString() ||
      latestAssessment.appointmentId.toString() !== appointment._id.toString()
    ) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot record donation: Clinical eligibility assessment does not match the active donor appointment.'
      });
    }

    // 13. Atomic status transition: 'Confirmed' -> 'Completed'
    const updatedAppointment = await BloodDonorAppointment.findOneAndUpdate(
      { _id: appointment._id, status: 'Confirmed' },
      { $set: { status: 'Completed' } },
      { session, returnDocument: 'after' }
    );

    if (!updatedAppointment) {
      await session.abortTransaction();
      return res.status(409).json({
        error: 'Conflict',
        message: 'Appointment was concurrently modified or is no longer in Confirmed status.'
      });
    }

    // 14. Atomic donor profile update: increment totalDonations & update lastDonationDate
    const updatedDonorProfile = await BloodDonorProfile.findByIdAndUpdate(
      donorProfile._id,
      {
        $inc: { totalDonations: 1 },
        $set: { lastDonationDate: effectiveDonationDate }
      },
      { session, returnDocument: 'after' }
    );

    if (!updatedDonorProfile) {
      await session.abortTransaction();
      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to update donor profile statistics.'
      });
    }

    // 15. Create the BloodDonationRecord within the transaction session
    const [donationRecord] = await BloodDonationRecord.create(
      [
        {
          appointmentId: appointment._id,
          donorId: donorProfile._id,
          donorName: donorProfile.fullName || appointment.donorName,
          bloodGroup: donorProfile.bloodGroup || appointment.bloodGroup,
          donationDate: effectiveDonationDate,
          unitsDonated: unitsDonated ? unitsDonated.trim() : '1 Unit (450 mL)',
          centerId: center._id,
          city: center.city || appointment.city,
          status: 'Completed',
          recordedBy: recordedByIdentifier,
          notes: notes ? notes.trim() : ''
        }
      ],
      { session }
    );

    // 16. Commit the ACID transaction
    await session.commitTransaction();

    // 17. Return sanitized response
    return res.status(201).json({
      message: 'Blood donation record created successfully.',
      record: formatDonationRecordResponse(donationRecord),
      appointment: {
        id: updatedAppointment._id.toString(),
        status: updatedAppointment.status
      },
      donorStats: {
        totalDonations: updatedDonorProfile.totalDonations,
        lastDonationDate: updatedDonorProfile.lastDonationDate
      }
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

/**
 * @route   GET /api/blood-donor/manage/records
 * @route   GET /api/blood-donor/records
 * @desc    Get paginated blood donation records with schema-aligned filters
 * @access  Private (Verified Doctor or Active Admin only)
 */
export const getAllDonationRecords = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      bloodGroup,
      donationDate,
      startDate,
      endDate,
      centerId,
      recordedBy,
      doctor
    } = req.query;

    // 1. Validate pagination: page
    const pageNum = parseInt(page, 10);
    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Page query parameter must be a positive integer greater than or equal to 1.'
      });
    }

    // 2. Validate pagination: limit
    const limitNum = parseInt(limit, 10);
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Limit query parameter must be an integer between 1 and 100.'
      });
    }

    const filter = {};

    // 3. Filter: bloodGroup
    if (bloodGroup !== undefined && bloodGroup !== null) {
      if (typeof bloodGroup !== 'string' || !VALID_BLOOD_GROUPS.includes(bloodGroup.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid blood group filter. Allowed values: ${VALID_BLOOD_GROUPS.join(', ')}.`
        });
      }
      filter.bloodGroup = bloodGroup.trim();
    }

    // 4. Filter: centerId
    if (centerId !== undefined && centerId !== null) {
      if (typeof centerId !== 'string' || !mongoose.Types.ObjectId.isValid(centerId.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid center ID filter format.'
        });
      }
      filter.centerId = new mongoose.Types.ObjectId(centerId.trim());
    }

    // 5. Filter: recordedBy or doctor
    const doctorFilter = recordedBy || doctor;
    if (doctorFilter !== undefined && doctorFilter !== null) {
      if (typeof doctorFilter !== 'string' || !doctorFilter.trim() || doctorFilter.trim().length > 100) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Doctor / recordedBy filter must be a valid non-empty string not exceeding 100 characters.'
        });
      }
      const safeRegex = doctorFilter.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.recordedBy = { $regex: new RegExp(safeRegex, 'i') };
    }

    // 6. Filter: donationDate (exact) OR Date Range (startDate & endDate)
    if (donationDate !== undefined && donationDate !== null) {
      if (typeof donationDate !== 'string' || !donationDate.trim() || donationDate.trim().length > 50) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Donation date filter must be a valid non-empty string not exceeding 50 characters.'
        });
      }
      filter.donationDate = donationDate.trim();
    } else if (startDate !== undefined || endDate !== undefined) {
      const dateFilter = {};
      if (startDate !== undefined && startDate !== null) {
        if (typeof startDate !== 'string' || !startDate.trim() || startDate.trim().length > 50) {
          return res.status(400).json({
            error: 'Validation Error',
            message: 'Start date filter must be a valid non-empty string not exceeding 50 characters.'
          });
        }
        dateFilter.$gte = startDate.trim();
      }
      if (endDate !== undefined && endDate !== null) {
        if (typeof endDate !== 'string' || !endDate.trim() || endDate.trim().length > 50) {
          return res.status(400).json({
            error: 'Validation Error',
            message: 'End date filter must be a valid non-empty string not exceeding 50 characters.'
          });
        }
        dateFilter.$lte = endDate.trim();
      }

      if (dateFilter.$gte && dateFilter.$lte && dateFilter.$gte > dateFilter.$lte) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Start date cannot be later than end date.'
        });
      }

      filter.donationDate = dateFilter;
    }

    // 7. Query Execution with Sorting & Pagination
    const skip = (pageNum - 1) * limitNum;
    const [totalRecords, records] = await Promise.all([
      BloodDonationRecord.countDocuments(filter),
      BloodDonationRecord.find(filter)
        .sort({ donationDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum) || 0;

    return res.status(200).json({
      totalRecords,
      currentPage: pageNum,
      totalPages,
      pageSize: limitNum,
      records: records.map(formatDonationRecordResponse)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/records/:id
 * @route   GET /api/blood-donor/records/:id
 * @desc    Get detailed donation record by its MongoDB ObjectId
 * @access  Private (Verified Doctor or Active Admin only)
 */
export const getDonationRecordById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id.trim())) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid donation record ID format.'
      });
    }

    const record = await BloodDonationRecord.findById(id.trim())
      .populate('centerId', 'centerName centerCode address city state contactNumber operatingHours')
      .populate('donorId', 'fullName bloodGroup age gender city totalDonations availabilityStatus');

    if (!record) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Donation record not found.'
      });
    }

    return res.status(200).json({
      record: formatDonationRecordDetails(record)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/records/my-history
 * @desc    Retrieve authenticated voluntary donor's own completed donation records
 * @access  Private (Patient/Donor only)
 */
export const getMyDonationHistory = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user identity found.'
      });
    }

    // Locate donor profile linked to this authenticated patient
    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(200).json({
        success: true,
        count: 0,
        records: []
      });
    }

    // Retrieve only completed records for this donor
    const records = await BloodDonationRecord.find({
      donorId: donorProfile._id,
      status: 'Completed'
    })
      .populate('centerId', 'centerName centerCode address city contactNumber')
      .sort({ donationDate: -1, createdAt: -1 });

    const formattedRecords = records.map((record) => {
      const centerObj = record.centerId && typeof record.centerId === 'object' ? record.centerId : null;
      return {
        id: record._id?.toString() || record.id,
        appointmentId: record.appointmentId?._id?.toString() || record.appointmentId?.toString() || null,
        donorId: donorProfile._id.toString(),
        donorName: record.donorName,
        bloodGroup: record.bloodGroup,
        donationDate: record.donationDate,
        unitsDonated: record.unitsDonated,
        centerId: centerObj?._id?.toString() || (record.centerId?.toString() || null),
        centerName: centerObj?.centerName || 'Regional Transfusion Center',
        city: centerObj?.city || record.city || '',
        status: record.status,
        recordedBy: record.recordedBy,
        notes: record.notes || '',
        createdAt: record.createdAt
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedRecords.length,
      records: formattedRecords
    });
  } catch (error) {
    next(error);
  }
};
