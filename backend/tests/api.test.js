import { test, describe, before, after, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "unit-test-secret-key";
process.env.JWT_EXPIRES_IN = "1h";
process.env.NODE_ENV = "test";

import app from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { Doctor } from "../src/models/doctor.model.js";
import { DoctorVerification } from "../src/models/doctorVerification.model.js";
import { Slot } from "../src/models/slot.model.js";
import { Appointment } from "../src/models/appointment.model.js";
import { ActivityLog } from "../src/models/activityLog.model.js";
import { Notification } from "../src/models/notification.model.js";
import { evaluateSymptomRule } from "../src/services/patient.service.js";
import { registerUser } from "../src/services/auth.service.js";
import { updateVerificationStatus } from "../src/services/admin.service.js";
import {
  bookAppointment,
  cancelAppointment,
  rescheduleAppointment
} from "../src/services/appointment.service.js";
import { AppError, formatDoctorTitle } from "../src/utils/AppError.js";

describe("Unit Tests: Helpers, Models & Business Rules", () => {
  test("formatDoctorTitle avoids duplicate Dr. prefix", () => {
    assert.equal(formatDoctorTitle("Dr. Eleanor Vance"), "Dr. Eleanor Vance");
    assert.equal(formatDoctorTitle("dr. Marcus Thorne"), "dr. Marcus Thorne");
    assert.equal(formatDoctorTitle("Sarah Lin"), "Dr. Sarah Lin");
    assert.equal(formatDoctorTitle(""), "Doctor");
  });

  test("AppError preserves statusCode, status, message, and errors", () => {
    const err = new AppError("Conflict occurred", 409, [{ field: "email", message: "Taken" }]);
    assert.equal(err.statusCode, 409);
    assert.equal(err.status, 409);
    assert.equal(err.message, "Conflict occurred");
    assert.equal(err.errors.length, 1);
  });

  test("User model strips password in toJSON and toObject", () => {
    const doc = new User({
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-secret-value",
      role: "patient"
    });
    const json = doc.toJSON();
    const obj = doc.toObject();
    assert.equal(json.password, undefined);
    assert.equal(obj.password, undefined);
    assert.equal(json.email, "alice@example.com");
    assert.equal(json.role, "patient");
  });

  test("evaluateSymptomRule maps symptoms accurately and distinguishes adult vs child fever", () => {
    assert.equal(evaluateSymptomRule(45, "chest pain and palpitation", "Severe").specialty, "Cardiology");
    assert.equal(evaluateSymptomRule(30, "severe migraine headache", "Medium").specialty, "Neurology");
    assert.equal(evaluateSymptomRule(26, "itchy skin rash", "Low").specialty, "Dermatology");
    assert.equal(evaluateSymptomRule(32, "fever and cough", "Medium").specialty, "General Medicine");
    assert.equal(evaluateSymptomRule(8, "fever and cough", "Medium").specialty, "Pediatrics");

    const fallback = evaluateSymptomRule(40, "unusual vague discomfort", "Severe");
    assert.equal(fallback.specialty, "General Medicine");
    assert.equal(fallback.urgency, "High");
  });

  test("registerUser blocks admin self-registration at the service layer", async () => {
    await assert.rejects(
      () => registerUser("Evil Admin", "evil@example.com", "secret123", "admin"),
      (err) => err instanceof AppError && err.statusCode === 403
    );
  });
});

describe("Unit Tests: Verification & Appointment Service Integrity", () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  test("updateVerificationStatus sets Doctor.verified to false on rejection and true on approval", async () => {
    const verDoc = {
      _id: new mongoose.Types.ObjectId(),
      doctorId: new mongoose.Types.ObjectId(),
      doctorName: "Dr. Test",
      status: "Approved",
      save: mock.fn(async () => {})
    };
    const updateSpy = mock.method(Doctor, "findByIdAndUpdate", async () => ({}));
    mock.method(DoctorVerification, "findById", async () => verDoc);
    mock.method(ActivityLog, "create", async () => ({}));

    await updateVerificationStatus(verDoc._id, "Rejected");
    assert.equal(verDoc.status, "Rejected");
    assert.deepEqual(updateSpy.mock.calls[0].arguments[1], { verified: false });

    await updateVerificationStatus(verDoc._id, "Approved");
    assert.equal(verDoc.status, "Approved");
    assert.deepEqual(updateSpy.mock.calls[1].arguments[1], { verified: true });
  });

  test("bookAppointment reserves slot atomically and rejects unavailable slots with 409", async () => {
    const doctorUserId = new mongoose.Types.ObjectId();
    const doctorDocId = new mongoose.Types.ObjectId();
    const slotId = new mongoose.Types.ObjectId();
    const patientId = new mongoose.Types.ObjectId();

    mock.method(Doctor, "findOne", async () => ({
      _id: doctorDocId,
      userId: doctorUserId,
      name: "Dr. Eleanor Vance"
    }));
    const atomicReserve = mock.method(Slot, "findOneAndUpdate", async () => null);
    mock.method(Slot, "findById", async () => ({
      _id: slotId,
      doctorId: doctorUserId,
      available: false
    }));

    await assert.rejects(
      () => bookAppointment(patientId, "John Doe", doctorDocId, "Dr. Eleanor Vance", slotId),
      (err) => err instanceof AppError && err.statusCode === 409
    );

    assert.equal(atomicReserve.mock.callCount(), 1);
    assert.deepEqual(atomicReserve.mock.calls[0].arguments[0], {
      _id: slotId,
      doctorId: doctorUserId,
      available: true
    });
  });

  test("bookAppointment rejects slots belonging to a different doctor with 400", async () => {
    const doctorUserId = new mongoose.Types.ObjectId();
    const otherDoctorId = new mongoose.Types.ObjectId();
    const slotId = new mongoose.Types.ObjectId();

    mock.method(Doctor, "findOne", async () => ({
      _id: new mongoose.Types.ObjectId(),
      userId: doctorUserId,
      name: "Dr. Eleanor Vance"
    }));
    mock.method(Slot, "findOneAndUpdate", async () => null);
    mock.method(Slot, "findById", async () => ({
      _id: slotId,
      doctorId: otherDoctorId,
      available: true
    }));

    await assert.rejects(
      () => bookAppointment(new mongoose.Types.ObjectId(), "John Doe", doctorUserId, "Dr. Eleanor Vance", slotId),
      (err) => err instanceof AppError && err.statusCode === 400
    );
  });

  test("bookAppointment creates notifications without duplicate Dr. prefix", async () => {
    const doctorUserId = new mongoose.Types.ObjectId();
    const slotId = new mongoose.Types.ObjectId();
    const patientId = new mongoose.Types.ObjectId();

    mock.method(Doctor, "findOne", async () => ({
      _id: new mongoose.Types.ObjectId(),
      userId: doctorUserId,
      name: "Dr. Eleanor Vance"
    }));
    mock.method(Slot, "findOneAndUpdate", async () => ({
      _id: slotId,
      doctorId: doctorUserId,
      date: "2026-12-30",
      time: "10:00 AM",
      available: false
    }));
    mock.method(Appointment, "create", async (data) => ({ _id: new mongoose.Types.ObjectId(), ...data }));
    mock.method(ActivityLog, "create", async () => ({}));
    const notifSpy = mock.method(Notification, "create", async (data) => data);

    await bookAppointment(patientId, "John Doe", doctorUserId, "Dr. Eleanor Vance", slotId);
    const patientNotif = notifSpy.mock.calls[0].arguments[0];
    assert.ok(patientNotif.message.includes("Dr. Eleanor Vance"));
    assert.ok(!patientNotif.message.includes("Dr. Dr."));
  });

  test("cancelAppointment rejects completed appointments (409) and unauthorized users (403)", async () => {
    const patientId = new mongoose.Types.ObjectId();
    const doctorId = new mongoose.Types.ObjectId();
    const strangerId = new mongoose.Types.ObjectId();

    mock.method(Appointment, "findById", async () => ({
      _id: new mongoose.Types.ObjectId(),
      patientId,
      doctorId,
      status: "Completed"
    }));

    await assert.rejects(
      () => cancelAppointment(new mongoose.Types.ObjectId(), { _id: strangerId, role: "patient" }),
      (err) => err instanceof AppError && err.statusCode === 403
    );

    await assert.rejects(
      () => cancelAppointment(new mongoose.Types.ObjectId(), { _id: patientId, role: "patient" }),
      (err) => err instanceof AppError && err.statusCode === 409
    );
  });

  test("rescheduleAppointment blocks swapping into another doctor's slot (400)", async () => {
    const patientId = new mongoose.Types.ObjectId();
    const doctorId = new mongoose.Types.ObjectId();
    const otherDoctorId = new mongoose.Types.ObjectId();
    const newSlotId = new mongoose.Types.ObjectId();

    mock.method(Appointment, "findById", async () => ({
      _id: new mongoose.Types.ObjectId(),
      patientId,
      doctorId,
      doctorName: "Dr. Eleanor Vance",
      patientName: "John Doe",
      slotDate: "2026-12-30",
      slotTime: "10:00 AM",
      status: "Booked"
    }));
    mock.method(Slot, "findOneAndUpdate", async () => null);
    mock.method(Slot, "findById", async () => ({
      _id: newSlotId,
      doctorId: otherDoctorId,
      available: true
    }));

    await assert.rejects(
      () => rescheduleAppointment(new mongoose.Types.ObjectId(), newSlotId, { _id: patientId, role: "patient" }),
      (err) => err instanceof AppError && err.statusCode === 400
    );
  });
});

describe("API Integration Tests: Routing, Auth, RBAC, Validation & Error Handling", () => {
  let server;
  let baseUrl;

  const makeAuthHeader = (user) => {
    const token = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "1h" });
    mock.method(User, "findById", () => ({
      select: async () => user
    }));
    return `Bearer ${token}`;
  };

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  beforeEach(() => {
    mock.restoreAll();
  });

  test("GET /api/health responds with JSON health status", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.ok([200, 503].includes(res.status));
    assert.equal(typeof body.success, "boolean");
    assert.ok(body.database);
    assert.ok(body.timestamp);
  });

  test("Unknown route returns 404 JSON error", async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.success, false);
  });

  test("CORS allows localhost and rejects untrusted origins with 403", async () => {
    const okRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://localhost:5173" }
    });
    assert.equal(okRes.headers.get("access-control-allow-origin"), "http://localhost:5173");

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "https://evil-site.example.com" }
    });
    const blockedBody = await blockedRes.json();
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedBody.success, false);
  });

  test("Protected endpoint returns 401 when token is missing or invalid", async () => {
    const noToken = await fetch(`${baseUrl}/api/auth/current-user`);
    assert.equal(noToken.status, 401);

    const badToken = await fetch(`${baseUrl}/api/auth/current-user`, {
      headers: { Authorization: "Bearer not-a-valid-jwt" }
    });
    assert.equal(badToken.status, 401);
  });

  test("POST /api/auth/register blocks admin role escalation and invalid payloads", async () => {
    const adminAttempt = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Sneaky Admin",
        email: "sneaky@clinic.com",
        password: "password123",
        role: "admin"
      })
    });
    const adminBody = await adminAttempt.json();
    assert.equal(adminAttempt.status, 400);
    assert.equal(adminBody.success, false);

    const badEmail = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "A",
        email: "invalid-email",
        password: "123",
        role: "patient"
      })
    });
    assert.equal(badEmail.status, 400);
  });

  test("Invalid MongoDB ObjectId params return 400 Validation Error", async () => {
    const res = await fetch(`${baseUrl}/api/marketplace/doctors/not-an-id/reviews`);
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.message, "Validation Error");
  });

  test("RBAC prevents patient from accessing admin stats (403)", async () => {
    const patient = { _id: new mongoose.Types.ObjectId(), name: "Pat", email: "p@clinic.com", role: "patient" };
    const authHeader = makeAuthHeader(patient);

    const res = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: authHeader }
    });
    assert.equal(res.status, 403);
  });

  test("Patient triage validates age range (0-120)", async () => {
    const patient = { _id: new mongoose.Types.ObjectId(), name: "Pat", email: "p@clinic.com", role: "patient" };
    const authHeader = makeAuthHeader(patient);

    const res = await fetch(`${baseUrl}/api/patient/triage`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({
        age: 200,
        gender: "Male",
        symptoms: "fever and headache",
        duration: "2 days",
        severity: "Medium"
      })
    });
    assert.equal(res.status, 400);
  });

  test("Doctor prescription requires at least one medicine", async () => {
    const doctor = { _id: new mongoose.Types.ObjectId(), name: "Dr. Vance", email: "d@clinic.com", role: "doctor" };
    const authHeader = makeAuthHeader(doctor);

    const res = await fetch(`${baseUrl}/api/doctor/prescription`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({
        patientId: new mongoose.Types.ObjectId().toString(),
        symptoms: "Mild fever",
        medicines: []
      })
    });
    assert.equal(res.status, 400);
  });

  test("Admin verification and appointment status routes validate enum values", async () => {
    const admin = { _id: new mongoose.Types.ObjectId(), name: "Admin", email: "a@clinic.com", role: "admin" };
    const authHeader = makeAuthHeader(admin);
    const id = new mongoose.Types.ObjectId().toString();

    const verRes = await fetch(`${baseUrl}/api/admin/verifications/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({ status: "Maybe" })
    });
    assert.equal(verRes.status, 400);

    const appRes = await fetch(`${baseUrl}/api/admin/appointments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({ status: "Done" })
    });
    assert.equal(appRes.status, 400);
  });

  test("Doctor slot creation rejects past dates, invalid calendar dates, and non-24h times", async () => {
    const doctor = { _id: new mongoose.Types.ObjectId(), name: "Dr. Vance", email: "d@clinic.com", role: "doctor" };
    const authHeader = makeAuthHeader(doctor);

    const pastRes = await fetch(`${baseUrl}/api/doctor/slots`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({ date: "2020-01-01", time: "10:30" })
    });
    assert.equal(pastRes.status, 400);

    const invalidDateRes = await fetch(`${baseUrl}/api/doctor/slots`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({ date: "2027-02-31", time: "10:30" })
    });
    assert.equal(invalidDateRes.status, 400);

    const badTimeRes = await fetch(`${baseUrl}/api/doctor/slots`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({ date: "2027-05-10", time: "09:30 AM" })
    });
    assert.equal(badTimeRes.status, 400);
  });
});
