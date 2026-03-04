# Smart Secure Voting System

A production-grade online voting platform with **3-Factor Authentication** (OTP, Face Recognition, and Biometrics).

## 🚀 Getting Started

### 1. Database Setup (MySQL)
1. Ensure MySQL is running.
2. Create the database and tables using the schema file:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
3. The default admin account is:
   - **Username**: `superadmin`
   - **Password**: `Admin@123` *(Note: Password hashing is set up for this in the seed)*

### 2. Face Recognition Service (Python)
1. Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (required for `dlib`).
2. Navigate to `face-service/`:
   ```bash
   cd face-service
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Run the service:
   ```bash
   python app.py
   ```
   *Runs on `http://localhost:8000`*

### 3. Backend Setup (Node.js)
1. Navigate to `backend/`:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your MySQL credentials and API keys (Fast2SMS/Twilio).
3. Start the server:
   ```bash
   npm run dev
   ```
   *Runs on `http://localhost:5000`*

### 4. Frontend Setup (React)
1. Navigate to `frontend/`:
   ```bash
   cd frontend
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   *Runs on `http://localhost:5173`*

---

## 🔒 Security Features
- **OTP Verification**: SMS-based entry.
- **Biometric Fingerprint**: Uses browser WebAuthn API (FIDO2).
- **Face Identification**: OpenCV + dlib for high-confidence matching.
- **Duplicate Prevention**: Votes are uniquely indexed by `voter_id` and `election_id` in MySQL.
- **Audit Logging**: Every sensitive action is logged with IP and actor details.

## 🛠️ Tech Stack
- **Frontend**: React.js, Vite, Axios, Recharts (Results), React-Hot-Toast.
- **Backend**: Node.js, Express, MySQL2, JWT, Bcrypt.
- **Biometrics**: Python (Flask), OpenCV, face_recognition library.
