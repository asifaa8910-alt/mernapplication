import { Appointment } from "../models/appointment.model.js";
import { Slot } from "../models/slot.model.js";
import { Doctor } from "../models/doctor.model.js";
import { ActivityLog } from "../models/activityLog.model.js";
import { Notification } from "../models/notification.model.js";
import { AppError, formatDoctorTitle } from "../utils/AppError.js";

export const bookAppointment = async (patientId, patientName, doctorId, doctorName, slotId) => {
  // Look up doctor to get their User ID if doctorId is the Doctor document ID
  const doctor = await Doctor.findOne({ $or: [{ userId: doctorId }, { _id: doctorId }] });
  if (!doctor) {
    throw new AppError("Doctor not found.", 404);
  }
  const doctorUserId = doctor.userId;

  // Atomically reserve the slot only if it belongs to this doctor and is available
  const slot = await Slot.findOneAndUpdate(
    { _id: slotId, doctorId: doctorUserId, available: true },
    { $set: { available: false } },
    { new: true }
  );

  if (!slot) {
    const existingSlot = await Slot.findById(slotId);
    if (!existingSlot) {
      throw new AppError("Selected slot not found.", 404);
    }
    if (existingSlot.doctorId.toString() !== doctorUserId.toString()) {
      throw new AppError("Selected slot does not belong to this doctor.", 400);
    }
    throw new AppError("Selected slot is no longer available.", 409);
  }

  const appointment = await Appointment.create({
    patientId,
    patientName,
    doctorId: doctorUserId,
    doctorName: doctor.name,
    slotDate: slot.date,
    slotTime: slot.time,
    status: "Booked",
    videoRoomId: `room-${Math.floor(100000 + Math.random() * 900000)}`
  });

  const titledDoctor = formatDoctorTitle(doctor.name);

  await ActivityLog.create({
    timestamp: new Date().toLocaleString(),
    action: "Appointment Booked",
    details: `Patient ${patientName} booked slot on ${slot.date} at ${slot.time} with ${titledDoctor}.`
  });

  // Notifications
  await Notification.create({
    userId: patientId,
    title: "Appointment Booked",
    message: `Your appointment with ${titledDoctor} is confirmed for ${slot.date} at ${slot.time}.`,
    timestamp: new Date().toLocaleString(),
    type: "appointment"
  });

  // Send notification to the Doctor's User ID so they can see it
  await Notification.create({
    userId: doctorUserId,
    title: "New Consultation",
    message: `Patient ${patientName} booked a consultation for ${slot.date} at ${slot.time}.`,
    timestamp: new Date().toLocaleString(),
    type: "appointment"
  });

  return appointment;
};

export const getAppointments = async (role, userId) => {
  if (role === "patient") {
    return await Appointment.find({ patientId: userId }).sort({ createdAt: -1 });
  } else if (role === "doctor") {
    return await Appointment.find({ doctorId: userId }).sort({ createdAt: -1 });
  }
  return await Appointment.find({}).sort({ createdAt: -1 });
};

export const cancelAppointment = async (appointmentId, user) => {
  const app = await Appointment.findById(appointmentId);
  if (!app) {
    throw new AppError("Appointment not found", 404);
  }

  // IDOR Protection: Verify caller is participant or admin
  if (user && user.role !== "admin") {
    const isParticipant =
      app.patientId.toString() === user._id.toString() ||
      app.doctorId.toString() === user._id.toString();
    if (!isParticipant) {
      throw new AppError("Not authorized to cancel this appointment", 403);
    }
  }

  if (app.status !== "Booked") {
    throw new AppError(`Cannot cancel a ${app.status.toLowerCase()} appointment.`, 409);
  }

  app.status = "Cancelled";
  await app.save();

  // Find slot to make it available again
  const slot = await Slot.findOne({
    doctorId: app.doctorId,
    date: app.slotDate,
    time: app.slotTime
  });

  if (slot) {
    slot.available = true;
    await slot.save();
  }

  const titledDoctor = formatDoctorTitle(app.doctorName);

  await ActivityLog.create({
    timestamp: new Date().toLocaleString(),
    action: "Appointment Cancelled",
    details: `Appointment between ${app.patientName} and ${titledDoctor} was cancelled.`
  });

  // Notifications
  await Notification.create({
    userId: app.patientId,
    title: "Appointment Cancelled",
    message: `Your appointment with ${titledDoctor} has been cancelled.`,
    timestamp: new Date().toLocaleString(),
    type: "appointment"
  });

  await Notification.create({
    userId: app.doctorId,
    title: "Appointment Cancelled",
    message: `Appointment with patient ${app.patientName} has been cancelled.`,
    timestamp: new Date().toLocaleString(),
    type: "appointment"
  });

  return app;
};

export const completeAppointment = async (appointmentId, user) => {
  const app = await Appointment.findById(appointmentId);
  if (!app) {
    throw new AppError("Appointment not found", 404);
  }

  // IDOR Protection: Allow doctor, patient participant, or admin
  if (user && user.role !== "admin") {
    const isParticipant =
      app.patientId.toString() === user._id.toString() ||
      app.doctorId.toString() === user._id.toString();
    if (!isParticipant) {
      throw new AppError("Not authorized to complete this consultation", 403);
    }
  }

  if (app.status === "Cancelled") {
    throw new AppError("Cannot complete a cancelled appointment.", 409);
  }

  app.status = "Completed";
  await app.save();

  await ActivityLog.create({
    timestamp: new Date().toLocaleString(),
    action: "Appointment Completed",
    details: `Consultation between ${app.patientName} and ${formatDoctorTitle(app.doctorName)} completed.`
  });

  return app;
};

export const rescheduleAppointment = async (appointmentId, newSlotId, user) => {
  const app = await Appointment.findById(appointmentId);
  if (!app) {
    throw new AppError("Appointment not found", 404);
  }

  // IDOR Protection: Verify caller is participant or admin
  if (user && user.role !== "admin") {
    const isParticipant =
      app.patientId.toString() === user._id.toString() ||
      app.doctorId.toString() === user._id.toString();
    if (!isParticipant) {
      throw new AppError("Not authorized to reschedule this appointment", 403);
    }
  }

  if (app.status === "Cancelled" || app.status === "Completed") {
    throw new AppError(`Cannot reschedule a ${app.status.toLowerCase()} appointment.`, 409);
  }

  // Atomically reserve the new slot only if it belongs to the same doctor and is available
  const newSlot = await Slot.findOneAndUpdate(
    { _id: newSlotId, doctorId: app.doctorId, available: true },
    { $set: { available: false } },
    { new: true }
  );

  if (!newSlot) {
    const existingSlot = await Slot.findById(newSlotId);
    if (!existingSlot) {
      throw new AppError("Selected slot not found.", 404);
    }
    if (existingSlot.doctorId.toString() !== app.doctorId.toString()) {
      throw new AppError("Cannot reschedule to a different doctor's slot.", 400);
    }
    throw new AppError("Selected slot is no longer available.", 409);
  }

  // Release the old slot if it exists (make it available again)
  const oldSlot = await Slot.findOne({
    doctorId: app.doctorId,
    date: app.slotDate,
    time: app.slotTime
  });
  if (oldSlot) {
    oldSlot.available = true;
    await oldSlot.save();
  }

  // Update appointment details
  const oldDate = app.slotDate;
  const oldTime = app.slotTime;
  app.slotDate = newSlot.date;
  app.slotTime = newSlot.time;
  await app.save();

  const titledDoctor = formatDoctorTitle(app.doctorName);

  // Activity Log
  await ActivityLog.create({
    timestamp: new Date().toLocaleString(),
    action: "Appointment Rescheduled",
    details: `Appointment between ${app.patientName} and ${titledDoctor} rescheduled from ${oldDate} ${oldTime} to ${newSlot.date} ${newSlot.time}.`
  });

  // Notifications
  await Notification.create({
    userId: app.patientId,
    title: "Appointment Rescheduled",
    message: `Your appointment with ${titledDoctor} has been rescheduled to ${newSlot.date} at ${newSlot.time}.`,
    timestamp: new Date().toLocaleString(),
    type: "appointment"
  });

  await Notification.create({
    userId: app.doctorId,
    title: "Appointment Rescheduled",
    message: `Patient ${app.patientName} rescheduled their consultation to ${newSlot.date} at ${newSlot.time}.`,
    timestamp: new Date().toLocaleString(),
    type: "appointment"
  });

  return app;
};
