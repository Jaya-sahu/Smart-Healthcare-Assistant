import mongoose from 'mongoose';
import { VALID_BLOOD_GROUPS } from './BloodDonorProfile.model.js';

/**
 * Valid appointment triage statuses
 */
export const APPOINTMENT_STATUSES = [
  'Pending',
  'Under Review',
  'Approved',
  'Center Recommended',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Rejected'
];

/**
 * Sub-schema for physician facility recommendations
 */
const doctorRecommendationSchema = new mongoose.Schema(
  {
    centerName: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    contactNumber: { type: String, trim: true, default: '' },
    appointmentDate: { type: String, trim: true, default: '' },
    appointmentTime: { type: String, trim: true, default: '' },
    doctorNotes: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

/**
 * BloodDonorAppointment Mongoose Model
 * Manages donor appointment requests, clinical doctor reviews, center recommendations, and audit tracking.
 */
const bloodDonorAppointmentSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonorProfile',
      required: [true, 'Donor profile reference is required'],
      index: true
    },
    donorName: {
      type: String,
      required: [true, 'Donor name is required'],
      trim: true,
      maxlength: [100, 'Donor name cannot exceed 100 characters']
    },
    donorAge: {
      type: Number,
      min: [18, 'Donor must be at least 18 years old'],
      max: [65, 'Donor age cannot exceed 65 years']
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: {
        values: VALID_BLOOD_GROUPS,
        message: '{VALUE} is not a valid blood group'
      },
      trim: true,
      index: true
    },
    appointmentDate: {
      type: String,
      required: [true, 'Appointment date is required'],
      trim: true,
      index: true
    },
    appointmentTime: {
      type: String,
      required: [true, 'Appointment time is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
      index: true
    },
    area: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Area cannot exceed 100 characters']
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      maxlength: [25, 'Contact number cannot exceed 25 characters']
    },
    additionalInformation: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Additional information cannot exceed 1000 characters']
    },
    status: {
      type: String,
      enum: {
        values: APPOINTMENT_STATUSES,
        message: '{VALUE} is not a valid appointment status'
      },
      default: 'Pending',
      index: true
    },
    recommendedCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonationCenter',
      default: null,
      index: true
    },
    doctorRecommendation: {
      type: doctorRecommendationSchema,
      default: null
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters']
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Rejection reason cannot exceed 500 characters']
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual alias: map `id` to `_id` string
bloodDonorAppointmentSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Compound indexes for optimal queries and triage
bloodDonorAppointmentSchema.index({ donorId: 1, createdAt: -1 });
bloodDonorAppointmentSchema.index({ status: 1, city: 1 });
bloodDonorAppointmentSchema.index({ appointmentDate: 1, status: 1 });

const BloodDonorAppointment =
  mongoose.models.BloodDonorAppointment ||
  mongoose.model('BloodDonorAppointment', bloodDonorAppointmentSchema);

export default BloodDonorAppointment;
