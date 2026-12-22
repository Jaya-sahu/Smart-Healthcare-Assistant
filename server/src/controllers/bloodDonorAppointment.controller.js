import mongoose from 'mongoose';
import BloodDonorProfile from '../models/BloodDonorProfile.model.js';
import BloodDonorAppointment, {
  APPOINTMENT_STATUSES
} from '../models/BloodDonorAppointment.model.js';
import BloodDonationCenter from '../models/BloodDonationCenter.model.js';
import { VALID_BLOOD_GROUPS } from '../models/BloodDonorProfile.model.js';

/**
 * Clean response formatter for appointment objects
 */
export const formatAppointmentResponse = (appointment) => ({
  id: appointment._id?.toString() || appointment.id,
  donorId: appointment.donorId?._id?.toString() || appointment.donorId?.toString() || appointment.donorId,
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
  recommendedCenter: appointment.recommendedCenter?._id?.toString() || appointment.recommendedCenter?.toString() || appointment.recommendedCenter || null,
  doctorRecommendation: appointment.doctorRecommendation || null,
  cancellationReason: appointment.cancellationReason || '',
  rejectionReason: appointment.rejectionReason || '',
  createdAt: appointment.createdAt,
  updatedAt: appointment.updatedAt
});

/**
 * Helper to validate date string
 */
const isValidFutureDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return false;

  // Compare with start of current day in local/UTC time
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // If parsed date is before today, it's in the past
  return parsed >= today;
};

/**
 * Statuses considered "active" that block duplicate / overlapping bookings.
 * Cancelled and Rejected statuses are terminal non-active states and do NOT block new bookings.
 */
export const ACTIVE_APPOINTMENT_STATUSES = [
  'Pending',
  'Under Review',
  'Approved',
  'Center Recommended',
  'Confirmed'
];

/**
 * Parses time strings such as "09:00 AM" or "02:30 PM" into minutes from midnight (0 - 1439).
 */
const parseTimeMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  const [, h, m, meridiem] = match;
  let hour = parseInt(h, 10);
  const minute = parseInt(m, 10);
  if (isNaN(hour) || isNaN(minute) || minute < 0 || minute > 59) return null;
  if (meridiem.toUpperCase() === 'PM' && hour !== 12) hour += 12;
  if (meridiem.toUpperCase() === 'AM' && hour === 12) hour = 0;
  return hour * 60 + minute;
};

/**
 * Parses a slot interval such as "09:00 AM - 10:00 AM" into start and end minute boundaries.
 */
export const parseTimeSlotInterval = (slotStr) => {
  if (!slotStr || typeof slotStr !== 'string') return null;
  const parts = slotStr.split('-').map((s) => s.trim());
  if (parts.length !== 2) return null;
  const start = parseTimeMinutes(parts[0]);
  const end = parseTimeMinutes(parts[1]);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
};

/**
 * Determines whether two time slots overlap or are identical.
 */
export const doTimeSlotsOverlap = (slot1, slot2) => {
  if (!slot1 || !slot2) return false;
  const trimmed1 = String(slot1).trim();
  const trimmed2 = String(slot2).trim();
  if (trimmed1.toLowerCase() === trimmed2.toLowerCase()) return true;

  const interval1 = parseTimeSlotInterval(trimmed1);
  const interval2 = parseTimeSlotInterval(trimmed2);

  // If both are standard range intervals, compute overlap
  if (interval1 && interval2) {
    return interval1.start < interval2.end && interval2.start < interval1.end;
  }

  // Fallback for non-range representations: case-insensitive exact match
  return trimmed1.toLowerCase() === trimmed2.toLowerCase();
};

/**
 * @route   POST /api/blood-donor/appointments
 * @desc    Book a new blood donation appointment for authenticated Patient's donor profile
 * @access  Private (Patient only)
 */
export const createAppointment = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    // 1. Locate donor profile for the authenticated Patient
    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found. Please complete donor registration before booking an appointment.'
      });
    }

    const {
      appointmentDate,
      appointmentTime,
      city,
      area,
      contactNumber,
      additionalInformation,
      recommendedCenter
    } = req.body;

    // 2. Validate required fields
    if (!appointmentDate || !appointmentDate.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment date is required.'
      });
    }

    if (!isValidFutureDate(appointmentDate.trim())) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment date must be a valid future date.'
      });
    }

    if (!appointmentTime || !appointmentTime.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment time is required.'
      });
    }

    const targetCity = city ? city.trim() : donorProfile.city;
    if (!targetCity) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'City is required for the appointment location.'
      });
    }

    const targetPhone = contactNumber ? contactNumber.trim() : donorProfile.phone;
    if (!targetPhone) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Contact number is required.'
      });
    }

    // 3. Optional donation center validation
    let centerId = null;
    if (recommendedCenter) {
      if (!mongoose.Types.ObjectId.isValid(recommendedCenter)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid donation center ID format.'
        });
      }

      const center = await BloodDonationCenter.findById(recommendedCenter);
      if (!center) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'The requested donation center does not exist.'
        });
      }
      centerId = center._id;
    }

    // 4. Duplicate and Overlapping Active Appointment Prevention
    // Query active appointments for this donor on the requested date
    const requestedDate = appointmentDate.trim();
    const requestedSlot = appointmentTime.trim();

    const existingActiveAppointments = await BloodDonorAppointment.find({
      donorId: donorProfile._id,
      appointmentDate: requestedDate,
      status: { $in: ACTIVE_APPOINTMENT_STATUSES }
    });

    const conflictingAppointment = existingActiveAppointments.find((apt) =>
      doTimeSlotsOverlap(apt.appointmentTime, requestedSlot)
    );

    if (conflictingAppointment) {
      const isExactSameSlot =
        conflictingAppointment.appointmentTime.trim().toLowerCase() === requestedSlot.toLowerCase();

      const conflictMsg = isExactSameSlot
        ? `You already have an active donation appointment (${conflictingAppointment.status}) scheduled for ${requestedDate} at ${conflictingAppointment.appointmentTime}.`
        : `You already have an active donation appointment (${conflictingAppointment.status}) scheduled for ${requestedDate} at ${conflictingAppointment.appointmentTime}, which overlaps with your requested time slot (${requestedSlot}).`;

      return res.status(409).json({
        error: 'Conflict',
        message: conflictMsg,
        conflictingAppointmentId: conflictingAppointment._id?.toString() || conflictingAppointment.id
      });
    }

    // 5. Create appointment strictly bound to the authenticated donor profile
    const appointment = await BloodDonorAppointment.create({
      donorId: donorProfile._id,
      donorName: donorProfile.fullName,
      donorAge: donorProfile.age,
      bloodGroup: donorProfile.bloodGroup,
      appointmentDate: appointmentDate.trim(),
      appointmentTime: appointmentTime.trim(),
      city: targetCity,
      area: area ? area.trim() : '',
      contactNumber: targetPhone,
      additionalInformation: additionalInformation ? additionalInformation.trim() : '',
      status: 'Pending', // Enforce defined schema default
      recommendedCenter: centerId
    });

    return res.status(201).json({
      message: 'Blood donation appointment request submitted successfully.',
      appointment: formatAppointmentResponse(appointment)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/appointments
 * @desc    Get all appointments for the authenticated Patient's donor profile
 * @access  Private (Patient only)
 */
export const getMyAppointments = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found for this patient account.'
      });
    }

    // Pagination support
    let page = parseInt(req.query.page, 10);
    if (isNaN(page) || page < 1) page = 1;

    let limit = parseInt(req.query.limit, 10);
    if (isNaN(limit) || limit < 1) limit = 10;
    if (limit > 50) limit = 50;

    const skip = (page - 1) * limit;

    const filter = { donorId: donorProfile._id };
    const total = await BloodDonorAppointment.countDocuments(filter);

    const appointments = await BloodDonorAppointment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

    return res.status(200).json({
      success: true,
      appointments: appointments.map(formatAppointmentResponse),
      pagination: {
        total,
        page,
        limit,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/appointments/:id
 * @desc    Get appointment details by ID (Patient must own the appointment)
 * @access  Private (Patient only)
 */
export const getAppointmentById = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id);
    // Anti-IDOR: Return 404 if appointment doesn't exist OR belongs to another donor
    if (!appointment || appointment.donorId.toString() !== donorProfile._id.toString()) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    return res.status(200).json({
      success: true,
      appointment: formatAppointmentResponse(appointment)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/appointments/:id/cancel
 * @desc    Cancel an appointment belonging to the authenticated Patient
 * @access  Private (Patient only)
 */
export const cancelAppointment = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(id);
    if (!appointment || appointment.donorId.toString() !== donorProfile._id.toString()) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Status transition rules:
    // Only 'Pending', 'Under Review', 'Approved', 'Center Recommended', 'Confirmed' may be cancelled
    if (appointment.status === 'Completed') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Completed appointments cannot be cancelled.'
      });
    }

    if (appointment.status === 'Cancelled') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'This appointment has already been cancelled.'
      });
    }

    if (appointment.status === 'Rejected') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Rejected appointments cannot be cancelled.'
      });
    }

    const reason = req.body?.cancellationReason?.trim() || 'Cancelled by donor';
    if (reason.length > 500) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Cancellation reason cannot exceed 500 characters.'
      });
    }

    appointment.status = 'Cancelled';
    appointment.cancellationReason = reason;
    await appointment.save();

    return res.status(200).json({
      message: 'Appointment cancelled successfully.',
      appointment: formatAppointmentResponse(appointment)
    });
  } catch (error) {
    next(error);
  }
};
