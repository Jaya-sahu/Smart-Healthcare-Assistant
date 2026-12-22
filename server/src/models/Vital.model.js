import mongoose from 'mongoose';

/**
 * Vital Mongoose Model
 * Stores patient-specific physiological measurements linked to the authenticated user.
 */
const vitalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    // Blood Pressure (mmHg)
    bloodPressure: {
      systolic: {
        type: Number,
        min: [40, 'Systolic blood pressure must be at least 40 mmHg'],
        max: [300, 'Systolic blood pressure cannot exceed 300 mmHg']
      },
      diastolic: {
        type: Number,
        min: [30, 'Diastolic blood pressure must be at least 30 mmHg'],
        max: [200, 'Diastolic blood pressure cannot exceed 200 mmHg']
      }
    },
    // Heart Rate (bpm)
    heartRate: {
      type: Number,
      min: [20, 'Heart rate must be at least 20 bpm'],
      max: [300, 'Heart rate cannot exceed 300 bpm']
    },
    // Blood Oxygen Saturation SpO2 (%)
    spO2: {
      type: Number,
      min: [50, 'SpO2 must be at least 50%'],
      max: [100, 'SpO2 cannot exceed 100%']
    },
    // Body Temperature (°F)
    bodyTemperature: {
      type: Number,
      min: [85, 'Body temperature must be at least 85 °F'],
      max: [115, 'Body temperature cannot exceed 115 °F']
    },
    // Body Mass Index (BMI)
    bmi: {
      type: Number,
      min: [10, 'BMI must be at least 10'],
      max: [80, 'BMI cannot exceed 80']
    },
    // Blood Glucose (mg/dL)
    bloodGlucose: {
      type: Number,
      min: [20, 'Blood glucose must be at least 20 mg/dL'],
      max: [1000, 'Blood glucose cannot exceed 1000 mg/dL']
    },
    // Optional clinical notes or contextual details (e.g., fasting, resting, exercise)
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters']
    },
    // Provenance of measurement: Patient Reported or Clinical Staff
    source: {
      type: String,
      trim: true,
      default: 'Patient Reported',
      maxlength: [100, 'Source cannot exceed 100 characters']
    },
    // Date and time when the measurement was taken
    measuredAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Compound index to quickly fetch patient's vital history ordered chronologically
vitalSchema.index({ userId: 1, measuredAt: -1 });

// Ensure at least one measurement is provided and that blood pressure includes both systolic and diastolic if provided
vitalSchema.pre('validate', function () {
  const bp = this.bloodPressure;
  const hasBP = bp && (bp.systolic != null || bp.diastolic != null);
  const hasHR = this.heartRate != null;
  const hasSpO2 = this.spO2 != null;
  const hasTemp = this.bodyTemperature != null;
  const hasBMI = this.bmi != null;
  const hasGlucose = this.bloodGlucose != null;

  if (!hasBP && !hasHR && !hasSpO2 && !hasTemp && !hasBMI && !hasGlucose) {
    this.invalidate('measurements', 'At least one vital measurement must be provided.');
  }

  if (hasBP) {
    if (bp.systolic == null || bp.diastolic == null) {
      this.invalidate('bloodPressure', 'Both systolic and diastolic values are required for blood pressure.');
    }
  }
});

const Vital = mongoose.model('Vital', vitalSchema);

export default Vital;
