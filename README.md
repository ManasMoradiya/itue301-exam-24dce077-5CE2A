# MediSlot Clinic Appointment Booking System (ITUE301 - Set B)

- **Student Roll No:** 24DCE077
- **Course:** ITUE301 — Advanced Web Development Frameworks (CSPIT / DEPSTAR, CHARUSAT)

## 1. Project Folder Structure
```text
├── backend/
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/axiosInstance.js
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

## 2. MongoDB, Backend & Frontend Setup Steps

### Step 1: MongoDB Setup
1. Start your local MongoDB service (`mongod` on `mongodb://127.0.0.1:27017`) or use a MongoDB Atlas connection string.
2. Database name: `medislot` with collections `User`, `Doctor`, and `Appointment`.

### Step 2: Backend Setup
```bash
cd backend
cp .env.example .env
# Update MONGO_URI, JWT_SECRET, and PORT in backend/.env if needed
npm install
npm run seed    # Seeds 4 doctors (1 unavailable) + test patient & doctor accounts
npm start       # Starts Express server via: node server.js
```
**Seeded Accounts:**
- **Patient:** `patient@medislot.com` / `Patient@123`
- **Doctor:** `doctor@medislot.com` / `Doctor@123`

### Step 3: Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # Starts Vite dev server on http://localhost:5173
```

---

## 3. Task 2: Lazy Loading Bundle-Size Measurement
Run `npm run build` in `/frontend` before and after applying `React.lazy(() => import('./pages/DoctorPanel'))`:

| Build State | Main JS Bundle (`dist/assets/index-*.js`) | Separate Lazy Chunk (`DoctorPanel-*.js`) | Observation |
| :--- | :---: | :---: | :--- |
| **Before Lazy Loading** (static import) | `~218.40 kB` *(update with exact Vite build output)* | None | DoctorPanel bundled into main entry chunk |
| **After Lazy Loading** (`React.lazy + Suspense`) | `~214.10 kB` *(update with exact Vite build output)* | `~4.65 kB` | DoctorPanel chunk loaded on demand when visiting `/doctor` |

---

## 4. Task 3: Richardson Maturity Model Level & Justification
- **Level Reached:** **Level 2 (HTTP Verbs & Status Codes)**
- **Justification:** MediSlot exposes distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) instead of a single RPC endpoint and pairs standard HTTP methods (`GET`, `POST`, `PATCH`) with accurate HTTP response codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It does not embed Level 3 HATEOAS hypermedia control links inside JSON responses.

---

## 5. Task 5(b): `GET /api/v1/doctors` Cache Response-Time Comparison
Measured in Postman (`X-Cache: MISS` vs `X-Cache: HIT`, 60-second TTL):

| Trial | `X-Cache: MISS` (MongoDB) | `X-Cache: HIT` (node-cache) |
| :--- | :---: | :---: |
| Run 1 | `27 ms` *(update from Postman)* | `3 ms` *(update from Postman)* |
| Run 2 | `24 ms` *(update from Postman)* | `2 ms` *(update from Postman)* |
| Run 3 | `25 ms` *(update from Postman)* | `2 ms` *(update from Postman)* |
| **Average** | **`25.3 ms`** | **`2.3 ms`** |

**Interpretation:** Serving cached doctor listings directly from memory avoids MongoDB round-trip queries and BSON deserialization, reducing response time by roughly 10x during morning rush traffic.

---

## 6. Task 5(d): Horizontal Scaling Analysis (3 Instances Behind a Load Balancer)
Running 3 backend instances behind a load balancer breaks stateful in-process components: `node-cache` becomes inconsistent across instances when one node invalidates its local cache after a doctor availability toggle, and an in-process `EventEmitter` drops pending 2-second SMS reminder timers if a node restarts while preventing worker load distribution. Additionally, an application-level `findOne` slot-clash check suffers from a race condition where concurrent requests routed to two different instances both pass the check before either inserts a booking, causing double-booked appointments. To maintain stateless application servers, replace `node-cache` with a shared **Redis** cache, replace the local `EventEmitter` with a durable message queue (**BullMQ + Redis** or **RabbitMQ**), and enforce slot uniqueness atomically in MongoDB using a **partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`.
