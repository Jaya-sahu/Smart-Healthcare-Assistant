import mongoose from 'mongoose';

/**
 * Appointment Mongoose Model
 * Tracks patient appointments linked to the authenticated user.
 */
const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    title: {
      type: String,
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [1000, 'Reason cannot exceed 1000 characters']
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      default: null,
      index: true
    },
    doctor: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      maxlength: [100, 'Doctor name cannot exceed 100 characters']
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters']
    },
    specialty: {
      type: String,
      trim: true,
      maxlength: [100, 'Specialty cannot exceed 100 characters']
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required'],
      trim: true
    },
    time: {
      type: String,
      required: [true, 'Appointment time is required'],
      trim: true
    },
    type: {
      type: String,
      trim: true,
      default: 'In-Person'
    },
    location: {
      type: String,
      trim: true,
      maxlength: [200, 'Location cannot exceed 200 characters']
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot exceed 2000 characters']
    },
    status: {
      type: String,
      enum: {
        values: ['scheduled', 'confirmed', 'completed', 'cancelled'],
        message: 'Status must be one of: scheduled, confirmed, completed, cancelled'
      },
      default: 'scheduled',
      lowercase: true,
      trim: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Pre-save hook: ensure title and reason stay in sync if only one is specified
appointmentSchema.pre('save', function () {
  if (!this.title && this.reason) {
    this.title = this.reason.length > 80 ? `${this.reason.slice(0, 77)}...` : this.reason;
  } else if (!this.reason && this.title) {
    this.reason = this.title;
  }
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
