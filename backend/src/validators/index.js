import { body, param, query } from "express-validator";

export const mongoIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid resource ID")
];

export const registerValidator = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("email").trim().isEmail().withMessage("Must be a valid email"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("role").isIn(["patient", "doctor"]).withMessage("Role must be patient or doctor")
];

export const loginValidator = [
  body("email").trim().isEmail().withMessage("Must be a valid email"),
  body("password").notEmpty().withMessage("Password is required")
];

export const doctorProfileUpdateValidator = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").trim().isEmail().withMessage("Must be a valid email"),
  body("password").optional({ checkFalsy: true }).isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("specialty").optional().trim().notEmpty().withMessage("Specialty cannot be empty"),
  body("experience").optional().isInt({ min: 0 }).withMessage("Experience must be a positive integer"),
  body("fee").optional().isFloat({ min: 0 }).withMessage("Fee must be a non-negative number"),
  body("hospital").optional().trim().notEmpty().withMessage("Hospital cannot be empty"),
  body("bio").optional().trim().notEmpty().withMessage("Bio cannot be empty")
];

export const patientProfileUpdateValidator = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").trim().isEmail().withMessage("Must be a valid email"),
  body("password").optional({ checkFalsy: true }).isLength({ min: 6 }).withMessage("Password must be at least 6 characters")
];

export const symptomTriageValidator = [
  body("age").isInt({ min: 0, max: 120 }).withMessage("Age must be a number between 0 and 120"),
  body("gender").isIn(["Male", "Female", "Other"]).withMessage("Invalid gender"),
  body("symptoms").trim().isLength({ min: 3 }).withMessage("Symptoms description is required"),
  body("duration").trim().notEmpty().withMessage("Duration is required"),
  body("severity").isIn(["Low", "Medium", "Severe"]).withMessage("Invalid severity")
];

export const slotValidator = [
  body("date").trim().notEmpty().withMessage("Date is required"),
  body("time").trim().notEmpty().withMessage("Time is required")
];

export const appointmentBookValidator = [
  body("doctorId").isMongoId().withMessage("Invalid doctorId"),
  body("slotId").isMongoId().withMessage("Invalid slotId")
];

export const prescriptionValidator = [
  body("patientId").isMongoId().withMessage("Invalid patientId"),
  body("symptoms").trim().notEmpty().withMessage("Symptoms are required"),
  body("medicines").isArray({ min: 1 }).withMessage("At least one medicine is required")
];

export const reviewValidator = [
  body("doctorId").isMongoId().withMessage("Invalid doctorId"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  body("comment").trim().notEmpty().withMessage("Comment is required")
];

export const changePasswordValidator = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  body("newPassword").isLength({ min: 6 }).withMessage("New password must be at least 6 characters")
];

export const reminderValidator = [
  body("medicineName").trim().notEmpty().withMessage("Medicine name is required"),
  body("dosage").trim().notEmpty().withMessage("Dosage description is required"),
  body("frequency").trim().notEmpty().withMessage("Frequency is required"),
  body("time").trim().notEmpty().withMessage("Time is required")
];

export const reviewUpdateValidator = [
  body("rating").optional().isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  body("comment").optional().trim().notEmpty().withMessage("Comment cannot be empty")
];

export const rescheduleValidator = [
  body("newSlotId").isMongoId().withMessage("Invalid newSlotId")
];

export const verificationSubmitValidator = [
  body("license").trim().notEmpty().withMessage("License details are required"),
  body("degree").trim().notEmpty().withMessage("Degree details are required")
];

export const verificationStatusValidator = [
  body("status").isIn(["Pending", "Approved", "Rejected"]).withMessage("Status must be Pending, Approved, or Rejected")
];

export const appointmentStatusValidator = [
  body("status").isIn(["Booked", "Cancelled", "Completed"]).withMessage("Status must be Booked, Cancelled, or Completed")
];

export const reminderUpdateValidator = [
  body("medicineName").optional().trim().notEmpty().withMessage("Medicine name cannot be empty"),
  body("dosage").optional().trim().notEmpty().withMessage("Dosage description cannot be empty"),
  body("frequency").optional().trim().notEmpty().withMessage("Frequency cannot be empty"),
  body("time").optional().trim().notEmpty().withMessage("Time cannot be empty")
];

