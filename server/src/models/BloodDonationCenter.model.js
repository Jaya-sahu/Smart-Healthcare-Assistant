import mongoose from 'mongoose';

/**
 * Valid center verification statuses
 */
export const CENTER_VERIFICATION_STATUSES = ['Pending', 'Verified', 'Rejected'];

/**
 * BloodDonationCenter Mongoose Model
 * Represents certified or prospective regional blood donation centers and collection bays.
 */
const bloodDonationCenterSchema = new mongoose.Schema(
  {
    centerName: {
      type: String,
      required: [true, 'Center name is required'],
      trim: true,
      minlength: [3, 'Center name must be at least 3 characters long'],
      maxlength: [200, 'Center name cannot exceed 200 characters']
    },
    centerCode: {
      type: String,
      required: [true, 'Center code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    address: {
      type: String,
      required: [true, 'Center street address is required'],
      trim: true,
      maxlength: [300, 'Address cannot exceed 300 characters']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
      index: true
    },
    state: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'State cannot exceed 100 characters']
    },
    zipCode: {
      type: String,
      trim: true,
      default: '',
      maxlength: [20, 'Zip code cannot exceed 20 characters']
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      maxlength: [25, 'Contact number cannot exceed 25 characters']
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      match: [
        /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address or leave blank'
      ]
    },
    operatingHours: {
      type: String,
      trim: true,
      default: '08:00 AM - 05:00 PM (Mon-Sat)',
      maxlength: [100, 'Operating hours cannot exceed 100 characters']
    },
    verificationStatus: {
      type: String,
      enum: {
        values: CENTER_VERIFICATION_STATUSES,
        message: '{VALUE} is not a valid verification status'
      },
      default: 'Pending',
      index: true
    },
    verifiedBy: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Verifier identity cannot exceed 100 characters']
    },
    verifiedAt: {
      type: Date,
      default: null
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
bloodDonationCenterSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Virtual helper: isVerified boolean flag
bloodDonationCenterSchema.virtual('isVerified').get(function () {
  return this.verificationStatus === 'Verified';
});

// Indexes for fast regional queries
bloodDonationCenterSchema.index({ city: 1, verificationStatus: 1 });

const BloodDonationCenter =
  mongoose.models.BloodDonationCenter || mongoose.model('BloodDonationCenter', bloodDonationCenterSchema);

export default BloodDonationCenter;
