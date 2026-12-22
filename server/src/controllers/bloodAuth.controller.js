import jwt from 'jsonwebtoken';
import BloodDonorDoctor from '../models/BloodDonorDoctor.model.js';
import Admin from '../models/Admin.model.js';

/**
 * Sign JWT for Blood Donor Doctor or Admin
 */
const signBloodToken = (id, role) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is not defined in server environment variables.');
  }
  return jwt.sign({ id, role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  });
};

/**
 * Helper to safely format Doctor response
 */
export const formatDoctorResponse = (doctor) => ({
  id: doctor._id?.toString() || doctor.id,
  fullName: doctor.fullName,
  email: doctor.email,
  phone: doctor.phone || '',
  specialization: doctor.specialization,
  qualification: doctor.qualification || '',
  licenseNumber: doctor.licenseNumber,
  verificationStatus: doctor.verificationStatus,
  verifiedBy: doctor.verifiedBy || '',
  verifiedAt: doctor.verifiedAt || null,
  role: 'doctor',
  createdAt: doctor.createdAt,
  updatedAt: doctor.updatedAt
});

/**
 * Helper to safely format Admin response
 */
export const formatAdminResponse = (admin) => ({
  id: admin._id?.toString() || admin.id,
  name: admin.name,
  email: admin.email,
  role: 'admin',
  department: admin.department || 'Hospital Administration',
  isActive: admin.isActive,
  createdAt: admin.createdAt,
  updatedAt: admin.updatedAt
});

/**
 * @route   POST /api/blood-donor/auth/doctor/login
 * @desc    Authenticate Blood Donor Doctor and issue doctor JWT
 * @access  Public (Rate limited)
 */
export const doctorLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Email and password are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Query doctor with password hash
    const doctor = await BloodDonorDoctor.findOne({ email: normalizedEmail }).select('+password');
    if (!doctor) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.'
      });
    }

    // Verify bcrypt password
    const isMatch = await doctor.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.'
      });
    }

    // Verify credential status: Only 'Verified' doctors may log in
    if (doctor.verificationStatus === 'Pending') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Your doctor account is pending medical board verification.'
      });
    }

    if (doctor.verificationStatus === 'Rejected') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Your doctor account application has been declined.'
      });
    }

    if (doctor.verificationStatus !== 'Verified') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Doctor account is not verified.'
      });
    }

    // Generate JWT with explicit doctor role
    const token = signBloodToken(doctor._id.toString(), 'doctor');

    return res.status(200).json({
      message: 'Doctor login successful.',
      token,
      user: formatDoctorResponse(doctor)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/blood-donor/auth/admin/login
 * @desc    Authenticate Blood Donor Admin and issue admin JWT
 * @access  Public (Rate limited)
 */
export const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Email and password are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Query admin with password hash
    const admin = await Admin.findOne({ email: normalizedEmail }).select('+password');
    if (!admin) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.'
      });
    }

    // Verify bcrypt password
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.'
      });
    }

    // Check if admin account is active
    if (!admin.isActive) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Admin account is deactivated.'
      });
    }

    // Generate JWT with explicit admin role
    const token = signBloodToken(admin._id.toString(), 'admin');

    return res.status(200).json({
      message: 'Admin login successful.',
      token,
      user: formatAdminResponse(admin)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/blood-donor/auth/me
 * @desc    Retrieve verified profile for authenticated Doctor or Admin
 * @access  Private (Protected by requireBloodDonorAuth)
 */
export const getBloodAuthSession = async (req, res, next) => {
  try {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No active session found.'
      });
    }

    if (req.user.role === 'doctor') {
      const doctor = await BloodDonorDoctor.findById(req.user.id);
      if (!doctor) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Doctor profile not found.'
        });
      }
      if (doctor.verificationStatus !== 'Verified') {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Doctor account is no longer verified.'
        });
      }
      return res.status(200).json({
        role: 'doctor',
        user: formatDoctorResponse(doctor)
      });
    }

    if (req.user.role === 'admin') {
      const admin = await Admin.findById(req.user.id);
      if (!admin) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Admin profile not found.'
        });
      }
      if (!admin.isActive) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Admin account has been deactivated.'
        });
      }
      return res.status(200).json({
        role: 'admin',
        user: formatAdminResponse(admin)
      });
    }

    return res.status(403).json({
      error: 'Forbidden',
      message: 'Unrecognized user role session.'
    });
  } catch (error) {
    next(error);
  }
};
