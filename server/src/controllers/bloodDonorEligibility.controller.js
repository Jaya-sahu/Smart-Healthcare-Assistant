import mongoose from 'mongoose';
import BloodDonorEligibilityAssessment, {
  ELIGIBILITY_STATUSES
} from '../models/BloodDonorEligibilityAssessment.model.js';
import BloodDonorProfile from '../models/BloodDonorProfile.model.js';
import BloodDonorAppointment from '../models/BloodDonorAppointment.model.js';
import BloodDonorDoctor from '../models/BloodDonorDoctor.model.js';

/**
 * Format sanitized patient view of eligibility assessment
 * Omits internal clinical rationale, doctor license details, or sensitive screening details unless needed
 */
export const formatPatientScreeningResponse = (assessment) => ({
  id: assessment._id?.toString() || assessment.id,
  appointmentId: assessment.appointmentId?._id?.toString() || assessment.appointmentId?.toString() || assessment.appointmentId,
  eligibilityStatus: assessment.eligibilityStatus,
  deferralEndDate: assessment.deferralEndDate || null,
  assessmentDate: assessment.assessmentDate,
  finalizedAt: assessment.finalizedAt || null,
  createdAt: assessment.createdAt
});

/**
 * Format comprehensive clinical staff view of eligibility assessment
 */
export const formatStaffScreeningResponse = (assessment) => ({
  id: assessment._id?.toString() || assessment.id,
  donorId: assessment.donorId?._id?.toString() || assessment.donorId?.toString() || assessment.donorId,
  donorDetails: assessment.donorId && typeof assessment.donorId === 'object' && assessment.donorId._id ? {
    id: assessment.donorId._id.toString(),
    fullName: assessment.donorId.fullName,
    age: assessment.donorId.age,
    gender: assessment.donorId.gender,
    bloodGroup: assessment.donorId.bloodGroup,
    city: assessment.donorId.city,
    phone: assessment.donorId.phone || '',
    email: assessment.donorId.email || '',
    availabilityStatus: assessment.donorId.availabilityStatus,
    totalDonations: assessment.donorId.totalDonations ?? 0
  } : undefined,
  appointmentId: assessment.appointmentId?._id?.toString() || assessment.appointmentId?.toString() || assessment.appointmentId,
  appointmentDetails: assessment.appointmentId && typeof assessment.appointmentId === 'object' && assessment.appointmentId._id ? {
    id: assessment.appointmentId._id.toString(),
    appointmentDate: assessment.appointmentId.appointmentDate,
    appointmentTime: assessment.appointmentId.appointmentTime,
    city: assessment.appointmentId.city,
    status: assessment.appointmentId.status
  } : undefined,
  doctorId: assessment.doctorId?._id?.toString() || assessment.doctorId?.toString() || null,
  doctorName: assessment.doctorName || '',
  doctorLicenseNumber: assessment.doctorLicenseNumber || '',
  eligibilityStatus: assessment.eligibilityStatus,
  questionnaireResponses: assessment.questionnaireResponses || {},
  clinicalMeasurements: assessment.clinicalMeasurements || {},
  decisionRationale: assessment.decisionRationale || '',
  deferralStartDate: assessment.deferralStartDate || null,
  deferralEndDate: assessment.deferralEndDate || null,
  assessmentDate: assessment.assessmentDate,
  finalizedAt: assessment.finalizedAt || null,
  previousAssessmentId: assessment.previousAssessmentId?._id?.toString() || assessment.previousAssessmentId?.toString() || null,
  createdAt: assessment.createdAt,
  updatedAt: assessment.updatedAt
});

/**
 * @route   POST /api/blood-donor/screening
 * @desc    Patient submits pre-donation questionnaire for their appointment
 * @access  Private (Patient only)
 */
export const submitScreeningQuestionnaire = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Patient authentication required.'
      });
    }

    // 1. Locate donor profile belonging to authenticated user
    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No blood donor profile found for this patient account. Please register as a donor first.'
      });
    }

    const { appointmentId, questionnaireResponses, previousAssessmentId } = req.body;

    // 2. Validate appointmentId
    if (!appointmentId) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment ID is required.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    // 3. Verify appointment belongs to this donor profile
    const appointment = await BloodDonorAppointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    if (appointment.donorId.toString() !== donorProfile._id.toString()) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied. You do not own this appointment request.'
      });
    }

    // Server-side appointment status guard: reject Cancelled, Rejected, or Completed appointments
    const invalidStatuses = ['Cancelled', 'Rejected', 'Completed'];
    if (invalidStatuses.includes(appointment.status)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Cannot submit screening questionnaire for an appointment with status '${appointment.status}'.`
      });
    }

    // 4. Check if there is already a Pending assessment for this donor and appointment
    const existingPending = await BloodDonorEligibilityAssessment.findOne({
      donorId: donorProfile._id,
      appointmentId: appointment._id,
      eligibilityStatus: 'Pending'
    });

    if (existingPending) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A pending screening questionnaire already exists for this appointment.'
      });
    }

    // 5. Sanitize questionnaire inputs (do not allow status, doctorId, or decision fields from patient)
    const sanitizedResponses = {};
    if (questionnaireResponses && typeof questionnaireResponses === 'object') {
      if (typeof questionnaireResponses.hasChronicIllness === 'boolean') {
        sanitizedResponses.hasChronicIllness = questionnaireResponses.hasChronicIllness;
      }
      if (typeof questionnaireResponses.takingPrescriptionMedications === 'boolean') {
        sanitizedResponses.takingPrescriptionMedications = questionnaireResponses.takingPrescriptionMedications;
      }
      if (typeof questionnaireResponses.recentTravelHistory === 'boolean') {
        sanitizedResponses.recentTravelHistory = questionnaireResponses.recentTravelHistory;
      }
      if (typeof questionnaireResponses.recentTattoosOrPiercings === 'boolean') {
        sanitizedResponses.recentTattoosOrPiercings = questionnaireResponses.recentTattoosOrPiercings;
      }
      if (typeof questionnaireResponses.feelingWellToday === 'boolean') {
        sanitizedResponses.feelingWellToday = questionnaireResponses.feelingWellToday;
      }
      if (typeof questionnaireResponses.additionalDeclarationNotes === 'string') {
        sanitizedResponses.additionalDeclarationNotes = questionnaireResponses.additionalDeclarationNotes.trim().slice(0, 1000);
      }
    }

    // 6. Optional previousAssessmentId validation
    let validPrevId = null;
    if (previousAssessmentId) {
      if (mongoose.Types.ObjectId.isValid(previousAssessmentId)) {
        validPrevId = previousAssessmentId;
      }
    }

    // 7. Create assessment document
    const newAssessment = await BloodDonorEligibilityAssessment.create({
      donorId: donorProfile._id,
      appointmentId: appointment._id,
      eligibilityStatus: 'Pending',
      questionnaireResponses: sanitizedResponses,
      previousAssessmentId: validPrevId
    });

    return res.status(201).json({
      success: true,
      message: 'Screening questionnaire submitted successfully. Pending doctor evaluation.',
      screening: formatPatientScreeningResponse(newAssessment)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/screening/my-latest
 * @desc    Patient retrieves their own latest eligibility assessment (sanitized)
 * @access  Private (Patient only)
 */
export const getMyLatestScreening = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Patient authentication required.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found.'
      });
    }

    const latest = await BloodDonorEligibilityAssessment.findOne({ donorId: donorProfile._id })
      .sort({ createdAt: -1 });

    if (!latest) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No screening assessment records found.'
      });
    }

    return res.status(200).json({
      success: true,
      screening: formatPatientScreeningResponse(latest)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/screening/by-appointment/:appointmentId
 * @desc    Patient retrieves screening assessment history for a specific appointment (sanitized)
 * @access  Private (Patient only)
 */
export const getAppointmentScreeningHistory = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Patient authentication required.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found.'
      });
    }

    const { appointmentId } = req.params;

    if (!appointmentId) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Appointment ID is required.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid appointment ID format.'
      });
    }

    const appointment = await BloodDonorAppointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Appointment not found.'
      });
    }

    if (appointment.donorId.toString() !== donorProfile._id.toString()) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied. You do not own this appointment request.'
      });
    }

    const assessments = await BloodDonorEligibilityAssessment.find({
      donorId: donorProfile._id,
      appointmentId: appointment._id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: assessments.length,
      screenings: assessments.map(formatPatientScreeningResponse)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/screening
 * @desc    List screening submissions with filtering & pagination
 * @access  Private (Verified Doctor / Admin only)
 */
export const getAllScreeningSubmissions = async (req, res, next) => {
  try {
    const { status, donorId, appointmentId, page, limit } = req.query;

    const filter = {};

    if (status !== undefined && status !== null) {
      if (typeof status !== 'string' || !ELIGIBILITY_STATUSES.includes(status.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid status filter. Allowed values: ${ELIGIBILITY_STATUSES.join(', ')}.`
        });
      }
      filter.eligibilityStatus = status.trim();
    }

    if (donorId) {
      if (!mongoose.Types.ObjectId.isValid(donorId)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid donorId format.'
        });
      }
      filter.donorId = donorId;
    }

    if (appointmentId) {
      if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid appointmentId format.'
        });
      }
      filter.appointmentId = appointmentId;
    }

    let parsedPage = parseInt(page, 10);
    if (isNaN(parsedPage) || parsedPage < 1) parsedPage = 1;

    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) parsedLimit = 20;
    if (parsedLimit > 50) parsedLimit = 50;

    const skip = (parsedPage - 1) * parsedLimit;

    const total = await BloodDonorEligibilityAssessment.countDocuments(filter);

    const submissions = await BloodDonorEligibilityAssessment.find(filter)
      .populate('donorId', 'fullName age gender bloodGroup city phone email availabilityStatus totalDonations')
      .populate('appointmentId', 'appointmentDate appointmentTime city status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    const totalPages = total > 0 ? Math.ceil(total / parsedLimit) : 0;

    return res.status(200).json({
      success: true,
      submissions: submissions.map(formatStaffScreeningResponse),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/screening/:id
 * @desc    Retrieve detailed screening information for clinical review
 * @access  Private (Verified Doctor / Admin only)
 */
export const getScreeningDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid assessment ID format.'
      });
    }

    const assessment = await BloodDonorEligibilityAssessment.findById(id)
      .populate('donorId', 'fullName age gender bloodGroup city phone email availabilityStatus totalDonations')
      .populate('appointmentId', 'appointmentDate appointmentTime city status');

    if (!assessment) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Eligibility assessment record not found.'
      });
    }

    return res.status(200).json({
      success: true,
      screening: formatStaffScreeningResponse(assessment)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/blood-donor/manage/screening/:id/decision
 * @desc    Doctor signs off clinical eligibility decision and finalizes assessment atomically
 * @access  Private (Verified Doctor ONLY)
 */
export const submitEligibilityDecision = async (req, res, next) => {
  try {
    // 1. Role Check: Strictly Verified Doctor ONLY (reject admin and patient)
    if (req.user?.role !== 'doctor') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied. Only licensed attending doctors may evaluate and sign off clinical donor eligibility.'
      });
    }

    const doctorId = req.user.id;
    const doctorAccount = await BloodDonorDoctor.findById(doctorId);
    if (!doctorAccount || doctorAccount.verificationStatus !== 'Verified') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied. Doctor account is not verified for clinical practice.'
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid assessment ID format.'
      });
    }

    const {
      eligibilityStatus,
      decisionRationale,
      deferralStartDate,
      deferralEndDate,
      clinicalMeasurements
    } = req.body;

    // 2. Validate eligibilityStatus (must be a terminal decision, cannot re-set to Pending)
    const allowedDecisions = ['Eligible', 'Temporarily Deferred', 'Permanently Ineligible'];
    if (!eligibilityStatus || !allowedDecisions.includes(eligibilityStatus)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Invalid eligibility status. Allowed decisions: ${allowedDecisions.join(', ')}.`
      });
    }

    // 3. Validate decisionRationale (mandatory clinical explanation)
    if (!decisionRationale || typeof decisionRationale !== 'string' || decisionRationale.trim().length < 5) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'A clinical decision rationale is mandatory (minimum 5 characters).'
      });
    }

    if (decisionRationale.trim().length > 1000) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Decision rationale cannot exceed 1000 characters.'
      });
    }

    // 4. Validate Temporary Deferral dates if applicable
    let validStartDate = null;
    let validEndDate = null;
    if (eligibilityStatus === 'Temporarily Deferred') {
      if (!deferralEndDate || typeof deferralEndDate !== 'string' || !deferralEndDate.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Deferral end date is mandatory for a Temporarily Deferred decision.'
        });
      }

      validEndDate = deferralEndDate.trim();
      validStartDate = deferralStartDate && typeof deferralStartDate === 'string' && deferralStartDate.trim()
        ? deferralStartDate.trim()
        : new Date().toISOString().split('T')[0];

      const startTimestamp = new Date(validStartDate).getTime();
      const endTimestamp = new Date(validEndDate).getTime();

      if (isNaN(startTimestamp) || isNaN(endTimestamp)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Deferral dates must be valid ISO date strings (YYYY-MM-DD).'
        });
      }

      if (endTimestamp <= startTimestamp) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Deferral end date must be after deferral start date.'
        });
      }
    }

    // 5. Sanitize clinicalMeasurements (optional)
    const sanitizedMeasurements = {};
    if (clinicalMeasurements && typeof clinicalMeasurements === 'object') {
      if (typeof clinicalMeasurements.hemoglobinGdl === 'number') {
        sanitizedMeasurements.hemoglobinGdl = clinicalMeasurements.hemoglobinGdl;
      }
      if (typeof clinicalMeasurements.weightKg === 'number') {
        sanitizedMeasurements.weightKg = clinicalMeasurements.weightKg;
      }
      if (typeof clinicalMeasurements.systolicBp === 'number') {
        sanitizedMeasurements.systolicBp = clinicalMeasurements.systolicBp;
      }
      if (typeof clinicalMeasurements.diastolicBp === 'number') {
        sanitizedMeasurements.diastolicBp = clinicalMeasurements.diastolicBp;
      }
      if (typeof clinicalMeasurements.pulseBpm === 'number') {
        sanitizedMeasurements.pulseBpm = clinicalMeasurements.pulseBpm;
      }
      if (typeof clinicalMeasurements.temperatureCelsius === 'number') {
        sanitizedMeasurements.temperatureCelsius = clinicalMeasurements.temperatureCelsius;
      }
    }

    // 6. Locate assessment and verify it is still in Pending status
    const existing = await BloodDonorEligibilityAssessment.findById(id);
    if (!existing) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Eligibility assessment record not found.'
      });
    }

    if (existing.eligibilityStatus !== 'Pending' || existing.finalizedAt !== null) {
      return res.status(409).json({
        error: 'Conflict',
        message: `Cannot modify assessment: Record has already been finalized with status '${existing.eligibilityStatus}' and is immutable.`
      });
    }

    // 7. Atomic Conditional Update: Only update if status is still 'Pending' and finalizedAt is null
    const finalizedTimestamp = new Date();
    const updated = await BloodDonorEligibilityAssessment.findOneAndUpdate(
      { _id: id, eligibilityStatus: 'Pending', finalizedAt: null },
      {
        $set: {
          eligibilityStatus,
          decisionRationale: decisionRationale.trim(),
          doctorId: doctorAccount._id,
          doctorName: doctorAccount.fullName,
          doctorLicenseNumber: doctorAccount.licenseNumber || '',
          deferralStartDate: validStartDate,
          deferralEndDate: validEndDate,
          clinicalMeasurements: sanitizedMeasurements,
          finalizedAt: finalizedTimestamp
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Assessment was finalized concurrently by another doctor or is no longer Pending.'
      });
    }

    return res.status(200).json({
      success: true,
      message: `Eligibility assessment finalized with status '${eligibilityStatus}'.`,
      screening: formatStaffScreeningResponse(updated)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/manage/donors/:donorId/screening-history
 * @desc    Retrieve chronological assessment history for a specific donor
 * @access  Private (Verified Doctor / Admin only)
 */
export const getDonorScreeningHistory = async (req, res, next) => {
  try {
    const { donorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(donorId)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid donor ID format.'
      });
    }

    const history = await BloodDonorEligibilityAssessment.find({ donorId })
      .populate('appointmentId', 'appointmentDate appointmentTime city status')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: history.length,
      history: history.map(formatStaffScreeningResponse)
    });
  } catch (error) {
    next(error);
  }
};
