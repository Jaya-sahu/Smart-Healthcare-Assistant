import mongoose from 'mongoose';

/**
 * Doctor Mongoose Model
 * Stores attending physician profiles for the hospital directory and appointment scheduling.
 * 
 * NOTICE: All doctor records represent academic demo/sample data for B.Tech project presentation.
 * No real-world doctor identities, hospital affiliations, or credentials are used.
 */
const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      maxlength: [100, 'Doctor name cannot exceed 100 characters']
    },
    specialty: {
      type: String,
      required: [true, 'Specialty is required'],
      trim: true,
      maxlength: [100, 'Specialty cannot exceed 100 characters'],
      index: true
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters'],
      index: true
    },
    qualification: {
      type: String,
      trim: true,
      default: 'MD / Board Certified Specialist',
      maxlength: [200, 'Qualification cannot exceed 200 characters']
    },
    experience: {
      type: String,
      trim: true,
      default: '10+ years experience',
      maxlength: [100, 'Experience string cannot exceed 100 characters']
    },
    experienceYears: {
      type: Number,
      min: [0, 'Experience years cannot be negative'],
      max: [70, 'Experience years cannot exceed 70'],
      default: 10
    },
    consultationFee: {
      type: Number,
      min: [0, 'Consultation fee cannot be negative'],
      max: [10000, 'Consultation fee cannot exceed 10000'],
      default: 40
    },
    copay: {
      type: String,
      trim: true,
      default: '$40 (Demo Copay)',
      maxlength: [50, 'Copay string cannot exceed 50 characters']
    },
    room: {
      type: String,
      trim: true,
      default: 'Main Clinic, Suite 100',
      maxlength: [100, 'Room location cannot exceed 100 characters']
    },
    profileImage: {
      type: String,
      trim: true,
      default: '/images/appointment_doctor.jpg',
      maxlength: [500, 'Profile image path cannot exceed 500 characters']
    },
    avatar: {
      type: String,
      trim: true,
      maxlength: [10, 'Avatar initials cannot exceed 10 characters']
    },
    availableDays: {
      type: [String],
      default: ['Monday', 'Wednesday', 'Friday']
    },
    availableTimeSlots: {
      type: [String],
      default: [
        '09:00 AM',
        '09:45 AM',
        '10:15 AM',
        '11:00 AM',
        '01:30 PM',
        '02:15 PM',
        '03:45 PM',
        '04:30 PM'
      ]
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
      default: 'Attending physician providing outpatient clinical consultations.'
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    isSampleData: {
      type: Boolean,
      default: true
    },
    disclaimer: {
      type: String,
      trim: true,
      default: 'Sample demo profile for academic presentation only. Not a real medical practitioner.'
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

// Virtual field to also expose `specialization` as alias for `specialty`
doctorSchema.virtual('specialization').get(function () {
  return this.specialty;
});

// Pre-save hook: auto-compute avatar initials if not provided
doctorSchema.pre('save', function () {
  if (!this.avatar && this.name) {
    const parts = this.name.replace(/^(Dr\.|Doctor)\s*/i, '').trim().split(/\s+/);
    if (parts.length >= 2) {
      this.avatar = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    } else if (parts.length === 1 && parts[0].length > 0) {
      this.avatar = parts[0].slice(0, 2).toUpperCase();
    }
  }
});

const Doctor = mongoose.model('Doctor', doctorSchema);

export default Doctor;
