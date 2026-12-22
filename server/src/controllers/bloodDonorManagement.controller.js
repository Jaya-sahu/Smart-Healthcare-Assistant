import mongoose from 'mongoose';
import BloodDonorAppointment, {
  APPOINTMENT_STATUSES
} from '../models/BloodDonorAppointment.model.js';
import BloodDonorProfile, {
  VALID_BLOOD_GROUPS
} from '../models/BloodDonorProfile.model.js';
import BloodDonationCenter from '../models/BloodDonationCenter.model.js';
import BloodDonationRecord from '../models/BloodDonationRecord.model.js';
import BloodDonorDoctor, {
  DOCTOR_VERIFICATION_STATUSES
} from '../models/BloodDonorDoctor.model.js';

/**
 * Clean response formatter for management appointment views
 */
export const formatManagedAppointmentResponse = (appointment) => ({
  id: appointment._id?.toString() || appointment.id,
  donorId: appointment.donorId?._id?.toString() || appointment.donorId?.toString() || appointment.donorId,
  donorDetails: appointment.donorId && typeof appointment.donorId === 'object' && appointment.donorId._id ? {
    fullName: appointment.donorId.fullName,
    age: appointment.donorId.age,
    gender: appointment.donorId.gender,
    bloodGroup: appointment.donorId.bloodGroup,
    city: appointment.donorId.city,
    state: appointment.donorId.state || '',
    phone: appointment.donorId.phone || '',
    email: appointment.donorId.email || '',
    availabilityStatus: appointment.donorId.availabilityStatus || 'Available',
    totalDonations: appointment.donorId.totalDonations ?? 0
  } : undefined,
  donorName: appointment.donorName,
  donorAge: appointment.donorAge,
  bloodGroup: appointment.bloodGroup,
  appointmentDate: appointment.appointmentDate,
  appointmentTime: appointment.appointmentTime,
  city: appointment.city,
  area: appointment.area || '',
  contactNumber: appointment.contactNumber,
  additionalInformation: appointment.additionalInformation || '',
  status: appointment.status,
  recommendedCenter: appointment.recommendedCenter && typeof appointment.recommendedCenter === 'object' && appointment.recommendedCenter._id ? {
    id: appointment.recommendedCenter._id.toString(),
    centerName: appointment.recommendedCenter.centerName,
    centerCode: appointment.recommendedCenter.centerCode,
    address: appointment.recommendedCenter.address,
    city: appointment.recommendedCenter.city,
    state: appointment.recommendedCenter.state || '',
    contactNumber: appointment.recommendedCenter.contactNumber,
    operatingHours: appointment.recommendedCenter.operatingHours || ''
  } : (appointment.recommendedCenter?._id?.toString() || appointment.recommendedCenter?.toString() || null),
  doctorRecommendation: appointment.doctorRecommendation || null,
  cancellationReason: appointment.cancellationReason || '',
  rejectionReason: appointment.rejectionReason || '',
  createdAt: appointment.createdAt,
  updatedAt: appointment.updatedAt
});

/**
 * @route   GET /api/blood-donor/manage/appointments
 * @desc    Get all appointment triage requests with filters & pagination
 * @access  Private (Doctor / Admin only)
 */
export const getAllAppointments = async (req, res, next) => {
  try {
    const { status, city, bloodGroup, appointmentDate, page, limit } = req.query;

    const filter = {};

    if (status !== undefined && status !== null) {
      if (typeof status !== 'string' || !APPOINTMENT_STATUSES.includes(status.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid status filter. Allowed values: ${APPOINTMENT_STATUSES.join(', ')}.`
        });
      }
      filter.status = status.trim();
    }

    if (bloodGroup !== undefined && bloodGroup !== null) {
      if (typeof bloodGroup !== 'string' || !VALID_BLOOD_GROUPS.includes(bloodGroup.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid blood group filter. Allowed values: ${VALID_BLOOD_GROUPS.join(', ')}.`
        });
      }
      filter.bloodGroup = bloodGroup.trim();
    }

    if (city !== undefined && city !== null) {
      if (typeof city !== 'string' || !city.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'City filter must be a non-empty string.'
        });
      }
      filter.city = { $regex: new RegExp(city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }

    if (appointmentDate !== undefined && appointmentDate !== null) {
      if (typeof appointmentDate !== 'string' || !appointmentDate.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Appointment date filter must be a valid string.'
        });
      }
      filter.appointmentDate = appointmentDate.trim();
    }

    // Pagination
    let parsedPage = parseInt(page, 10);
    if (isNaN(parsedPage) || parsedPage < 1) parsedPage = 1;

    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) parsedLimit = 10;
    if (parsedLimit > 50) parsedLimit = 50;

    const skip = (parsedPage - 1) * parsedLimit;

    const total = await BloodDonorAppointment.countDocuments(filter);

    const appointments = await BloodDonorAppointment.find(filter)
      .populate('recommendedCenter', 'centerName centerCode address city state contactNumber operatingHours')
      .populate('donorId', 'fullName age gender bloodGroup city state availabilityStatus totalDonations')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    const totalPages = total > 0 ? Math.ceil(total / parsedLimit) : 0;

    return res.status(200).json({
      success: true,
      appointments: appointments.map(formatManagedAppointmentResponse),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/appointments/:id
 * @desc    Get detailed appointment information with donor profile context
 * @access  Private (Doctor / Admin only)
 */
export const getAppointmentDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id)
      .populate('recommendedCenter', 'centerName centerCode address city state contactNumber operatingHours')
      .populate('donorId', 'fullName age gender bloodGroup city state phone email availabilityStatus totalDonations');

    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    return res.status(200).json({
      success: true,
      appointment: formatManagedAppointmentResponse(appointment)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/appointments/:id/review
 * @desc    Transition appointment status to 'Under Review' (Allowed from 'Pending' only)
 * @access  Private (Doctor / Admin only)
 */
export const markUnderReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Explicit Preceding Status Allowlist: Only 'Pending' appointments may enter 'Under Review'
    if (appointment.status !== 'Pending') {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot transition appointment to Under Review: current status is '${appointment.status}'. Only 'Pending' appointments can be placed Under Review.`
      });
    }

    // Atomic conditional update
    const updated = await BloodDonorAppointment.findOneAndUpdate(
      { _id: id, status: 'Pending' },
      { $set: { status: 'Under Review' } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Appointment was modified by another concurrent request or is no longer in Pending status.'
      });
    }

    return res.status(200).json({
      message: "Appointment status transitioned to 'Under Review'.",
      appointment: formatManagedAppointmentResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/appointments/:id/approve
 * @desc    Approve donor appointment triage request (Allowed from 'Pending' or 'Under Review')
 * @access  Private (Doctor / Admin only)
 */
export const approveAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Explicit Preceding Status Allowlist: Only 'Pending' or 'Under Review' appointments may be approved
    const allowedPreceding = ['Pending', 'Under Review'];
    if (!allowedPreceding.includes(appointment.status)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot approve appointment: current status is '${appointment.status}'. Only 'Pending' or 'Under Review' appointments may be approved.`
      });
    }

    // Atomic conditional update
    const updated = await BloodDonorAppointment.findOneAndUpdate(
      { _id: id, status: { $in: allowedPreceding } },
      { $set: { status: 'Approved' } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Appointment was modified by another concurrent request or is no longer eligible for approval.'
      });
    }

    return res.status(200).json({
      message: 'Appointment approved successfully.',
      appointment: formatManagedAppointmentResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/appointments/:id/reject
 * @desc    Reject donor appointment with required clinical rationale (Cannot re-reject or reject terminal states)
 * @access  Private (Doctor / Admin only)
 */
export const rejectAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'A clinical rejection reason is required.'
      });
    }

    if (rejectionReason.trim().length > 500) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Rejection reason cannot exceed 500 characters.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Disallow rejecting an already rejected appointment
    if (appointment.status === 'Rejected') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'This appointment has already been rejected and cannot be rejected again.'
      });
    }

    // Explicit Preceding Status Allowlist: Pending, Under Review, Approved, Center Recommended, Confirmed
    const allowedPreceding = ['Pending', 'Under Review', 'Approved', 'Center Recommended', 'Confirmed'];
    if (!allowedPreceding.includes(appointment.status)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot reject appointment: current status is '${appointment.status}'. Completed or Cancelled appointments cannot be rejected.`
      });
    }

    // Atomic conditional update
    const updated = await BloodDonorAppointment.findOneAndUpdate(
      { _id: id, status: { $in: allowedPreceding } },
      { $set: { status: 'Rejected', rejectionReason: rejectionReason.trim() } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Appointment was modified by another concurrent request or is no longer eligible for rejection.'
      });
    }

    return res.status(200).json({
      message: 'Appointment has been rejected.',
      appointment: formatManagedAppointmentResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/appointments/:id/recommend-center
 * @desc    Recommend a verified regional donation center and transition status atomically
 * @access  Private (Doctor / Admin only)
 */
export const recommendDonationCenter = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const centerId = req.body.centerId || req.body.recommendedCenter;
    if (!centerId || !mongoose.Types.ObjectId.isValid(centerId)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'A valid donation center ID is required.'
      });
    }

    // 1. Verify donation center existence & verification status
    const center = await BloodDonationCenter.findById(centerId);
    if (!center) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Donation center not found.'
      });
    }

    if (center.verificationStatus !== 'Verified') {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Only Verified donation centers can be recommended (center status is ${center.verificationStatus}).`
      });
    }

    // 2. Locate appointment and validate preceding status
    const appointment = await BloodDonorAppointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Explicit Preceding Status Allowlist: Pending, Under Review, Approved
    const allowedPreceding = ['Pending', 'Under Review', 'Approved'];
    if (!allowedPreceding.includes(appointment.status)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot recommend a center: current status is '${appointment.status}'. Center can only be recommended for appointments in 'Pending', 'Under Review', or 'Approved' status.`
      });
    }

    const { appointmentDate, appointmentTime, doctorNotes } = req.body;

    const doctorRecommendation = {
      centerName: center.centerName,
      address: center.address,
      city: center.city,
      contactNumber: center.contactNumber,
      appointmentDate: appointmentDate ? appointmentDate.trim() : appointment.appointmentDate,
      appointmentTime: appointmentTime ? appointmentTime.trim() : appointment.appointmentTime,
      doctorNotes: doctorNotes ? doctorNotes.trim() : ''
    };

    // 3. Atomic conditional update: update center, recommendation, and status together
    const updated = await BloodDonorAppointment.findOneAndUpdate(
      { _id: id, status: { $in: allowedPreceding } },
      {
        $set: {
          recommendedCenter: center._id,
          doctorRecommendation,
          status: 'Center Recommended'
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Appointment was modified by another concurrent request or is no longer eligible for center recommendation.'
      });
    }

    return res.status(200).json({
      message: 'Donation center recommended successfully.',
      appointment: formatManagedAppointmentResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/appointments/:id/confirm
 * @desc    Confirm appointment schedule (Requires Center Recommended status & Verified Center)
 * @access  Private (Doctor / Admin only)
 */
export const confirmAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Explicit Preceding Status Allowlist: ONLY 'Center Recommended' may be confirmed
    if (appointment.status !== 'Center Recommended') {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot confirm appointment: current status is '${appointment.status}'. Only appointments in 'Center Recommended' status can be confirmed.`
      });
    }

    // Step 1: Require that a recommendedCenter is associated with the appointment
    if (!appointment.recommendedCenter) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'A verified donation center must be associated with the appointment before confirmation.'
      });
    }

    // Step 1: Fetch center and verify verificationStatus === 'Verified'
    const center = await BloodDonationCenter.findById(appointment.recommendedCenter);
    if (!center) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Associated donation center does not exist.'
      });
    }

    if (center.verificationStatus !== 'Verified') {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Associated donation center is not verified (status: ${center.verificationStatus}). Confirmation denied.`
      });
    }

    // Step 3: Atomic conditional update
    const updated = await BloodDonorAppointment.findOneAndUpdate(
      { _id: id, status: 'Center Recommended' },
      { $set: { status: 'Confirmed' } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Appointment was modified by another concurrent request or is no longer in Center Recommended status.'
      });
    }

    return res.status(200).json({
      message: 'Appointment confirmed successfully.',
      appointment: formatManagedAppointmentResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Clean response formatter for Admin donor directory records
 * Excludes internal user auth objects, secrets, password hashes, and unnecessary internal flags.
 */
export const formatAdminDonorResponse = (donor) => ({
  id: donor._id?.toString() || donor.id,
  fullName: donor.fullName,
  age: donor.age,
  gender: donor.gender,
  bloodGroup: donor.bloodGroup,
  phone: donor.phone || '',
  email: donor.email || '',
  address: donor.address || '',
  city: donor.city || '',
  state: donor.state || '',
  zipCode: donor.zipCode || '',
  lastDonationDate: donor.lastDonationDate || null,
  totalDonations: donor.totalDonations ?? 0,
  availabilityStatus: donor.availabilityStatus || 'Available',
  createdAt: donor.createdAt,
  updatedAt: donor.updatedAt
});

/**
 * @route   GET /api/blood-donor/manage/donors
 * @desc    Get all registered voluntary blood donors with filters and pagination
 * @access  Private (Admin only)
 */
export const getAllDonors = async (req, res, next) => {
  try {
    const { bloodGroup, city, availabilityStatus, search, page, limit } = req.query;

    const filter = {};

    // 1. Blood group filter
    if (bloodGroup !== undefined && bloodGroup !== null) {
      if (typeof bloodGroup !== 'string' || !VALID_BLOOD_GROUPS.includes(bloodGroup.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid blood group filter. Allowed values: ${VALID_BLOOD_GROUPS.join(', ')}.`
        });
      }
      filter.bloodGroup = bloodGroup.trim();
    }

    // 2. Availability status filter
    if (availabilityStatus !== undefined && availabilityStatus !== null) {
      if (typeof availabilityStatus !== 'string' || !['Available', 'Unavailable', 'Temporarily Ineligible'].includes(availabilityStatus.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid availability status filter.'
        });
      }
      filter.availabilityStatus = availabilityStatus.trim();
    }

    // 3. City filter (safe regex escaping)
    if (city !== undefined && city !== null) {
      if (typeof city !== 'string' || !city.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'City filter must be a non-empty string.'
        });
      }
      filter.city = { $regex: new RegExp(city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }

    // 4. Safe text search across appropriate donor fields (fullName, email, phone)
    if (search !== undefined && search !== null) {
      if (typeof search !== 'string' || !search.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Search term must be a non-empty string.'
        });
      }
      const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { city: searchRegex }
      ];
    }

    // 5. Pagination
    let parsedPage = parseInt(page, 10);
    if (isNaN(parsedPage) || parsedPage < 1) parsedPage = 1;

    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) parsedLimit = 10;
    if (parsedLimit > 50) parsedLimit = 50;

    const skip = (parsedPage - 1) * parsedLimit;

    const total = await BloodDonorProfile.countDocuments(filter);

    const donors = await BloodDonorProfile.find(filter)
      .select('-userId -__v')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    const totalPages = total > 0 ? Math.ceil(total / parsedLimit) : 0;

    return res.status(200).json({
      success: true,
      donors: donors.map(formatAdminDonorResponse),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Clean response formatter for Admin doctor directory records
 * Strictly excludes password, password hash, tokens, or credential secrets.
 */
export const formatAdminDoctorResponse = (doctor) => ({
  id: doctor._id?.toString() || doctor.id,
  fullName: doctor.fullName,
  email: doctor.email,
  phone: doctor.phone || '',
  specialization: doctor.specialization,
  qualification: doctor.qualification || '',
  licenseNumber: doctor.licenseNumber,
  verificationStatus: doctor.verificationStatus,
  verifiedBy: doctor.verifiedBy || '',
  verifiedAt: doctor.verifiedAt || null,
  rejectionReason: doctor.rejectionReason || '',
  role: 'doctor',
  createdAt: doctor.createdAt,
  updatedAt: doctor.updatedAt
});

/**
 * @route   GET /api/blood-donor/manage/doctors
 * @desc    Get all attending blood donor doctors with filters and pagination
 * @access  Private (Admin only)
 */
export const getAllDoctors = async (req, res, next) => {
  try {
    const { verificationStatus, search, page, limit } = req.query;

    const filter = {};

    // 1. Verification status filter
    if (verificationStatus !== undefined && verificationStatus !== null) {
      if (typeof verificationStatus !== 'string' || !DOCTOR_VERIFICATION_STATUSES.includes(verificationStatus.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid verificationStatus filter. Allowed values: ${DOCTOR_VERIFICATION_STATUSES.join(', ')}.`
        });
      }
      filter.verificationStatus = verificationStatus.trim();
    }

    // 2. Safe text search across appropriate doctor fields (fullName, email, licenseNumber, specialization)
    if (search !== undefined && search !== null) {
      if (typeof search !== 'string' || !search.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Search term must be a non-empty string.'
        });
      }
      const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { licenseNumber: searchRegex },
        { specialization: searchRegex }
      ];
    }

    // 3. Pagination
    let parsedPage = parseInt(page, 10);
    if (isNaN(parsedPage) || parsedPage < 1) parsedPage = 1;

    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) parsedLimit = 10;
    if (parsedLimit > 50) parsedLimit = 50;

    const skip = (parsedPage - 1) * parsedLimit;

    const total = await BloodDonorDoctor.countDocuments(filter);

    const doctors = await BloodDonorDoctor.find(filter)
      .select('-password -__v')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    const totalPages = total > 0 ? Math.ceil(total / parsedLimit) : 0;

    return res.status(200).json({
      success: true,
      doctors: doctors.map(formatAdminDoctorResponse),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/doctors/:id/verify
 * @desc    Approve/verify doctor credentials (from Pending or Rejected to Verified)
 * @access  Private (Admin only)
 */
export const verifyDoctorCredentials = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid doctor ID format.'
      });
    }

    const doctor = await BloodDonorDoctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Doctor not found.'
      });
    }

    // Disallow re-verifying an already Verified doctor
    if (doctor.verificationStatus === 'Verified') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Doctor is already verified.'
      });
    }

    const allowedPreceding = ['Pending', 'Rejected'];
    if (!allowedPreceding.includes(doctor.verificationStatus)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot verify doctor from status '${doctor.verificationStatus}'.`
      });
    }

    const adminIdentifier = req.user?.name || req.user?.account?.fullName || req.user?.email || 'System Administrator';

    // Atomic conditional update
    const updated = await BloodDonorDoctor.findOneAndUpdate(
      { _id: id, verificationStatus: { $in: allowedPreceding } },
      {
        $set: {
          verificationStatus: 'Verified',
          verifiedBy: adminIdentifier,
          verifiedAt: new Date(),
          rejectionReason: ''
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Doctor credentials were concurrently modified or are no longer eligible for verification.'
      });
    }

    return res.status(200).json({
      message: 'Doctor credentials verified successfully.',
      doctor: formatAdminDoctorResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/doctors/:id/reject
 * @desc    Reject doctor credentials with required clinical rationale (from Pending or Verified to Rejected)
 * @access  Private (Admin only)
 */
export const rejectDoctorCredentials = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid doctor ID format.'
      });
    }

    const { rejectionReason } = req.body;
    if (!rejectionReason || typeof rejectionReason !== 'string' || !rejectionReason.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'A rejection reason is required.'
      });
    }

    const trimmedReason = rejectionReason.trim();
    if (trimmedReason.length > 500) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Rejection reason cannot exceed 500 characters.'
      });
    }

    const doctor = await BloodDonorDoctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Doctor not found.'
      });
    }

    // Disallow re-rejecting an already Rejected doctor
    if (doctor.verificationStatus === 'Rejected') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Doctor is already rejected.'
      });
    }

    const allowedPreceding = ['Pending', 'Verified'];
    if (!allowedPreceding.includes(doctor.verificationStatus)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot reject doctor from status '${doctor.verificationStatus}'.`
      });
    }

    const adminIdentifier = req.user?.name || req.user?.account?.fullName || req.user?.email || 'System Administrator';

    // Atomic conditional update
    const updated = await BloodDonorDoctor.findOneAndUpdate(
      { _id: id, verificationStatus: { $in: allowedPreceding } },
      {
        $set: {
          verificationStatus: 'Rejected',
          verifiedBy: adminIdentifier,
          verifiedAt: new Date(),
          rejectionReason: trimmedReason
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Doctor credentials were concurrently modified or are no longer eligible for rejection.'
      });
    }

    return res.status(200).json({
      message: 'Doctor credentials rejected.',
      doctor: formatAdminDoctorResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/doctors/:id/pending
 * @desc    Reset doctor verification to Pending (from Verified or Rejected)
 * @access  Private (Admin only)
 */
export const resetDoctorToPending = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid doctor ID format.'
      });
    }

    const doctor = await BloodDonorDoctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Doctor not found.'
      });
    }

    // Disallow resetting an already Pending doctor
    if (doctor.verificationStatus === 'Pending') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Doctor is already in Pending status.'
      });
    }

    const allowedPreceding = ['Verified', 'Rejected'];
    if (!allowedPreceding.includes(doctor.verificationStatus)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `Cannot reset doctor from status '${doctor.verificationStatus}'.`
      });
    }

    // Atomic conditional update: clears verifiedAt and rejectionReason, resets verifiedBy
    const updated = await BloodDonorDoctor.findOneAndUpdate(
      { _id: id, verificationStatus: { $in: allowedPreceding } },
      {
        $set: {
          verificationStatus: 'Pending',
          verifiedBy: '',
          verifiedAt: null,
          rejectionReason: ''
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Doctor credentials were concurrently modified or are no longer eligible for status reset.'
      });
    }

    return res.status(200).json({
      message: 'Doctor credentials reset to Pending.',
      doctor: formatAdminDoctorResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/overview-stats
 * @desc    Get aggregate Admin Overview statistics (authentic database counts)
 * @access  Private (Admin only)
 */
export const getAdminOverviewStats = async (req, res, next) => {
  try {
    const [
      totalDoctors,
      verifiedDoctors,
      pendingDoctors,
      rejectedDoctors,
      totalCenters,
      verifiedCentersCount,
      pendingCenters,
      totalDonors,
      totalAppointments,
      pendingAppointments,
      completedDonations
    ] = await Promise.all([
      BloodDonorDoctor.countDocuments({}),
      BloodDonorDoctor.countDocuments({ verificationStatus: 'Verified' }),
      BloodDonorDoctor.countDocuments({ verificationStatus: 'Pending' }),
      BloodDonorDoctor.countDocuments({ verificationStatus: 'Rejected' }),
      BloodDonationCenter.countDocuments({}),
      BloodDonationCenter.countDocuments({ $or: [{ status: 'Verified' }, { isVerified: true }] }),
      BloodDonationCenter.countDocuments({ status: 'Pending' }),
      BloodDonorProfile.countDocuments({}),
      BloodDonorAppointment.countDocuments({}),
      BloodDonorAppointment.countDocuments({ status: { $in: ['Pending', 'Under Review'] } }),
      BloodDonationRecord.countDocuments({ status: 'Completed' })
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalDoctors,
        verifiedDoctors,
        pendingDoctors,
        rejectedDoctors,
        totalCenters,
        verifiedCentersCount,
        pendingCenters,
        totalDonors,
        totalAppointments,
        pendingAppointments,
        completedDonations
      }
    });
  } catch (error) {
    next(error);
  }
};



