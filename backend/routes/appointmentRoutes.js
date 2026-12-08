const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_FLOW = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
];

// POST /api/v1/appointments (Patient - book an appointment)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
      const normalizedDate = req.normalizedDate;

      // (a) Return 400 if doctor does not exist or is not available
      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Doctor does not exist or is currently unavailable',
        });
      }

      // (b) Return 409 if same doctor already has a non-cancelled appointment on same date & slot
      const clash = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (clash) {
        return res.status(409).json({
          success: false,
          message: 'Slot already booked for this doctor on the selected date and time',
        });
      }

      // (c) Compute fee on server (80% rounded to nearest rupee for video)
      const fee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      // (d) Generate unique appointmentNo
      const randomDigits = Math.floor(100 + Math.random() * 900);
      const appointmentNo = `MS${Date.now()}${randomDigits}`;

      // (e) Save appointment and emit async reminder event
      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      });

      return res.status(201).json({
        success: true,
        message: 'Appointment booked successfully',
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my (Patient - list logged-in patient's appointments)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments (Doctor - view clinic appointments for status management)
router.get('/', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only - cancel own booked appointment)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'name specialization'
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not the owner of this appointment',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment with status '${appointment.status}'`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor - forward-only status transition)
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const { status: nextStatus } = req.body;
      const appointment = await Appointment.findById(req.params.id)
        .populate('doctorId', 'name specialization')
        .populate('patientId', 'name phone');

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found',
        });
      }

      const currentIndex = STATUS_FLOW.indexOf(appointment.status);
      const nextIndex = STATUS_FLOW.indexOf(nextStatus);

      if (
        currentIndex === -1 ||
        nextIndex === -1 ||
        nextIndex !== currentIndex + 1
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid transition from '${appointment.status}' to '${nextStatus}'. Order must be: ${STATUS_FLOW.join(' -> ')}`,
        });
      }

      appointment.status = nextStatus;
      await appointment.save();

      return res.status(200).json({
        success: true,
        message: `Appointment status moved to '${nextStatus}'`,
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
