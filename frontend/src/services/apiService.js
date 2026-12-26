// Native Fetch API Client for Letters Clinic REST API
const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
    ? "/api"
    : "http://localhost:5050/api");

// Normalize MongoDB _id to id across objects and arrays
export const mapId = (obj) => {
  if (!obj) return obj;
  if (Array.isArray(obj)) return obj.map(mapId);
  if (typeof obj === "object") {
    const mapped = { ...obj };
    if (obj._id) mapped.id = obj._id;
    for (const key in mapped) {
      if (mapped[key] && typeof mapped[key] === "object") {
        mapped[key] = mapId(mapped[key]);
      }
    }
    return mapped;
  }
  return obj;
};

async function fetchClient(endpoint, { method = "GET", body, params, headers = {} } = {}) {
  let url = `${BASE_URL}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        searchParams.append(key, val);
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const token = localStorage.getItem("token");
  const config = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    credentials: "include"
  };

  if (body && method !== "GET" && method !== "HEAD") {
    config.body = JSON.stringify(body);
  }

  const res = await fetch(url, config);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.errors = data.errors || [];
    throw err;
  }

  return data;
}

const syncStoredUser = (userId, updatedData) => {
  const curr = apiService.getCurrentUser();
  if (curr && (!userId || curr.id === userId)) {
    curr.name = updatedData.name;
    curr.email = updatedData.email;
    localStorage.setItem("currentUser", JSON.stringify(curr));
  }
};

export const apiService = {
  // Authentication & Session
  login: async (email, password) => {
    const res = await fetchClient("/auth/login", { method: "POST", body: { email, password } });
    if (res.success && res.data) {
      localStorage.setItem("token", res.data.token);
      const user = mapId(res.data.user);
      localStorage.setItem("currentUser", JSON.stringify(user));
      return user;
    }
    throw new Error(res.message || "Invalid credentials");
  },

  register: async (name, email, password, role) => {
    const res = await fetchClient("/auth/register", { method: "POST", body: { name, email, password, role } });
    if (res.success && res.data) {
      localStorage.setItem("token", res.data.token);
      const user = mapId(res.data.user);
      localStorage.setItem("currentUser", JSON.stringify(user));
      return user;
    }
    throw new Error(res.message || "Registration failed");
  },

  getCurrentUser: () => {
    try {
      const user = localStorage.getItem("currentUser");
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  fetchCurrentUser: async () => mapId((await fetchClient("/auth/current-user")).data),

  logout: async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("currentUser");
  },

  // AI Symptom Triage
  analyzeSymptoms: async (age, gender, symptoms, duration, severity) =>
    mapId((await fetchClient("/patient/triage", { method: "POST", body: { age, gender, symptoms, duration, severity } })).data),

  // Profiles
  updatePatientProfile: async (_id, updatedData) => {
    const res = await fetchClient("/patient/profile", { method: "PUT", body: updatedData });
    syncStoredUser(null, updatedData);
    return mapId(res.data);
  },

  updateDoctorProfile: async (id, updatedData) => {
    const res = await fetchClient("/doctor/profile", { method: "PUT", body: updatedData });
    syncStoredUser(id, updatedData);
    return mapId(res.data);
  },

  // Doctors & Marketplace
  getDoctors: async (filters = {}) =>
    mapId((await fetchClient("/marketplace/doctors", { params: filters })).data),

  getDoctorById: async (id) => {
    const res = await fetchClient("/marketplace/doctors");
    const doc = res.data.find((d) => {
      const uId = d.userId && typeof d.userId === "object" ? d.userId._id : d.userId;
      return uId === id || d._id === id;
    });
    return mapId(doc);
  },

  // Slots
  getSlots: async (doctorId) =>
    mapId((await fetchClient(`/marketplace/doctors/${doctorId}/slots`)).data),

  addSlot: async (_doctorId, date, time) =>
    mapId((await fetchClient("/doctor/slots", { method: "POST", body: { date, time } })).data),

  deleteSlot: async (slotId) => {
    await fetchClient(`/doctor/slots/${slotId}`, { method: "DELETE" });
  },

  // Appointments
  bookAppointment: async (_patientId, _patientName, doctorId, doctorName, slotId) =>
    mapId((await fetchClient("/appointments/book", { method: "POST", body: { doctorId, doctorName, slotId } })).data),

  getAppointments: async () => mapId((await fetchClient("/appointments")).data),

  cancelAppointment: async (appointmentId) => {
    await fetchClient(`/appointments/${appointmentId}/cancel`, { method: "PUT" });
  },

  completeAppointment: async (appointmentId) => {
    await fetchClient(`/appointments/${appointmentId}/complete`, { method: "PUT" });
  },

  // Prescriptions
  getPrescriptions: async () => mapId((await fetchClient("/patient/prescriptions")).data),

  createPrescription: async (patientId, _doctorName, symptoms, medicines, notes) =>
    mapId((await fetchClient("/doctor/prescription", { method: "POST", body: { patientId, symptoms, medicines, notes } })).data),

  // Reviews
  getReviews: async (doctorId) =>
    mapId((await fetchClient(`/marketplace/doctors/${doctorId}/reviews`)).data),

  addReview: async (doctorId, _patientName, rating, comment) =>
    mapId((await fetchClient("/patient/review", { method: "POST", body: { doctorId, rating, comment } })).data),

  // Medication Reminders
  getReminders: async () => mapId((await fetchClient("/patient/reminders")).data),

  toggleReminder: async (id) =>
    mapId((await fetchClient(`/patient/reminders/${id}/toggle`, { method: "PUT" })).data),

  // Notifications
  getNotifications: async () => mapId((await fetchClient("/notifications")).data),

  markNotificationAsRead: async (id) => {
    await fetchClient(`/notifications/${id}/read`, { method: "PUT" });
  },

  markAllNotificationsAsRead: async () => {
    await fetchClient("/notifications/read-all", { method: "PUT" });
  },

  clearNotifications: async () => {
    await fetchClient("/notifications/clear-all", { method: "DELETE" });
  },

  // Admin
  getAdminStats: async () => mapId((await fetchClient("/admin/stats")).data),
  getVerifications: async () => mapId((await fetchClient("/admin/verifications")).data),
  updateVerificationStatus: async (id, status) =>
    mapId((await fetchClient(`/admin/verifications/${id}`, { method: "PUT", body: { status } })).data),
  getPatients: async () => mapId((await fetchClient("/admin/patients")).data),
  addPatientByAdmin: async (patientData) =>
    mapId((await fetchClient("/admin/patients", { method: "POST", body: patientData })).data),
  updatePatientByAdmin: async (id, patientData) =>
    mapId((await fetchClient(`/admin/patients/${id}`, { method: "PUT", body: patientData })).data),
  deletePatientByAdmin: async (id) => {
    await fetchClient(`/admin/patients/${id}`, { method: "DELETE" });
  },
  addDoctorByAdmin: async (doctorData) =>
    mapId((await fetchClient("/admin/doctors", { method: "POST", body: doctorData })).data),
  updateDoctorByAdmin: async (id, doctorData) =>
    mapId((await fetchClient(`/admin/doctors/${id}`, { method: "PUT", body: doctorData })).data),
  deleteDoctorByAdmin: async (id) => {
    await fetchClient(`/admin/doctors/${id}`, { method: "DELETE" });
  },
  getActivityLogs: async () => mapId((await fetchClient("/admin/logs")).data),
  clearActivityLogs: async () => {
    await fetchClient("/admin/logs", { method: "DELETE" });
  },

  // Local AI Chatbot Heuristics
  getChatbotResponse: (msg) => {
    const text = msg.toLowerCase();
    if (text.includes("hello") || text.includes("hi") || text.includes("hey")) {
      return "Hello! I am Letters AI Medical Assistant. How can I help you today? You can ask about symptoms, booking appointments, or how the platform operates.";
    }
    if (text.includes("symptom") || text.includes("triage") || text.includes("sick") || text.includes("feel")) {
      return "If you are feeling unwell, go to the 'AI Symptom Triage' tab in your Patient Dashboard. Enter your age, gender, symptoms, and severity. Our engine will suggest possible conditions and direct you to the right specialist!";
    }
    if (text.includes("book") || text.includes("appointment") || text.includes("consult")) {
      return "To book a consultation: 1. Go to the 'Find Doctors' tab in your Dashboard. 2. Filter by specialty. 3. Click 'Book Consultation' and select an available time slot. Once confirmed, you can join a secure live video call when the time arrives.";
    }
    if (text.includes("prescription") || text.includes("rx") || text.includes("medicine")) {
      return "After a consultation, your doctor will issue a secure digital prescription. You can view, review dosage guidelines, and download/print it instantly in your Patient Dashboard.";
    }
    if (text.includes("license") || text.includes("verify") || text.includes("verification")) {
      return "Every medical practitioner on Letters Clinic is verified. Doctors submit their medical license and qualifications, which must be approved by our administrator before they can take consultations.";
    }
    if (text.includes("cost") || text.includes("fee") || text.includes("price") || text.includes("₹")) {
      return "Consultation fees are set by each doctor individually, typically ranging from ₹400 to ₹1000. You can view fees directly in the Doctor Marketplace before booking.";
    }
    return "As an AI assistant, I recommend booking a consultation with one of our verified clinical specialists for accurate diagnoses. Would you like me to guide you on how to book an appointment?";
  }
};
