import mongoose from 'mongoose';

/**
 * Valid blood groups for donors
 */
export const VALID_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

/**
 * Valid donor availability statuses
 */
export const DONOR_AVAILABILITY_STATUSES = ['Available', 'Unavailable', 'Temporarily Ineligible'];

/**
 * BloodDonorProfile Mongoose Model
 * Stores comprehensive voluntary donor profile data linked to an authenticated user account.
 */
const bloodDonorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required'],
      unique: true,
      index: true
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters long'],
      maxlength: [100, 'Full name cannot exceed 100 characters']
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [18, 'Donor must be at least 18 years old to donate blood'],
      max: [65, 'Donor age cannot exceed 65 years']
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: ['Male', 'Female', 'Other'],
        message: '{VALUE} is not a valid gender'
      },
      trim: true
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: {
        values: VALID_BLOOD_GROUPS,
        message: '{VALUE} is not a valid blood group. Must be one of: ' + VALID_BLOOD_GROUPS.join(', ')
      },
      trim: true,
      index: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: [25, 'Phone number cannot exceed 25 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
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
    lastDonationDate: {
      type: String,
      trim: true,
      default: null
    },
    totalDonations: {
      type: Number,
      default: 0,
      min: [0, 'Total donations cannot be negative']
    },
    availabilityStatus: {
      type: String,
      enum: {
        values: DONOR_AVAILABILITY_STATUSES,
        message: '{VALUE} is not a valid availability status'
      },
      default: 'Available',
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual alias: map `id` to `_id` string
bloodDonorProfileSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Compound indexes for optimal queries
bloodDonorProfileSchema.index({ city: 1, bloodGroup: 1 });
bloodDonorProfileSchema.index({ availabilityStatus: 1, bloodGroup: 1 });

const BloodDonorProfile =
  mongoose.models.BloodDonorProfile || mongoose.model('BloodDonorProfile', bloodDonorProfileSchema);

export default BloodDonorProfile;
