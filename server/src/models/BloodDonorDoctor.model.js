import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * Valid doctor verification statuses
 */
export const DOCTOR_VERIFICATION_STATUSES = ['Pending', 'Verified', 'Rejected'];

/**
 * BloodDonorDoctor Mongoose Model
 * Manages physician credentials, licensing info, and verification state for attending doctors.
 * 
 * NOTE ON SECURITY:
 * The `password` field is designated for bcrypt password hash storage (`select: false`).
 * Actual hashing middleware/service will be integrated in subsequent authentication phases.
 */
const bloodDonorDoctorSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Doctor full name is required'],
      trim: true,
      minlength: [2, 'Doctor name must be at least 2 characters long'],
      maxlength: [100, 'Doctor name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Doctor email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid doctor email address'],
      index: true
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false // Exclude password hash from standard queries
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [25, 'Phone number cannot exceed 25 characters']
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      default: 'Transfusion Medicine & Hematology',
      maxlength: [150, 'Specialization cannot exceed 150 characters'],
      index: true
    },
    qualification: {
      type: String,
      trim: true,
      default: 'MD / Board Certified Specialist',
      maxlength: [200, 'Qualification cannot exceed 200 characters']
    },
    licenseNumber: {
      type: String,
      required: [true, 'Medical license number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    verificationStatus: {
      type: String,
      enum: {
        values: DOCTOR_VERIFICATION_STATUSES,
        message: '{VALUE} is not a valid verification status'
      },
      default: 'Pending',
      index: true
    },
    verifiedBy: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Verifier name cannot exceed 100 characters']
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
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.password;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.password;
        return ret;
      }
    }
  }
);

// Pre-save hook to hash doctor password if modified
bloodDonorDoctorSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  // Guard against re-hashing if password is already a bcrypt hash
  if (typeof this.password === 'string' && /^\$2[abxy]\$\d{2}\$/.test(this.password)) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered candidate password with stored hash
bloodDonorDoctorSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Virtual alias: map `id` to `_id` string
bloodDonorDoctorSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Virtual helper: isVerified boolean flag
bloodDonorDoctorSchema.virtual('isVerified').get(function () {
  return this.verificationStatus === 'Verified';
});

// Indexes for triage & verification queries
bloodDonorDoctorSchema.index({ verificationStatus: 1, specialization: 1 });

const BloodDonorDoctor =
  mongoose.models.BloodDonorDoctor ||
  mongoose.model('BloodDonorDoctor', bloodDonorDoctorSchema);

export default BloodDonorDoctor;
