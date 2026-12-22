import mongoose from 'mongoose';

/**
 * Sub-schema for structured laboratory test items
 */
const labDetailSchema = new mongoose.Schema(
  {
    test: {
      type: String,
      trim: true,
      maxlength: [120, 'Test name cannot exceed 120 characters']
    },
    value: {
      type: String,
      trim: true,
      maxlength: [80, 'Test value cannot exceed 80 characters']
    },
    range: {
      type: String,
      trim: true,
      maxlength: [80, 'Test reference range cannot exceed 80 characters']
    },
    status: {
      type: String,
      trim: true,
      maxlength: [40, 'Test status cannot exceed 40 characters']
    }
  },
  { _id: false }
);

/**
 * HealthRecord Mongoose Model
 * Stores clinical records, lab findings, radiology reports, and consult notes.
 */
const healthRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    title: {
      type: String,
      required: [true, 'Record title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    recordType: {
      type: String,
      required: [true, 'Record type is required'],
      trim: true,
      maxlength: [100, 'Record type cannot exceed 100 characters']
    },
    category: {
      type: String,
      trim: true,
      maxlength: [100, 'Category cannot exceed 100 characters']
    },
    date: {
      type: String,
      required: [true, 'Record date is required'],
      trim: true
    },
    doctor: {
      type: String,
      trim: true,
      maxlength: [100, 'Doctor name cannot exceed 100 characters']
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters']
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Notes cannot exceed 3000 characters']
    },
    summary: {
      type: String,
      trim: true,
      maxlength: [3000, 'Summary cannot exceed 3000 characters']
    },
    status: {
      type: String,
      trim: true,
      default: 'Verified',
      maxlength: [50, 'Status cannot exceed 50 characters']
    },
    fileType: {
      type: String,
      trim: true,
      default: 'PDF',
      maxlength: [20, 'File type cannot exceed 20 characters']
    },
    size: {
      type: String,
      trim: true,
      maxlength: [50, 'Size description cannot exceed 50 characters']
    },
    labDetails: [labDetailSchema],
    doctorComments: {
      type: String,
      trim: true,
      maxlength: [3000, 'Doctor comments cannot exceed 3000 characters']
    },
    // Persistent document storage metadata (Phase 8)
    hasFile: {
      type: Boolean,
      default: false
    },
    fileName: {
      type: String,
      trim: true,
      maxlength: [255, 'Stored file name cannot exceed 255 characters']
    },
    originalName: {
      type: String,
      trim: true,
      maxlength: [255, 'Original file name cannot exceed 255 characters']
    },
    filePath: {
      type: String,
      trim: true,
      maxlength: [500, 'File path cannot exceed 500 characters']
    },
    mimeType: {
      type: String,
      trim: true,
      maxlength: [100, 'MIME type cannot exceed 100 characters']
    },
    fileSize: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Pre-save hook: ensure category and summary align with recordType and notes
healthRecordSchema.pre('save', function () {
  if (!this.category && this.recordType) {
    this.category = this.recordType;
  } else if (!this.recordType && this.category) {
    this.recordType = this.category;
  }

  if (!this.summary && this.notes) {
    this.summary = this.notes;
  } else if (!this.notes && this.summary) {
    this.notes = this.summary;
  }
});

const HealthRecord = mongoose.model('HealthRecord', healthRecordSchema);

export default HealthRecord;
