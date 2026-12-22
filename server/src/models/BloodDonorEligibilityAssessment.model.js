import mongoose from 'mongoose';

/**
 * Valid clinical eligibility assessment statuses
 */
export const ELIGIBILITY_STATUSES = [
  'Pending',
  'Eligible',
  'Temporarily Deferred',
  'Permanently Ineligible'
];

/**
 * Sub-schema for donor self-reported pre-screening questionnaire
 */
const questionnaireResponsesSchema = new mongoose.Schema(
  {
    hasChronicIllness: { type: Boolean, default: null },
    takingPrescriptionMedications: { type: Boolean, default: null },
    recentTravelHistory: { type: Boolean, default: null },
    recentTattoosOrPiercings: { type: Boolean, default: null },
    feelingWellToday: { type: Boolean, default: null },
    additionalDeclarationNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Additional notes cannot exceed 1000 characters']
    }
  },
  { _id: false }
);

/**
 * Sub-schema for clinical physiological measurements recorded during in-person screening
 */
const clinicalMeasurementsSchema = new mongoose.Schema(
  {
    hemoglobinGdl: { type: Number, default: null },
    weightKg: { type: Number, default: null },
    systolicBp: { type: Number, default: null },
    diastolicBp: { type: Number, default: null },
    pulseBpm: { type: Number, default: null },
    temperatureCelsius: { type: Number, default: null }
  },
  { _id: false }
);

/**
 * BloodDonorEligibilityAssessment Mongoose Model
 * Stores medical screening questionnaire responses, clinical measurements,
 * and immutable physician eligibility decisions.
 */
const bloodDonorEligibilityAssessmentSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonorProfile',
      required: [true, 'Donor profile reference is required'],
      index: true
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonorAppointment',
      required: [true, 'Appointment reference is required'],
      index: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonorDoctor',
      default: null,
      index: true
    },
    doctorName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Doctor name cannot exceed 100 characters']
    },
    doctorLicenseNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: [50, 'Doctor license cannot exceed 50 characters']
    },
    eligibilityStatus: {
      type: String,
      enum: {
        values: ELIGIBILITY_STATUSES,
        message: '{VALUE} is not a valid eligibility status'
      },
      default: 'Pending',
      index: true
    },
    questionnaireResponses: {
      type: questionnaireResponsesSchema,
      default: () => ({})
    },
    clinicalMeasurements: {
      type: clinicalMeasurementsSchema,
      default: () => ({})
    },
    decisionRationale: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Decision rationale cannot exceed 1000 characters']
    },
    deferralStartDate: {
      type: String,
      trim: true,
      default: null
    },
    deferralEndDate: {
      type: String,
      trim: true,
      default: null
    },
    assessmentDate: {
      type: Date,
      default: Date.now,
      index: true
    },
    finalizedAt: {
      type: Date,
      default: null,
      index: true
    },
    previousAssessmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonorEligibilityAssessment',
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual alias: map `id` to `_id` string
bloodDonorEligibilityAssessmentSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Compound indexes for optimal queries and triage
bloodDonorEligibilityAssessmentSchema.index({ donorId: 1, createdAt: -1 });
bloodDonorEligibilityAssessmentSchema.index({ appointmentId: 1, createdAt: -1 });
bloodDonorEligibilityAssessmentSchema.index({ eligibilityStatus: 1, createdAt: -1 });

const BloodDonorEligibilityAssessment =
  mongoose.models.BloodDonorEligibilityAssessment ||
  mongoose.model('BloodDonorEligibilityAssessment', bloodDonorEligibilityAssessmentSchema);

export default BloodDonorEligibilityAssessment;
