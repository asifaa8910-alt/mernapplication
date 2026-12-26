import * as authService from "../services/auth.service.js";
import * as patientService from "../services/patient.service.js";
import * as doctorService from "../services/doctor.service.js";
import * as appointmentService from "../services/appointment.service.js";
import * as notificationService from "../services/notification.service.js";
import * as adminService from "../services/admin.service.js";
import { AppError } from "../utils/AppError.js";

const sendSuccess = (res, message, data = {}, status = 200) => {
  res.status(status).json({ success: true, message, data });
};

// Forward async errors to the single global error handler in app.js
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Auth Controller
export const authController = {
  register: asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    const data = await authService.registerUser(name, email, password, role);
    sendSuccess(res, "Registration successful", data, 201);
  }),

  login: asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const data = await authService.loginUser(email, password);
    sendSuccess(res, "Login successful", data);
  }),

  getCurrentUser: asyncHandler(async (req, res) => {
    sendSuccess(res, "Fetched current user", req.user);
  }),

  changePassword: asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(req.user._id, currentPassword, newPassword);
    sendSuccess(res, "Password updated successfully");
  })
};

// Patient Controller
export const patientController = {
  updateProfile: asyncHandler(async (req, res) => {
    const { name, email, password, phone, bloodGroup, medicalHistory } = req.body;
    const updatedUser = await patientService.updatePatientProfile(
      req.user._id,
      name,
      email,
      password,
      phone,
      bloodGroup,
      medicalHistory
    );
    sendSuccess(res, "Patient profile updated successfully", updatedUser);
  }),

  analyzeSymptoms: asyncHandler(async (req, res) => {
    const { age, gender, symptoms, duration, severity } = req.body;
    const report = await patientService.analyzeSymptoms(req.user._id, age, gender, symptoms, duration, severity);
    sendSuccess(res, "Symptom evaluated successfully", report);
  }),

  getPrescriptions: asyncHandler(async (req, res) => {
    const list = await doctorService.getPatientPrescriptions(req.user._id);
    sendSuccess(res, "Fetched prescriptions", list);
  }),

  addReview: asyncHandler(async (req, res) => {
    const { doctorId, rating, comment } = req.body;
    const review = await doctorService.addReview(doctorId, req.user._id, req.user.name, rating, comment);
    sendSuccess(res, "Review submitted successfully", review, 201);
  }),

  getSymptomReports: asyncHandler(async (req, res) => {
    const list = await patientService.getSymptomReports(req.user._id);
    sendSuccess(res, "Fetched symptom reports", list);
  }),

  getSymptomReportById: asyncHandler(async (req, res) => {
    const report = await patientService.getSymptomReportById(req.params.id, req.user._id);
    if (!report) throw new AppError("Report not found", 404);
    sendSuccess(res, "Fetched symptom report details", report);
  }),

  deleteSymptomReport: asyncHandler(async (req, res) => {
    await patientService.deleteSymptomReport(req.params.id, req.user._id);
    sendSuccess(res, "Symptom report deleted successfully");
  }),

  getReminders: asyncHandler(async (req, res) => {
    const list = await patientService.getReminders(req.user._id);
    sendSuccess(res, "Fetched medication reminders", list);
  }),

  createReminder: asyncHandler(async (req, res) => {
    const { medicineName, dosage, frequency, time } = req.body;
    const rem = await patientService.createReminder(req.user._id, medicineName, dosage, frequency, time);
    sendSuccess(res, "Medication reminder created", rem, 201);
  }),

  toggleReminder: asyncHandler(async (req, res) => {
    const rem = await patientService.toggleReminder(req.params.id, req.user._id);
    sendSuccess(res, "Reminder active status toggled", rem);
  }),

  deleteReminder: asyncHandler(async (req, res) => {
    await patientService.deleteReminder(req.params.id, req.user._id);
    sendSuccess(res, "Reminder deleted successfully");
  }),

  getPatientReviews: asyncHandler(async (req, res) => {
    const list = await doctorService.getPatientReviews(req.user._id, req.user.name);
    sendSuccess(res, "Fetched reviews written by patient", list);
  }),

  updateReview: asyncHandler(async (req, res) => {
    const { rating, comment } = req.body;
    const rev = await doctorService.updateReview(req.params.id, req.user._id, req.user.name, rating, comment);
    sendSuccess(res, "Review updated successfully", rev);
  }),

  deleteReview: asyncHandler(async (req, res) => {
    await doctorService.deleteReview(req.params.id, req.user._id, req.user.name);
    sendSuccess(res, "Review deleted successfully");
  }),

  updateReminder: asyncHandler(async (req, res) => {
    const { medicineName, dosage, frequency, time } = req.body;
    const updated = await patientService.updateReminder(req.params.id, req.user._id, { medicineName, dosage, frequency, time });
    sendSuccess(res, "Medication reminder updated successfully", updated);
  }),

  getStats: asyncHandler(async (req, res) => {
    const stats = await patientService.getPatientStats(req.user._id);
    sendSuccess(res, "Fetched patient dashboard statistics", stats);
  })
};

// Doctor Controller
export const doctorController = {
  updateProfile: asyncHandler(async (req, res) => {
    const updatedDoc = await doctorService.updateDoctorProfile(req.user._id, req.body);
    sendSuccess(res, "Doctor profile updated successfully", updatedDoc);
  }),

  addSlot: asyncHandler(async (req, res) => {
    const { date, time } = req.body;
    const slot = await doctorService.addDoctorSlot(req.user._id, date, time);
    sendSuccess(res, "Availability slot added successfully", slot, 201);
  }),

  deleteSlot: asyncHandler(async (req, res) => {
    await doctorService.deleteDoctorSlot(req.params.id, req.user._id);
    sendSuccess(res, "Slot deleted successfully");
  }),

  createPrescription: asyncHandler(async (req, res) => {
    const { patientId, symptoms, medicines, notes } = req.body;
    const rx = await doctorService.createPrescription(
      patientId,
      req.user._id,
      req.user.name,
      symptoms,
      medicines,
      notes
    );
    sendSuccess(res, "Prescription issued successfully", rx, 201);
  }),

  getSlots: asyncHandler(async (req, res) => {
    const list = await doctorService.getDoctorSlots(req.user._id);
    sendSuccess(res, "Fetched doctor availability slots", list);
  }),

  toggleSlot: asyncHandler(async (req, res) => {
    const slot = await doctorService.toggleDoctorSlot(req.params.id, req.user._id);
    sendSuccess(res, "Slot availability status toggled", slot);
  }),

  getPrescriptions: asyncHandler(async (req, res) => {
    const list = await doctorService.getDoctorPrescriptions(req.user._id, req.user.name);
    sendSuccess(res, "Fetched doctor prescriptions history", list);
  }),

  getPrescriptionById: asyncHandler(async (req, res) => {
    const rx = await doctorService.getPrescriptionById(req.params.id, req.user);
    if (!rx) throw new AppError("Prescription not found", 404);
    sendSuccess(res, "Fetched prescription details", rx);
  }),

  getVerificationStatus: asyncHandler(async (req, res) => {
    const status = await doctorService.getDoctorVerificationStatus(req.user._id);
    sendSuccess(res, "Fetched clinical license verification status", status);
  }),

  submitVerification: asyncHandler(async (req, res) => {
    const { license, degree } = req.body;
    const ver = await doctorService.submitVerification(req.user._id, license, degree);
    sendSuccess(res, "Verification request submitted successfully", ver);
  }),

  getStats: asyncHandler(async (req, res) => {
    const stats = await doctorService.getDoctorStats(req.user._id);
    sendSuccess(res, "Fetched doctor dashboard statistics", stats);
  })
};

// Marketplace Controller
export const marketplaceController = {
  getDoctors: asyncHandler(async (req, res) => {
    const doctors = await doctorService.getDoctors(req.query);
    sendSuccess(res, "Fetched doctor marketplace listings", doctors);
  }),

  getDoctorReviews: asyncHandler(async (req, res) => {
    const reviews = await doctorService.getDoctorReviews(req.params.id);
    sendSuccess(res, "Fetched doctor reviews", reviews);
  }),

  getDoctorSlots: asyncHandler(async (req, res) => {
    const slots = await doctorService.getDoctorSlots(req.params.id);
    sendSuccess(res, "Fetched doctor slots", slots);
  })
};

// Appointment Controller
export const appointmentController = {
  book: asyncHandler(async (req, res) => {
    const { doctorId, doctorName, slotId } = req.body;
    const app = await appointmentService.bookAppointment(
      req.user._id,
      req.user.name,
      doctorId,
      doctorName,
      slotId
    );
    sendSuccess(res, "Appointment booked successfully", app, 201);
  }),

  getMyAppointments: asyncHandler(async (req, res) => {
    const list = await appointmentService.getAppointments(req.user.role, req.user._id);
    sendSuccess(res, "Fetched appointments list", list);
  }),

  cancel: asyncHandler(async (req, res) => {
    await appointmentService.cancelAppointment(req.params.id, req.user);
    sendSuccess(res, "Appointment cancelled successfully");
  }),

  complete: asyncHandler(async (req, res) => {
    await appointmentService.completeAppointment(req.params.id, req.user);
    sendSuccess(res, "Appointment completed successfully");
  }),

  reschedule: asyncHandler(async (req, res) => {
    const { newSlotId } = req.body;
    const updatedApp = await appointmentService.rescheduleAppointment(req.params.id, newSlotId, req.user);
    sendSuccess(res, "Appointment rescheduled successfully", updatedApp);
  })
};

// Notification Controller
export const notificationController = {
  getNotifications: asyncHandler(async (req, res) => {
    const list = await notificationService.getNotifications(req.user._id);
    sendSuccess(res, "Fetched notifications list", list);
  }),

  markRead: asyncHandler(async (req, res) => {
    const notif = await notificationService.markAsRead(req.params.id, req.user._id);
    sendSuccess(res, "Notification marked as read", notif);
  }),

  markAllRead: asyncHandler(async (req, res) => {
    await notificationService.markAllAsRead(req.user._id);
    sendSuccess(res, "All notifications marked as read");
  }),

  clearAll: asyncHandler(async (req, res) => {
    await notificationService.clearNotifications(req.user._id);
    sendSuccess(res, "Notifications cleared");
  })
};

// Admin Controller
export const adminController = {
  getStats: asyncHandler(async (_req, res) => {
    const stats = await adminService.getAdminStats();
    sendSuccess(res, "Fetched platform stats", stats);
  }),

  getVerifications: asyncHandler(async (_req, res) => {
    const verifications = await adminService.getVerifications();
    sendSuccess(res, "Fetched verifications requests", verifications);
  }),

  updateVerification: asyncHandler(async (req, res) => {
    const { status } = req.body;
    const ver = await adminService.updateVerificationStatus(req.params.id, status);
    sendSuccess(res, "Updated verification status", ver);
  }),

  getPatients: asyncHandler(async (_req, res) => {
    const list = await adminService.getPatients();
    sendSuccess(res, "Fetched patients list", list);
  }),

  addPatient: asyncHandler(async (req, res) => {
    const patient = await adminService.addPatientByAdmin(req.body);
    sendSuccess(res, "Patient registered successfully", patient, 201);
  }),

  updatePatient: asyncHandler(async (req, res) => {
    const patient = await adminService.updatePatientByAdmin(req.params.id, req.body);
    sendSuccess(res, "Patient profile updated successfully", patient);
  }),

  deletePatient: asyncHandler(async (req, res) => {
    await adminService.deletePatientByAdmin(req.params.id);
    sendSuccess(res, "Patient deleted successfully");
  }),

  addDoctor: asyncHandler(async (req, res) => {
    const doc = await adminService.addDoctorByAdmin(req.body);
    sendSuccess(res, "Doctor registered successfully", doc, 201);
  }),

  updateDoctor: asyncHandler(async (req, res) => {
    const doc = await adminService.updateDoctorByAdmin(req.params.id, req.body);
    sendSuccess(res, "Doctor profile updated successfully", doc);
  }),

  deleteDoctor: asyncHandler(async (req, res) => {
    await adminService.deleteDoctorByAdmin(req.params.id);
    sendSuccess(res, "Doctor profile deleted successfully");
  }),

  getLogs: asyncHandler(async (_req, res) => {
    const logs = await adminService.getActivityLogs();
    sendSuccess(res, "Fetched system logs", logs);
  }),

  clearLogs: asyncHandler(async (_req, res) => {
    await adminService.clearActivityLogs();
    sendSuccess(res, "System logs cleared successfully");
  }),

  getAllAppointments: asyncHandler(async (_req, res) => {
    const list = await adminService.getAllAppointments();
    sendSuccess(res, "Fetched all appointments", list);
  }),

  updateAppointmentStatus: asyncHandler(async (req, res) => {
    const { status } = req.body;
    const app = await adminService.updateAppointmentStatus(req.params.id, status);
    sendSuccess(res, "Appointment status updated", app);
  }),

  deleteAppointment: asyncHandler(async (req, res) => {
    await adminService.deleteAppointment(req.params.id);
    sendSuccess(res, "Appointment deleted successfully");
  }),

  getAllReviews: asyncHandler(async (_req, res) => {
    const list = await adminService.getAllReviews();
    sendSuccess(res, "Fetched all reviews", list);
  }),

  deleteReview: asyncHandler(async (req, res) => {
    await adminService.deleteReviewByAdmin(req.params.id);
    sendSuccess(res, "Review deleted successfully");
  })
};
