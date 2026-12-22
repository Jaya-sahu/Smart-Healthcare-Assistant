import mongoose from 'mongoose';
import Appointment from '../models/Appointment.model.js';
import Doctor from '../models/Doctor.model.js';
import { createNotification } from '../services/notification.service.js';

const ALLOWED_STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled'];

/**
 * Validates whether a given string is a valid date
 */
const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string' || !dateStr.trim()) return false;
  const parsed = new Date(dateStr);
  return !isNaN(parsed.getTime());
};

/**
 * @route   POST /api/appointments
 * @desc    Create a new appointment for the authenticated user
 * @access  Private (requires JWT)
 */
export const createAppointment = async (req, res, next) => {
  try {
    const {
      title,
      reason,
      doctorId,
      doctor,
      department,
      specialty,
      date,
      time,
      type,
      location,
      notes,
      status
    } = req.body;

    // Validate required title or reason
    const appointmentReason = (reason || title || '').trim();
    if (!appointmentReason) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment title or reason is required.'
      });
    }

    let resolvedDoctorName = typeof doctor === 'string' ? doctor.trim() : '';
    let resolvedSpecialty = typeof specialty === 'string' ? specialty.trim() : '';
    let resolvedDepartment = typeof department === 'string' ? department.trim() : '';
    let resolvedLocation = typeof location === 'string' ? location.trim() : '';
    let resolvedDoctorId = null;

    if (doctorId) {
      if (!mongoose.Types.ObjectId.isValid(doctorId)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid doctor ID format.'
        });
      }

      const doctorDoc = await Doctor.findById(doctorId);
      if (!doctorDoc || !doctorDoc.isActive) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Selected physician is not available or currently inactive.'
        });
      }

      resolvedDoctorId = doctorDoc._id;
      resolvedDoctorName = resolvedDoctorName || doctorDoc.name;
      resolvedSpecialty = resolvedSpecialty || doctorDoc.specialty;
      resolvedDepartment = resolvedDepartment || doctorDoc.department;
      if (!resolvedLocation) {
        resolvedLocation =
          type === 'Video Consultation'
            ? 'Smart-Hospital Secure Video Room'
            : (doctorDoc.room || 'Main Clinic, Suite 100');
      }
    } else {
      if (!resolvedDoctorName) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Doctor name or valid doctorId is required.'
        });
      }

      // Automatically link active doctor record by matching name if present
      const matchedDoc = await Doctor.findOne({ name: resolvedDoctorName, isActive: true });
      if (matchedDoc) {
        resolvedDoctorId = matchedDoc._id;
        if (!resolvedSpecialty) resolvedSpecialty = matchedDoc.specialty;
        if (!resolvedDepartment) resolvedDepartment = matchedDoc.department;
        if (!resolvedLocation && type !== 'Video Consultation') {
          resolvedLocation = matchedDoc.room || 'Main Clinic, Suite 100';
        }
      }
    }

    // Validate date
    if (!date || typeof date !== 'string' || !date.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment date is required.'
      });
    }

    if (!isValidDateString(date)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment date format. Please provide a valid date string (e.g. YYYY-MM-DD).'
      });
    }

    // Validate time
    if (!time || typeof time !== 'string' || !time.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment time is required.'
      });
    }

    // Validate status if provided
    let normalizedStatus = 'scheduled';
    if (status !== undefined && status !== null) {
      if (typeof status !== 'string') {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`
        });
      }
      const trimmed = status.trim().toLowerCase();
      if (!ALLOWED_STATUSES.includes(trimmed)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`
        });
      }
      normalizedStatus = trimmed;
    }

    // Always source userId from authenticated JWT payload (req.user.id)
    const appointment = await Appointment.create({
      userId: req.user.id,
      doctorId: resolvedDoctorId,
      title: (title || appointmentReason).trim(),
      reason: appointmentReason,
      doctor: resolvedDoctorName,
      department: resolvedDepartment,
      specialty: resolvedSpecialty,
      date: date.trim(),
      time: time.trim(),
      type: typeof type === 'string' && type.trim() ? type.trim() : 'In-Person',
      location: resolvedLocation,
      notes: typeof notes === 'string' ? notes.trim() : '',
      status: normalizedStatus
    });

    // Generate appointment scheduled notification
    await createNotification({
      userId: req.user.id,
      title: 'Appointment Scheduled',
      message: `Your consultation with ${appointment.doctor} on ${appointment.date} at ${appointment.time} has been scheduled.`,
      type: 'appointment',
      relatedId: appointment._id
    });

    return res.status(201).json({
      message: 'Appointment created successfully.',
      appointment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/appointments
 * @desc    Get all appointments for the authenticated user only
 * @access  Private (requires JWT)
 */
export const getAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ userId: req.user.id })
      .populate('doctorId', 'name specialty department qualification experience profileImage room copay consultationFee')
      .sort({
        date: -1,
        createdAt: -1
      });

    return res.status(200).json({
      count: appointments.length,
      appointments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/appointments/:id
 * @desc    Get a single appointment by ID (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await Appointment.findOne({
      _id: id,
      userId: req.user.id
    }).populate('doctorId', 'name specialty department qualification experience profileImage room copay consultationFee');

    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    return res.status(200).json({
      appointment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/appointments/:id
 * @desc    Update an appointment (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const updateAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await Appointment.findOne({
      _id: id,
      userId: req.user.id
    });

    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    const originalDate = appointment.date;
    const originalTime = appointment.time;
    const originalStatus = appointment.status;

    const {
      title,
      reason,
      doctorId,
      doctor,
      department,
      specialty,
      date,
      time,
      type,
      location,
      notes,
      status
    } = req.body;

    // Validate and update doctorId if supplied
    if (doctorId !== undefined) {
      if (doctorId === null || doctorId === '') {
        appointment.doctorId = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
          return res.status(400).json({
            error: 'Validation Error',
            message: 'Invalid doctor ID format.'
          });
        }
        const doctorDoc = await Doctor.findById(doctorId);
        if (!doctorDoc || !doctorDoc.isActive) {
          return res.status(404).json({
            error: 'Not Found',
            message: 'Selected physician is not available or currently inactive.'
          });
        }
        appointment.doctorId = doctorDoc._id;
        if (doctor === undefined) appointment.doctor = doctorDoc.name;
        if (specialty === undefined) appointment.specialty = doctorDoc.specialty;
        if (department === undefined) appointment.department = doctorDoc.department;
      }
    }

    // Validate date if supplied
    if (date !== undefined) {
      if (typeof date !== 'string' || !isValidDateString(date)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid appointment date format. Please provide a valid date string (e.g. YYYY-MM-DD).'
        });
      }
      appointment.date = date.trim();
    }

    // Validate status if supplied
    if (status !== undefined) {
      if (typeof status !== 'string') {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`
        });
      }
      const trimmed = status.trim().toLowerCase();
      if (!ALLOWED_STATUSES.includes(trimmed)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`
        });
      }
      appointment.status = trimmed;
    }

    // Validate doctor if supplied
    if (doctor !== undefined) {
      if (typeof doctor !== 'string' || !doctor.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Doctor name cannot be empty.'
        });
      }
      appointment.doctor = doctor.trim();
    }

    // Update remaining optional fields safely
    if (title !== undefined) appointment.title = typeof title === 'string' ? title.trim() : '';
    if (reason !== undefined) appointment.reason = typeof reason === 'string' ? reason.trim() : '';
    if (department !== undefined) appointment.department = typeof department === 'string' ? department.trim() : '';
    if (specialty !== undefined) appointment.specialty = typeof specialty === 'string' ? specialty.trim() : '';
    if (time !== undefined && typeof time === 'string') appointment.time = time.trim();
    if (type !== undefined && typeof type === 'string') appointment.type = type.trim();
    if (location !== undefined) appointment.location = typeof location === 'string' ? location.trim() : '';
    if (notes !== undefined) appointment.notes = typeof notes === 'string' ? notes.trim() : '';

    await appointment.save();

    // Determine notification title & message
    let notifTitle = 'Appointment Updated';
    let notifMessage = `Your appointment with ${appointment.doctor} has been updated.`;

    if (appointment.status === 'cancelled' && originalStatus !== 'cancelled') {
      notifTitle = 'Appointment Cancelled';
      notifMessage = `Your consultation with ${appointment.doctor} on ${appointment.date} has been cancelled.`;
    } else if (appointment.date !== originalDate || appointment.time !== originalTime) {
      notifTitle = 'Appointment Rescheduled';
      notifMessage = `Your consultation with ${appointment.doctor} has been rescheduled to ${appointment.date} at ${appointment.time}.`;
    }

    await createNotification({
      userId: req.user.id,
      title: notifTitle,
      message: notifMessage,
      type: 'appointment',
      relatedId: appointment._id
    });

    return res.status(200).json({
      message: 'Appointment updated successfully.',
      appointment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/appointments/:id
 * @desc    Delete an appointment (must belong to authenticated user)
 * @access  Private (requires JWT)
 */
export const deleteAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await Appointment.findOneAndDelete({
      _id: id,
      userId: req.user.id
    });

    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    // Generate appointment cancelled notification
    await createNotification({
      userId: req.user.id,
      title: 'Appointment Cancelled',
      message: `Your consultation with ${appointment.doctor} on ${appointment.date} at ${appointment.time} has been cancelled.`,
      type: 'appointment',
      relatedId: appointment._id
    });

    return res.status(200).json({
      message: 'Appointment deleted successfully.',
      id: appointment._id
    });
  } catch (error) {
    next(error);
  }
};
