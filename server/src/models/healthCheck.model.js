import mongoose from 'mongoose';

/**
 * HealthCheck Model
 * Minimal non-sensitive schema for verifying Mongoose model registration and database functionality in Phase 2.
 * Does not contain or handle patient data.
 */
const healthCheckSchema = new mongoose.Schema(
  {
    checkName: {
      type: String,
      required: true,
      default: 'system-diagnostic'
    },
    status: {
      type: String,
      required: true,
      default: 'operational'
    },
    details: {
      type: String,
      default: 'Smart-Hospital Phase 2 Mongoose verification model'
    }
  },
  {
    timestamps: true
  }
);

const HealthCheck = mongoose.model('HealthCheck', healthCheckSchema);

export default HealthCheck;
