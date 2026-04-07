# SafeTurn Authentication System

Complete login/signup system with role-based user management and admin approvals.

## Database Schema

### Tables Created

1. **roles** - Defines user roles (admin, doctor, nurse, staff)
2. **users** - User accounts with status tracking
3. **sessions** - Active login sessions
4. **patients** - Existing patient data

### User Status States
- `pending` - New signup, awaiting admin approval
- `approved` - Admin approved, can login
- `rejected` - Admin rejected, cannot login
- `inactive` - Disabled account

## API Endpoints

### Authentication Endpoints

#### 1. POST `/api/auth/signup.php`
Create a new user account (requires approval from admin)

**Request:**
```json
{
  "email": "nurse1@gmail.com",
  "password": "1234",
  "full_name": "Nurse One",
  "role": "nurse"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Signup successful. Your account is pending admin approval.",
  "user": {
    "id": 1,
    "email": "nurse1@gmail.com",
    "full_name": "Nurse One",
    "role": "nurse",
    "status": "pending"
  }
}
```

#### 2. POST `/api/auth/login.php`
Login with email and password

**Request:**
```json
{
  "email": "test@gmail.com",
  "password": "1234"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "abc123...",
  "user": {
    "id": 1,
    "email": "test@gmail.com",
    "full_name": "Admin User",
    "role": "admin",
    "status": "approved"
  }
}
```

#### 3. POST `/api/auth/logout.php`
Logout current user (invalidates session token)

**Request Headers:**
```
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

#### 4. GET `/api/auth/verify-token.php`
Verify current session token and get user info

**Request Headers:**
```
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "email": "test@gmail.com",
    "full_name": "Admin User",
    "role": "admin",
    "status": "approved",
    "token_expires_at": "2026-04-13T12:00:00+00:00"
  }
}
```

#### 5. GET `/api/auth/pending-approvals.php`
Get list of pending agent approvals (admin only)

**Request Headers:**
```
Authorization: Bearer {adminToken}
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "pending_users": [
    {
      "id": 2,
      "email": "nurse1@gmail.com",
      "full_name": "Nurse One",
      "role": "nurse",
      "created_at": "2026-04-06T10:00:00+00:00"
    }
  ]
}
```

#### 6. POST `/api/auth/approve-agent.php`
Approve or reject a pending agent (admin only)

**Request:**
```json
{
  "user_id": 2,
  "action": "approve"
}
```

**For rejection (action: "reject"):**
```json
{
  "user_id": 2,
  "action": "reject",
  "reason": "Does not meet requirements"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Agent approved successfully",
  "user_id": 2,
  "status": "approved"
}
```

## Seed Data

### Admin User
- **Email:** test@gmail.com
- **Password:** 1234
- **Status:** Approved (can login immediately)

### Test Nurses (Pending Approval)
1. **Email:** nurse1@gmail.com | **Password:** 1234
2. **Email:** nurse2@gmail.com | **Password:** 1234
3. **Email:** nurse3@gmail.com | **Password:** 1234

All nurses start with `pending` status and need admin approval to login.

## Frontend Components

### Auth Component
Location: `frontend/src/components/Auth.jsx`

Handles login and signup forms with:
- Email validation
- Password requirements (minimum 4 characters)
- Role selection for signup
- Error/success messages
- Pending approval notification

**Usage:**
```jsx
import Auth from './components/Auth';

<Auth onLoginSuccess={(user, token) => {
  // Handle successful login
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', token);
}} />
```

### AdminDashboard Component
Location: `frontend/src/components/AdminDashboard.jsx`

Allows admins to:
- View all pending agent approvals
- Approve agents (with green glow effect)
- Reject agents with reason
- Auto-refresh pending list every 10 seconds
- Logout

**Usage:**
```jsx
import AdminDashboard from './components/AdminDashboard';

<AdminDashboard 
  user={user} 
  token={token}
  onLogout={handleLogout}
/>
```

## Color Scheme

Using SafeTurn green (#22C55E) throughout:
- Primary buttons: Green-600
- Hover state: Green-700
- Glow effect: Animated pulse with green
- Dark backgrounds: Slate color palette
- Accent: Green for active/positive states

## Security Features

1. **Password Hashing:** BCrypt (PASSWORD_BCRYPT)
2. **Session Tokens:** 64-character random tokens (256-bit)
3. **Token Expiration:** 7 days
4. **Email Uniqueness:** Enforced at database level
5. **Role-Based Access Control:** Admin-only endpoints protected
6. **CORS Headers:** Properly configured

## Setup Instructions

### 1. Update Database
```bash
# Import schema and seed data
mysql -u root < backend/database/schema.sql
mysql -u root < backend/database/seed.sql
```

### 2. Configure Backend
Create `.env` file in `backend/` directory:
```
SAFETURN_DB_HOST=127.0.0.1
SAFETURN_DB_NAME=safeturn
SAFETURN_DB_USER=root
SAFETURN_DB_PASS=
```

### 3. Update Frontend
Configure API base URL in components (currently set to `http://localhost:8000`).

### 4. Test the System
1. **Login as Admin:**
   - Email: test@gmail.com
   - Password: 1234
   - Go to Admin Dashboard to approve nurses

2. **Signup as Nurse:**
   - Create new account with nurse role
   - Wait for admin approval
   - Try to login (will fail until approved)

3. **Approve Agents:**
   - Admin logs in
   - ViewsAdmin Dashboard sees pending nurses
   - Clicks "Approve" to activate their accounts
   - Nurses can now login

## Error Handling

### Common Error Responses

**401 - Unauthorized**
```json
{
  "error": "Invalid or expired token"
}
```

**403 - Forbidden**
```json
{
  "error": "Only admins can approve agents"
}
```

**409 - Conflict**
```json
{
  "error": "Email already registered"
}
```

## Next Steps

Consider implementing:
- Email verification on signup
- Password reset functionality
- Rate limiting on login attempts
- Audit logging for approvals
- User profile management
- Role-specific dashboards
- 2FA (Two-Factor Authentication)
