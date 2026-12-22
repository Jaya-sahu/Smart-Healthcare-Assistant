import jwt from 'jsonwebtoken';
import BloodDonorDoctor from '../models/BloodDonorDoctor.model.js';
import Admin from '../models/Admin.model.js';

/**
 * Dedicated Blood Donor Authentication Middleware
 * Validates JWT Bearer tokens issued specifically for clinical Doctors and Admins.
 * Ensures patients or untrusted tokens cannot gain doctor/admin authority.
 */
export const requireBloodDonorAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access denied. No Bearer token provided in Authorization header.'
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access denied. No Bearer token provided in Authorization header.'
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    console.error('[BloodAuth Error] JWT_SECRET is not configured in server environment.');
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication service configuration error.'
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication token has expired. Please log in again.'
      });
    }

    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid authentication token.'
    });
  }

  // Validate that token contains both id and an authorized role
  if (!decoded || !decoded.id || !decoded.role) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Access denied. Token does not possess authorized doctor or admin authority.'
    });
  }

  const { id, role } = decoded;

  // Dedicated middleware supports ONLY 'doctor' and 'admin' roles
  if (role !== 'doctor' && role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Access denied. Patient credentials cannot be used for clinical or admin authorization.'
    });
  }

  try {
    if (role === 'doctor') {
      const doctor = await BloodDonorDoctor.findById(id);
      if (!doctor) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Doctor account no longer exists.'
        });
      }

      if (doctor.verificationStatus !== 'Verified') {
        return res.status(403).json({
          error: 'Forbidden',
          message: `Doctor account is not verified (status: ${doctor.verificationStatus}).`
        });
      }

      req.user = {
        id: doctor._id.toString(),
        _id: doctor._id.toString(),
        role: 'doctor',
        account: doctor
      };
      return next();
    }

    if (role === 'admin') {
      const admin = await Admin.findById(id);
      if (!admin) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Admin account no longer exists.'
        });
      }

      if (!admin.isActive) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Admin account has been deactivated.'
        });
      }

      req.user = {
        id: admin._id.toString(),
        _id: admin._id.toString(),
        role: 'admin',
        account: admin
      };
      return next();
    }
  } catch (dbError) {
    return next(dbError);
  }
};

export default requireBloodDonorAuth;
