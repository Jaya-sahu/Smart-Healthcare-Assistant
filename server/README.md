# Smart-Hospital Backend API

Node.js + Express backend service with MongoDB (Mongoose), secure JWT authentication, and multi-tenant Appointment & Health Record APIs for the Smart-Hospital project.

---

## 📁 Architecture & File Structure

```text
server/
├── src/
│   ├── app.js                           # Express app setup, CORS, JSON parsing, error handlers & route mounts
│   ├── server.js                        # Server entry point, DB boot sequencing & HTTP listener
│   ├── config/
│   │   └── db.js                        # Mongoose database connection module
│   ├── controllers/
│   │   ├── auth.controller.js           # Register, login, getMe, and changePassword handlers
│   │   ├── appointment.controller.js    # Create, list, get, update, and delete appointment handlers
│   │   └── record.controller.js         # Create, list, get, update, and delete health record handlers
│   ├── middleware/
│   │   └── auth.middleware.js           # JWT Bearer token verification middleware (requireAuth)
│   ├── models/
│   │   ├── user.model.js                # User Mongoose model with email normalization & bcrypt hashing
│   │   ├── Appointment.model.js         # Appointment schema with userId reference, validation & status enum
│   │   ├── HealthRecord.model.js        # HealthRecord schema with clinical metadata & lab details
│   │   └── healthCheck.model.js         # Diagnostic verification schema
│   └── routes/
│       ├── auth.routes.js               # Auth routes (/api/auth/*) with rate limiting & protection
│       ├── appointment.routes.js        # Protected appointment routes (/api/appointments/*)
│       ├── record.routes.js             # Protected health record routes (/api/records/*)
│       └── health.routes.js             # Health check route (/api/health)
├── .env.example                         # Template for environment variables (safe placeholders)
├── .env                                 # Local environment configuration (Git-ignored)
├── .gitignore                           # Excludes node_modules and .env
├── package.json                         # Backend dependencies (express, cors, dotenv, mongoose, bcryptjs, jsonwebtoken, express-rate-limit, nodemon)
└── README.md                            # Backend documentation, setup guide & API reference
```

---

## 🚀 Setup & Installation

### 1. Navigate to the server directory
In your terminal (PowerShell or Bash):
```powershell
cd E:\Smart-Hospital\server
```

### 2. Configure Environment Variables
Copy the template file to `.env`:
```powershell
Copy-Item .env.example .env
```

Configuration variables:
- `PORT` — Port on which the Express server listens (default: `5000`).
- `NODE_ENV` — Application environment (`development` or `production`).
- `CLIENT_URL` — Allowed client origin for CORS requests from the Vite frontend (`http://localhost:5173`).
- `MONGODB_URI` — MongoDB connection URI:
  - **Local instance:** `mongodb://127.0.0.1:27017/smart_hospital`
  - **MongoDB Atlas:** `mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/smart_hospital?retryWrites=true&w=majority`
- `JWT_SECRET` — Cryptographic secret key used to sign and verify JSON Web Tokens.
- `JWT_EXPIRES_IN` — Token expiration duration (e.g. `24h` or `7d`).

### 3. Install Dependencies
```powershell
npm install
```

---

## 🏃 Running the Server

### Development Mode (with automatic reload via nodemon):
```powershell
npm run dev
```

### Production / Standard Mode:
```powershell
npm start
```

*Note: The server connects to MongoDB before opening the network listener. If the database connection fails, the process exits cleanly with a descriptive error message without silently pretending the database is online.*

---

## 🔐 Authentication APIs (Phase 3)

All authentication endpoints are located under `/api/auth`.

| Method | Endpoint | Protection | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (Rate Limited) | Register a new user account |
| `POST` | `/api/auth/login` | Public (Rate Limited) | Authenticate user & retrieve JWT Bearer token |
| `GET` | `/api/auth/me` | Protected (`requireAuth`) | Retrieve profile of authenticated user |
| `PUT` | `/api/auth/change-password` | Protected (`requireAuth`) | Change password with current credential verification |

---

## 📅 Appointment APIs (Phase 4)

All appointment endpoints are protected by `requireAuth`. The authenticated user's ID is always derived from the verified JWT payload (`req.user.id`). Clients can never set, supply, or change `userId`.

### 1. Create an Appointment
- **Method:** `POST`
- **URL:** `http://localhost:5000/api/appointments`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
```json
{
  "reason": "Routine 6-month blood pressure review",
  "doctor": "Dr. Ali Smith",
  "department": "Cardiovascular Health",
  "specialty": "Cardiology",
  "date": "2026-11-20",
  "time": "10:30 AM",
  "type": "In-Person",
  "location": "Main Clinic, Suite 304",
  "status": "scheduled",
  "notes": "Bring blood pressure readings log"
}
```
- **Success Response (`201 Created`):**
```json
{
  "message": "Appointment created successfully.",
  "appointment": {
    "id": "6714...c12",
    "userId": "6714...59a",
    "title": "Routine 6-month blood pressure review",
    "reason": "Routine 6-month blood pressure review",
    "doctor": "Dr. Ali Smith",
    "department": "Cardiovascular Health",
    "specialty": "Cardiology",
    "date": "2026-11-20",
    "time": "10:30 AM",
    "type": "In-Person",
    "location": "Main Clinic, Suite 304",
    "status": "scheduled",
    "notes": "Bring blood pressure readings log",
    "createdAt": "2026-10-19T17:25:00.000Z",
    "updatedAt": "2026-10-19T17:25:00.000Z"
  }
}
```

### 2. List Authenticated User's Appointments
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/appointments`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Success Response (`200 OK`):**
```json
{
  "count": 1,
  "appointments": [
    {
      "id": "6714...c12",
      "userId": "6714...59a",
      "reason": "Routine 6-month blood pressure review",
      "doctor": "Dr. Ali Smith",
      "date": "2026-11-20",
      "time": "10:30 AM",
      "status": "scheduled"
    }
  ]
}
```

### 3. Get Single Appointment by ID
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/appointments/:id`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Success Response (`200 OK`):**
```json
{
  "appointment": {
    "id": "6714...c12",
    "userId": "6714...59a",
    "reason": "Routine 6-month blood pressure review",
    "doctor": "Dr. Ali Smith",
    "status": "scheduled"
  }
}
```
- **Error Responses:**
  - `400 Bad Request` — Invalid MongoDB ObjectId format.
  - `404 Not Found` — Appointment does not exist or belongs to another user.

### 4. Update Appointment
- **Method:** `PUT`
- **URL:** `http://localhost:5000/api/appointments/:id`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
```json
{
  "status": "confirmed",
  "notes": "Confirmed by patient via SMS."
}
```
- **Success Response (`200 OK`):**
```json
{
  "message": "Appointment updated successfully.",
  "appointment": {
    "id": "6714...c12",
    "status": "confirmed",
    "notes": "Confirmed by patient via SMS."
  }
}
```

### 5. Delete Appointment
- **Method:** `DELETE`
- **URL:** `http://localhost:5000/api/appointments/:id`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Success Response (`200 OK`):**
```json
{
  "message": "Appointment deleted successfully.",
  "id": "6714...c12"
}
```

---

## 📋 Health Record APIs (Phase 4)

All health record endpoints are protected by `requireAuth` and strictly isolated by `userId`.

### 1. Create a Health Record
- **Method:** `POST`
- **URL:** `http://localhost:5000/api/records`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
```json
{
  "title": "Complete Blood Count (CBC) with Differential",
  "recordType": "Lab Reports",
  "date": "2026-10-10",
  "doctor": "Dr. Elena Rostova",
  "department": "Pathology & Diagnostics",
  "notes": "Hematological values are within standard physiological ranges.",
  "status": "Verified",
  "fileType": "PDF",
  "size": "184 KB",
  "labDetails": [
    { "test": "Hemoglobin", "value": "14.1", "range": "12.0 - 15.5 g/dL", "status": "Normal" },
    { "test": "Hematocrit", "value": "41.8", "range": "37.0 - 48.0 %", "status": "Normal" }
  ]
}
```
- **Success Response (`201 Created`):**
```json
{
  "message": "Health record created successfully.",
  "record": {
    "id": "6714...e89",
    "userId": "6714...59a",
    "title": "Complete Blood Count (CBC) with Differential",
    "recordType": "Lab Reports",
    "category": "Lab Reports",
    "date": "2026-10-10",
    "doctor": "Dr. Elena Rostova",
    "status": "Verified",
    "fileType": "PDF",
    "labDetails": [
      { "test": "Hemoglobin", "value": "14.1", "range": "12.0 - 15.5 g/dL", "status": "Normal" }
    ],
    "createdAt": "2026-10-19T17:26:00.000Z"
  }
}
```

### 2. List Authenticated User's Health Records
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/records`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Success Response (`200 OK`):**
```json
{
  "count": 1,
  "records": [
    {
      "id": "6714...e89",
      "title": "Complete Blood Count (CBC) with Differential",
      "recordType": "Lab Reports",
      "date": "2026-10-10"
    }
  ]
}
```

### 3. Get Single Health Record by ID
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/records/:id`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Success Response (`200 OK`):**
```json
{
  "record": {
    "id": "6714...e89",
    "title": "Complete Blood Count (CBC) with Differential",
    "recordType": "Lab Reports",
    "date": "2026-10-10"
  }
}
```

### 4. Update Health Record
- **Method:** `PUT`
- **URL:** `http://localhost:5000/api/records/:id`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
```json
{
  "doctorComments": "CBC results are fully normal. No evidence of anemia."
}
```
- **Success Response (`200 OK`):**
```json
{
  "message": "Health record updated successfully.",
  "record": {
    "id": "6714...e89",
    "doctorComments": "CBC results are fully normal. No evidence of anemia."
  }
}
```

### 5. Delete Health Record
- **Method:** `DELETE`
- **URL:** `http://localhost:5000/api/records/:id`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Success Response (`200 OK`):**
```json
{
  "message": "Health record deleted successfully.",
  "id": "6714...e89"
}
```

---

## 💻 PowerShell Testing Examples

Below are ready-to-run PowerShell commands to test the backend APIs:

### 1. Register and Obtain JWT Token
```powershell
$regResponse = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/register" -Method Post -ContentType "application/json" -Body (@{
  name     = "Sarah Johnson"
  email    = "sarah.johnson@example.com"
  password = "SecurePassword2026!"
} | ConvertTo-Json)

$token = $regResponse.token
$headers = @{ Authorization = "Bearer $token" }
Write-Host "Authenticated as User ID: $($regResponse.user.id)"
```

### 2. Create an Appointment
```powershell
$apptBody = @{
  reason     = "Cardiology follow-up & BP review"
  doctor     = "Dr. Ali Smith"
  department = "Cardiovascular Health"
  specialty  = "Cardiology"
  date       = "2026-11-20"
  time       = "10:30 AM"
  type       = "In-Person"
  status     = "scheduled"
} | ConvertTo-Json

$appt = Invoke-RestMethod -Uri "http://localhost:5000/api/appointments" -Method Post -Headers $headers -ContentType "application/json" -Body $apptBody
$apptId = $appt.appointment.id
Write-Host "Created Appointment ID: $apptId"
```

### 3. List User Appointments
```powershell
$appointments = Invoke-RestMethod -Uri "http://localhost:5000/api/appointments" -Method Get -Headers $headers
$appointments.appointments | Format-Table id, doctor, date, time, status
```

### 4. Update Appointment Status
```powershell
$updateBody = @{
  status = "confirmed"
  notes  = "Confirmed via phone consultation."
} | ConvertTo-Json

$updated = Invoke-RestMethod -Uri "http://localhost:5000/api/appointments/$apptId" -Method Put -Headers $headers -ContentType "application/json" -Body $updateBody
Write-Host "Updated Status: $($updated.appointment.status)"
```

### 5. Create a Health Record
```powershell
$recBody = @{
  title      = "Comprehensive Metabolic Panel (CMP)"
  recordType = "Lab Reports"
  date       = "2026-10-15"
  doctor     = "Dr. Elena Rostova"
  department = "Biochemistry Services"
  status     = "Verified"
  notes      = "Fasting blood glucose and renal markers optimal."
} | ConvertTo-Json

$rec = Invoke-RestMethod -Uri "http://localhost:5000/api/records" -Method Post -Headers $headers -ContentType "application/json" -Body $recBody
$recId = $rec.record.id
Write-Host "Created Health Record ID: $recId"
```

### 6. List User Health Records
```powershell
$records = Invoke-RestMethod -Uri "http://localhost:5000/api/records" -Method Get -Headers $headers
$records.records | Format-Table id, title, recordType, date, status
```

### 7. Verify Multi-Tenant Security Isolation
```powershell
# Register a second distinct user
$userB = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/register" -Method Post -ContentType "application/json" -Body (@{
  name     = "Patient Two"
  email    = "patient2@example.com"
  password = "SecurePassword2026!"
} | ConvertTo-Json)

$headersB = @{ Authorization = "Bearer $($userB.token)" }

# User B tries to read User A's appointment (Expected: 404 Not Found)
try {
  Invoke-RestMethod -Uri "http://localhost:5000/api/appointments/$apptId" -Method Get -Headers $headersB
} catch {
  Write-Host "Cross-tenant access correctly blocked: $($_.Exception.Response.StatusCode)" # 404
}
```

### 8. Delete Appointment & Record
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/appointments/$apptId" -Method Delete -Headers $headers
Invoke-RestMethod -Uri "http://localhost:5000/api/records/$recId" -Method Delete -Headers $headers
Write-Host "Cleaned up appointment and record successfully."
```

---

## 🔒 Security Practices Enforced
- **Multi-Tenant Isolation:** Resource queries always enforce `{ _id: id, userId: req.user.id }`. Accessing a resource belonging to another user returns HTTP `404 Not Found`, completely preventing enumeration or information disclosure.
- **Server-Derived Identity:** `userId` is strictly derived from the verified JWT payload (`req.user.id`). Client requests attempting to inject or alter `userId` are ignored.
- **ObjectId Validation:** All ID path parameters are validated using `mongoose.Types.ObjectId.isValid()`. Malformed IDs immediately return HTTP `400 Bad Request` without triggering database errors.
- **Bcrypt Hashing:** User passwords are automatically hashed with 10 salt rounds before storage. Plaintext passwords are never saved.
- **Password Exclusion:** Password hash fields are configured with `select: false` in Mongoose and scrubbed in `toJSON` serialization.
- **Strict Input Validation:** Required fields, date formats, and status enum constraints are strictly validated before write operations.
