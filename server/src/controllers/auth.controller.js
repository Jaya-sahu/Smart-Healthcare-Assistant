import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

// Helper to sign JWTs
const signToken = (id) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is not defined in server environment variables.');
  }
  return jwt.sign({ id }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  });
};

// Helper to validate email format
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Helper to format safe permitted user response including profile fields
export const formatUserResponse = (user) => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  dateOfBirth: user.dateOfBirth || '',
  gender: user.gender || '',
  bloodGroup: user.bloodGroup || '',
  address: user.address || '',
  city: user.city || '',
  state: user.state || '',
  zipCode: user.zipCode || '',
  emergencyContact: {
    name: user.emergencyContact?.name || '',
    relationship: user.emergencyContact?.relationship || '',
    phone: user.emergencyContact?.phone || ''
  },
  primaryPhysician: user.primaryPhysician || '',
  knownAllergies: Array.isArray(user.knownAllergies) ? user.knownAllergies : [],
  chronicConditions: Array.isArray(user.chronicConditions) ? user.chronicConditions : [],
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user account
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, dateOfBirth, dob } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Name, email, and password are all required.'
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Name must be at least 2 characters long.'
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Please provide a valid email address.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Password must be at least 8 characters long.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check for duplicate registration
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email address already exists.'
      });
    }

    // Optional profile fields on registration
    const birthDate = dateOfBirth || dob;
    const phoneVal = typeof phone === 'string' ? phone.trim() : '';
    const dobVal = typeof birthDate === 'string' ? birthDate.trim() : '';

    // Create user (password is hashed automatically by pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phoneVal,
      dateOfBirth: dobVal
    });

    const token = signToken(user._id);

    return res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and return JWT
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Email and password are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Explicitly select password hash for authentication
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.'
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Retrieve profile for currently authenticated user
 * @access  Private (Protected by requireAuth)
 */
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User profile not found.'
      });
    }

    return res.status(200).json({
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/auth/profile
 * @desc    Update authenticated user's patient profile data
 * @access  Private (Protected by requireAuth)
 */
export const updateProfile = async (req, res, next) => {
  try {
    // 1. Strictly forbid tampering with security/auth fields
    if (
      req.body.email !== undefined ||
      req.body.password !== undefined ||
      req.body.role !== undefined ||
      req.body._id !== undefined ||
      req.body.id !== undefined
    ) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Modifying email, password, role, or ID is not permitted via profile update.'
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found.'
      });
    }

    const {
      phone,
      dateOfBirth,
      gender,
      bloodGroup,
      address,
      city,
      state,
      zipCode,
      emergencyContact,
      primaryPhysician,
      knownAllergies,
      chronicConditions
    } = req.body;

    // Validate string fields if provided
    const stringFields = { phone, dateOfBirth, gender, bloodGroup, address, city, state, zipCode, primaryPhysician };
    for (const [key, val] of Object.entries(stringFields)) {
      if (val !== undefined && val !== null) {
        if (typeof val !== 'string') {
          return res.status(400).json({
            error: 'Validation Error',
            message: `Field "${key}" must be a string.`
          });
        }
      }
    }

    // Validate emergencyContact if provided
    if (emergencyContact !== undefined && emergencyContact !== null) {
      if (typeof emergencyContact !== 'object' || Array.isArray(emergencyContact)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Field "emergencyContact" must be an object.'
        });
      }

      if (
        emergencyContact.name !== undefined &&
        emergencyContact.name !== null &&
        typeof emergencyContact.name !== 'string'
      ) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'emergencyContact.name must be a string.'
        });
      }
      if (
        emergencyContact.relationship !== undefined &&
        emergencyContact.relationship !== null &&
        typeof emergencyContact.relationship !== 'string'
      ) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'emergencyContact.relationship must be a string.'
        });
      }
      if (
        emergencyContact.phone !== undefined &&
        emergencyContact.phone !== null &&
        typeof emergencyContact.phone !== 'string'
      ) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'emergencyContact.phone must be a string.'
        });
      }
    }

    // Validate knownAllergies if provided
    if (knownAllergies !== undefined && knownAllergies !== null) {
      if (!Array.isArray(knownAllergies)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Field "knownAllergies" must be an array of strings.'
        });
      }
      if (!knownAllergies.every((item) => typeof item === 'string')) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Each item in "knownAllergies" must be a string.'
        });
      }
    }

    // Validate chronicConditions if provided
    if (chronicConditions !== undefined && chronicConditions !== null) {
      if (!Array.isArray(chronicConditions)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Field "chronicConditions" must be an array of strings.'
        });
      }
      if (!chronicConditions.every((item) => typeof item === 'string')) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Each item in "chronicConditions" must be a string.'
        });
      }
    }

    // Apply sanitized updates
    if (phone !== undefined) user.phone = phone.trim();
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth.trim();
    if (gender !== undefined) user.gender = gender.trim();
    if (bloodGroup !== undefined) user.bloodGroup = bloodGroup.trim();
    if (address !== undefined) user.address = address.trim();
    if (city !== undefined) user.city = city.trim();
    if (state !== undefined) user.state = state.trim();
    if (zipCode !== undefined) user.zipCode = zipCode.trim();
    if (primaryPhysician !== undefined) user.primaryPhysician = primaryPhysician.trim();

    if (emergencyContact !== undefined && emergencyContact !== null) {
      user.emergencyContact = {
        name: emergencyContact.name !== undefined ? emergencyContact.name.trim() : (user.emergencyContact?.name || ''),
        relationship: emergencyContact.relationship !== undefined ? emergencyContact.relationship.trim() : (user.emergencyContact?.relationship || ''),
        phone: emergencyContact.phone !== undefined ? emergencyContact.phone.trim() : (user.emergencyContact?.phone || '')
      };
    }

    if (knownAllergies !== undefined && knownAllergies !== null) {
      user.knownAllergies = knownAllergies.map((a) => a.trim()).filter(Boolean);
    }

    if (chronicConditions !== undefined && chronicConditions !== null) {
      user.chronicConditions = chronicConditions.map((c) => c.trim()).filter(Boolean);
    }

    await user.save();

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change password for authenticated user
 * @access  Private (Protected by requireAuth)
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Both current password and new password are required.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'New password must contain at least 8 characters.'
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'New password must be different from current password.'
      });
    }

    // Retrieve user with password hash
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found.'
      });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Current password is incorrect.'
      });
    }

    // Update password (pre-save hook will hash it)
    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      message: 'Password changed successfully.'
    });
  } catch (error) {
    next(error);
  }
};
