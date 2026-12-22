import mongoose from 'mongoose';

/**
 * Valid medication statuses
 */
export const MEDICATION_STATUSES = ['active', 'completed', 'discontinued'];

/**
 * Helper to validate date string (YYYY-MM-DD or standard parseable ISO)
 */
export const isValidDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const parsed = new Date(dateStr);
  return !Number.isNaN(parsed.getTime());
};

/**
 * Medication Mongoose Model
 * Stores patient-specific medication records, dosage schedules, and tracking status.
 * Data is strictly isolated to the authenticated user.
 */
const medicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Medication name is required'],
      trim: true,
      minlength: [2, 'Medication name must be at least 2 characters'],
      maxlength: [150, 'Medication name cannot exceed 150 characters']
    },
    dosage: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Dosage cannot exceed 100 characters']
    },
    frequency: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Frequency cannot exceed 100 characters']
    },
    instructions: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Instructions cannot exceed 500 characters']
    },
    indication: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Indication cannot exceed 200 characters']
    },
    startDate: {
      type: String,
      trim: true,
      default: ''
    },
    endDate: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: MEDICATION_STATUSES,
        message: '{VALUE} is not a valid status. Must be one of: ' + MEDICATION_STATUSES.join(', ')
      },
      default: 'active',
      index: true
    },
    prescribedBy: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Prescribed by cannot exceed 100 characters']
    },
    isSampleData: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual alias: map `id` to `_id` string
medicationSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Compound indexes for optimal patient-scoped queries
medicationSchema.index({ userId: 1, createdAt: -1 });
medicationSchema.index({ userId: 1, status: 1 });
medicationSchema.index({ userId: 1, name: 1 });

const Medication = mongoose.model('Medication', medicationSchema);

export default Medication;
