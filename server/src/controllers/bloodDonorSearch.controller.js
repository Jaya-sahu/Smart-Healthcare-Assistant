import BloodDonorProfile, {
  VALID_BLOOD_GROUPS,
  DONOR_AVAILABILITY_STATUSES
} from '../models/BloodDonorProfile.model.js';

/**
 * Safely escape characters that have special meaning in regular expressions
 * to prevent ReDoS or unauthorized regex expansion.
 */
const escapeRegex = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Public-safe response formatter for voluntary blood donor search results.
 * Strictly excludes private attributes (userId, phone, email, address, totalDonations).
 */
export const formatPublicDonorResponse = (donor) => ({
  id: donor._id?.toString() || donor.id,
  fullName: donor.fullName,
  bloodGroup: donor.bloodGroup,
  city: donor.city,
  state: donor.state || '',
  availabilityStatus: donor.availabilityStatus || 'Available',
  lastDonationDate: donor.lastDonationDate || null
});

/**
 * @route   GET /api/blood-donor/search
 * @desc    Search voluntary blood donors with filters (bloodGroup, city, availabilityStatus, pagination)
 * @access  Private (Patient only)
 */
export const searchDonors = async (req, res, next) => {
  try {
    const { bloodGroup, city, availabilityStatus, page, limit } = req.query;

    const filter = {};

    // 1. Validate & apply availabilityStatus filter (defaults to 'Available')
    if (availabilityStatus !== undefined && availabilityStatus !== null) {
      if (typeof availabilityStatus !== 'string' || !DONOR_AVAILABILITY_STATUSES.includes(availabilityStatus.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid availability status specified. Allowed values: ${DONOR_AVAILABILITY_STATUSES.join(', ')}.`
        });
      }
      filter.availabilityStatus = availabilityStatus.trim();
    } else {
      // By default, only expose Available donors to patients
      filter.availabilityStatus = 'Available';
    }

    // 2. Validate & apply bloodGroup filter (exact match against schema values)
    if (bloodGroup !== undefined && bloodGroup !== null) {
      if (typeof bloodGroup !== 'string' || !VALID_BLOOD_GROUPS.includes(bloodGroup.trim())) {
        return res.status(400).json({
          error: 'Validation Error',
          message: `Invalid blood group specified. Allowed values: ${VALID_BLOOD_GROUPS.join(', ')}.`
        });
      }
      filter.bloodGroup = bloodGroup.trim();
    }

    // 3. Validate & apply city filter (case-insensitive with regex escaping)
    if (city !== undefined && city !== null) {
      if (typeof city !== 'string' || !city.trim()) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'City search term must be a non-empty string.'
        });
      }
      const safeCityPattern = escapeRegex(city.trim());
      filter.city = { $regex: new RegExp(safeCityPattern, 'i') };
    }

    // 4. Validate & compute pagination parameters
    let parsedPage = parseInt(page, 10);
    if (isNaN(parsedPage) || parsedPage < 1) {
      parsedPage = 1;
    }

    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) {
      parsedLimit = 10;
    }
    // Enforce maximum results limit of 50 per page
    if (parsedLimit > 50) {
      parsedLimit = 50;
    }

    const skip = (parsedPage - 1) * parsedLimit;

    // 5. Query execution with strict field projection and pagination
    const total = await BloodDonorProfile.countDocuments(filter);

    const donors = await BloodDonorProfile.find(filter)
      .select('_id fullName bloodGroup city state availabilityStatus lastDonationDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    const totalPages = total > 0 ? Math.ceil(total / parsedLimit) : 0;

    return res.status(200).json({
      success: true,
      donors: donors.map(formatPublicDonorResponse),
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
