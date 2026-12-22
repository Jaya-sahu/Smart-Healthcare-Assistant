import mongoose from 'mongoose';
import { VALID_BLOOD_GROUPS } from './BloodDonorProfile.model.js';

/**
 * BloodDonationRecord Mongoose Model
 * Stores immutable audit logs of completed voluntary blood donations confirmed by certified center personnel.
 */
const bloodDonationRecordSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonorAppointment',
      default: null,
      index: true
    },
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
    donationDate: {
      type: String,
      required: [true, 'Donation date is required'],
      trim: true,
      index: true
    },
    unitsDonated: {
      type: String,
      trim: true,
      default: '1 Unit (450 mL)',
      maxlength: [50, 'Units donated string cannot exceed 50 characters']
    },
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonationCenter',
      required: [true, 'Certified donation center reference is required'],
      index: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
      index: true
    },
    status: {
      type: String,
      trim: true,
      default: 'Completed'
    },
    recordedBy: {
      type: String,
      required: [true, 'Attending clinical staff identifier is required'],
      trim: true,
      maxlength: [100, 'Recorded by string cannot exceed 100 characters']
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters']
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual alias: map `id` to `_id` string
bloodDonationRecordSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Compound indexes for history queries
bloodDonationRecordSchema.index({ donorId: 1, donationDate: -1 });
bloodDonationRecordSchema.index({ centerId: 1, donationDate: -1 });

const BloodDonationRecord =
  mongoose.models.BloodDonationRecord ||
  mongoose.model('BloodDonationRecord', bloodDonationRecordSchema);

export default BloodDonationRecord;
