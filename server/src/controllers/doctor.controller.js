import mongoose from 'mongoose';
import Doctor from '../models/Doctor.model.js';

/**
 * @route   GET /api/doctors
 * @desc    Retrieve active attending doctors with optional department/specialization filtering
 * @access  Private (Requires JWT)
 */
export const getDoctors = async (req, res, next) => {
  try {
    const { specialization, specialty, department, search } = req.query || {};

    // Filter by active doctors only
    const query = { isActive: true };

    const targetSpecialty = (specialization || specialty || '').trim();
    if (targetSpecialty) {
      // Case-insensitive match on specialty or department
      const regex = new RegExp(`^${targetSpecialty}$`, 'i');
      query.$or = [{ specialty: regex }, { department: regex }];
    }

    if (department && department.trim() && !targetSpecialty) {
      query.department = new RegExp(`^${department.trim()}$`, 'i');
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: searchRegex },
        { specialty: searchRegex },
        { department: searchRegex },
        { qualification: searchRegex }
      ];
    }

    const doctors = await Doctor.find(query)
      .select(
        'name specialty department qualification experience experienceYears consultationFee copay room profileImage avatar availableDays availableTimeSlots bio isActive isSampleData disclaimer createdAt'
      )
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors: doctors.map((doc) => ({
        id: doc._id,
        _id: doc._id,
        name: doc.name,
        specialty: doc.specialty,
        specialization: doc.specialty,
        department: doc.department,
        qualification: doc.qualification,
        experience: doc.experience,
        experienceYears: doc.experienceYears,
        consultationFee: doc.consultationFee,
        copay: doc.copay,
        room: doc.room,
        profileImage: doc.profileImage,
        avatar: doc.avatar,
        availableDays: doc.availableDays,
        availableTimeSlots: doc.availableTimeSlots,
        bio: doc.bio,
        isActive: doc.isActive,
        isSampleData: doc.isSampleData,
        disclaimer: doc.disclaimer,
        createdAt: doc.createdAt
      }))
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/doctors/:id
 * @desc    Retrieve a single active doctor by ID
 * @access  Private (Requires JWT)
 */
export const getDoctorById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid doctor ID format.'
      });
    }

    const doctor = await Doctor.findOne({ _id: id, isActive: true })
      .select(
        'name specialty department qualification experience experienceYears consultationFee copay room profileImage avatar availableDays availableTimeSlots bio isActive isSampleData disclaimer createdAt'
      )
      .lean();

    if (!doctor) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Attending physician not found or currently inactive.'
      });
    }

    return res.status(200).json({
      success: true,
      doctor: {
        id: doctor._id,
        _id: doctor._id,
        name: doctor.name,
        specialty: doctor.specialty,
        specialization: doctor.specialty,
        department: doctor.department,
        qualification: doctor.qualification,
        experience: doctor.experience,
        experienceYears: doctor.experienceYears,
        consultationFee: doctor.consultationFee,
        copay: doctor.copay,
        room: doctor.room,
        profileImage: doctor.profileImage,
        avatar: doctor.avatar,
        availableDays: doctor.availableDays,
        availableTimeSlots: doctor.availableTimeSlots,
        bio: doctor.bio,
        isActive: doctor.isActive,
        isSampleData: doctor.isSampleData,
        disclaimer: doctor.disclaimer,
        createdAt: doctor.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};
