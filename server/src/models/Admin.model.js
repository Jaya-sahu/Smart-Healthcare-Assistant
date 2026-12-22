import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * Admin Mongoose Model
 * Manages administrator credentials and access control for the Blood Donor and Hospital systems.
 */
const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Admin name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Admin email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid admin email address'],
      index: true
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false // Exclude password hash from standard queries
    },
    role: {
      type: String,
      enum: {
        values: ['admin'],
        message: '{VALUE} is not a valid admin role'
      },
      default: 'admin'
    },
    department: {
      type: String,
      trim: true,
      default: 'Hospital Administration',
      maxlength: [100, 'Department cannot exceed 100 characters']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.password;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.password;
        return ret;
      }
    }
  }
);

// Virtual alias: map `id` to `_id` string
adminSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Pre-save hook to hash admin password if modified
adminSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  // Guard against re-hashing if password is already a bcrypt hash
  if (typeof this.password === 'string' && /^\$2[abxy]\$\d{2}\$/.test(this.password)) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered candidate password with stored hash
adminSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);

export default Admin;
