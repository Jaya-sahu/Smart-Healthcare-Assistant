import User from '../models/user.model.js';
import BloodDonorProfile, {
  VALID_BLOOD_GROUPS,
  DONOR_AVAILABILITY_STATUSES
} from '../models/BloodDonorProfile.model.js';

/**
 * Format clean, safe donor profile response
 */
export const formatDonorProfileResponse = (profile) => ({
  id: profile._id?.toString() || profile.id,
  userId: profile.userId?._id?.toString() || profile.userId?.toString() || profile.userId,
  fullName: profile.fullName,
  age: profile.age,
  gender: profile.gender,
  bloodGroup: profile.bloodGroup,
  phone: profile.phone,
  email: profile.email,
  address: profile.address,
  city: profile.city,
  state: profile.state || '',
  zipCode: profile.zipCode || '',
  lastDonationDate: profile.lastDonationDate || null,
  totalDonations: profile.totalDonations ?? 0,
  availabilityStatus: profile.availabilityStatus || 'Available',
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt
});

/**
 * Helper to validate email format
 */
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/**
 * @route   POST /api/blood-donor/profile
 * @desc    Create a voluntary blood donor profile for the authenticated Patient
 * @access  Private (Patient only)
 */
export const createDonorProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    // Verify patient user exists in the database
    const patientUser = await User.findById(userId);
    if (!patientUser) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Patient account not found.'
      });
    }

    // Check if a donor profile already exists for this patient
    const existingProfile = await BloodDonorProfile.findOne({ userId });
    if (existingProfile) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A blood donor profile already exists for this patient account.'
      });
    }

    const {
      fullName,
      age,
      gender,
      bloodGroup,
      phone,
      email,
      address,
      city,
      state,
      zipCode,
      availabilityStatus,
      lastDonationDate
    } = req.body;

    // Validate required fields
    if (!fullName || !fullName.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Full name is required.'
      });
    }

    const parsedAge = Number(age);
    if (isNaN(parsedAge) || parsedAge < 18 || parsedAge > 65) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Donor must be between 18 and 65 years of age.'
      });
    }

    if (!gender || !['Male', 'Female', 'Other'].includes(gender)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Valid gender (Male, Female, or Other) is required.'
      });
    }

    if (!bloodGroup || !VALID_BLOOD_GROUPS.includes(bloodGroup.trim())) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Valid blood group is required. Allowed values: ${VALID_BLOOD_GROUPS.join(', ')}.`
      });
    }

    if (!phone || !phone.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Phone number is required.'
      });
    }

    if (!email || !isValidEmail(email.trim())) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'A valid email address is required.'
      });
    }

    if (!address || !address.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Address is required.'
      });
    }

    if (!city || !city.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'City is required.'
      });
    }

    if (availabilityStatus && !DONOR_AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: `Invalid availability status. Allowed values: ${DONOR_AVAILABILITY_STATUSES.join(', ')}.`
      });
    }

    // Create donor profile linked strictly to req.user.id
    const donorProfile = await BloodDonorProfile.create({
      userId,
      fullName: fullName.trim(),
      age: parsedAge,
      gender,
      bloodGroup: bloodGroup.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      address: address.trim(),
      city: city.trim(),
      state: state ? state.trim() : '',
      zipCode: zipCode ? zipCode.trim() : '',
      availabilityStatus: availabilityStatus || 'Available',
      lastDonationDate: lastDonationDate || null,
      totalDonations: 0 // System-managed: initial voluntary donor starts at 0
    });

    return res.status(201).json({
      message: 'Blood donor profile created successfully.',
      profile: formatDonorProfileResponse(donorProfile)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A blood donor profile already exists for this patient account.'
      });
    }
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/profile/me
 * @desc    Retrieve the authenticated Patient's voluntary blood donor profile
 * @access  Private (Patient only)
 */
export const getMyDonorProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found for this patient account.'
      });
    }

    return res.status(200).json({
      profile: formatDonorProfileResponse(donorProfile)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/blood-donor/profile/me
 * @desc    Update permitted profile fields for the authenticated Patient
 * @access  Private (Patient only)
 */
export const updateMyDonorProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No patient user ID found.'
      });
    }

    const donorProfile = await BloodDonorProfile.findOne({ userId });
    if (!donorProfile) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Blood donor profile not found for this patient account.'
      });
    }

    // Whitelist permitted update fields only
    const {
      fullName,
      age,
      gender,
      bloodGroup,
      phone,
      email,
      address,
      city,
      state,
      zipCode,
      availabilityStatus,
      lastDonationDate
    } = req.body;

    if (fullName !== undefined) {
      if (!fullName || !fullName.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Full name cannot be empty.'
        });
      }
      donorProfile.fullName = fullName.trim();
    }

    if (age !== undefined) {
      const parsedAge = Number(age);
      if (isNaN(parsedAge) || parsedAge < 18 || parsedAge > 65) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Donor must be between 18 and 65 years of age.'
        });
      }
      donorProfile.age = parsedAge;
    }

    if (gender !== undefined) {
      if (!['Male', 'Female', 'Other'].includes(gender)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Valid gender (Male, Female, or Other) is required.'
        });
      }
      donorProfile.gender = gender;
    }

    if (bloodGroup !== undefined) {
      if (!VALID_BLOOD_GROUPS.includes(bloodGroup.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Valid blood group is required. Allowed values: ${VALID_BLOOD_GROUPS.join(', ')}.`
        });
      }
      donorProfile.bloodGroup = bloodGroup.trim();
    }

    if (phone !== undefined) {
      if (!phone || !phone.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Phone number cannot be empty.'
        });
      }
      donorProfile.phone = phone.trim();
    }

    if (email !== undefined) {
      if (!email || !isValidEmail(email.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'A valid email address is required.'
        });
      }
      donorProfile.email = email.trim().toLowerCase();
    }

    if (address !== undefined) {
      if (!address || !address.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Address cannot be empty.'
        });
      }
      donorProfile.address = address.trim();
    }

    if (city !== undefined) {
      if (!city || !city.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'City cannot be empty.'
        });
      }
      donorProfile.city = city.trim();
    }

    if (state !== undefined) {
      donorProfile.state = state ? state.trim() : '';
    }

    if (zipCode !== undefined) {
      donorProfile.zipCode = zipCode ? zipCode.trim() : '';
    }

    if (availabilityStatus !== undefined) {
      if (!DONOR_AVAILABILITY_STATUSES.includes(availabilityStatus)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid availability status. Allowed values: ${DONOR_AVAILABILITY_STATUSES.join(', ')}.`
        });
      }
      donorProfile.availabilityStatus = availabilityStatus;
    }

    if (lastDonationDate !== undefined) {
      donorProfile.lastDonationDate = lastDonationDate;
    }

    // Save updated document (userId and totalDonations remain strictly protected)
    await donorProfile.save();

    return res.status(200).json({
      message: 'Blood donor profile updated successfully.',
      profile: formatDonorProfileResponse(donorProfile)
    });
  } catch (error) {
    next(error);
  }
};
