# SafeTurn - Quick Start Guide

## 🚀 Where to Login and Register

### **Login**
When you first open the application, you'll see the **Login/Signup Screen**.

**Location:** Home page (automatically shown if not logged in)

**Demo Admin Credentials:**
- **Email:** test@gmail.com
- **Password:** 1234

Click **"Log In"** button to authenticate with your credentials.

---

## 👥 User Roles & What You Can Access

### **1. Hospital Admin**
**After logging in as:** test@gmail.com

**Dashboard:** Admin Approval Panel
- View all pending agent approvals (pending signup requests)
- Approve nurses, doctors, and staff to activate their accounts
- Reject applicants with custom reason
- Auto-refresh every 10 seconds

**Features:**
- Logout button (top right)
- Green "Approve" button with glow effect
- Red "Reject" button

---

### **2. Nurse/Doctor/Staff**
**After logging in with an approved account**

**Dashboard:** Patient Turn Management
- View all registered patients
- Confirm patient turns
- Live countdown timers (green/yellow/red status)
- Auto-refresh every 30 seconds
- Audio alerts when patient is overdue

**Features:**
- **+ Add Patient button** - Register new patients for your ward
- **Logout button** - Sign out of your account
- Patient cards showing:
  - Time remaining until next turn
  - Risk level (High/Medium/Low)
  - Last turn and next due time
  - Turn interval

---

## 📝 How to Sign Up (New Agent Registration)

### **Step 1: Go to Signup**
Click **"Sign Up"** link on the login page

### **Step 2: Fill in Details**
- **Email:** Your hospital email address
- **Full Name:** Your name
- **Role:** Select your role
  - Nurse
  - Doctor
  - Support Staff
- **Password:** At least 4 characters

### **Step 3: Submit**
Click **"Sign Up"** button

### **Step 4: Wait for Approval**
You'll see a success message: *"Your account is pending admin approval"*

The admin will review and approve your account before you can login.

---

## 🏥 How to Register a Patient

### **Step 1: Go to Patient Dashboard**
Login as a nurse/doctor (after admin approval)

### **Step 2: Click "+ Add Patient" Button**
Located in the top right of the dashboard

### **Step 3: Fill Patient Details**
A modal popup will appear with:

- **Bed Number** (required)
  - Example: 101, 102, ICU-01
  - Must be unique across the ward

- **Patient Name** (required)
  - Full name of the patient

- **Risk Level** (required)
  - **High** → Turn every 120 minutes
  - **Medium** → Turn every 180 minutes
  - **Low** → Turn every 240 minutes

### **Step 4: Submit**
Click **"Register Patient"** button

### **Step 5: Patient Appears on Dashboard**
After successful registration:
- Patient card instantly appears on your dashboard
- Starts with 15-minute countdown to first turn
- Shows green status (Recently turned)

---

## 🔄 The Complete Flow

```
1. SIGNUP (New Agent)
   ↓
   User fills: Email, Password, Full Name, Role
   ↓
   Account created with "pending" status
   ↓
   Admin sees pending request

2. ADMIN APPROVAL
   ↓
   Admin logs in → Admin Dashboard
   ↓
   Reviews pending agents
   ↓
   Clicks "Approve" or "Reject"

3. AGENT LOGIN ENABLED
   ↓
   Approved agent can now login
   ↓
   Sees Patient Dashboard
   ↓
   Can register and manage patients

4. PATIENT MANAGEMENT
   ↓
   Nurse clicks "+ Add Patient"
   ↓
   Fills patient details
   ↓
   Patient appears on dashboard
   ↓
   Nurse confirms turns with "Confirm Turn" button
```

---

## 📊 Patient Card Status Indicators

### **Green - Recently Turned**
- ✅ Patient turned recently
- Time remaining: > 15 minutes
- Action: Monitor

### **Yellow - Due Soon**
- ⚠️ Patient turn due within 15 minutes
- Time remaining: 0 - 15 minutes
- Action: Prepare to turn

### **Red - Overdue**
- 🔴 Patient turn is overdue
- Time remaining: Negative (shows "Overdue by X:XX")
- Action: Turn immediately + Audio alert sounds

---

## 🔐 Your Account Information

### After Logging In:
Your name and role display in the top-left corner of the dashboard

### Logging Out:
Click **"Logout"** button (top-right) to:
- End your session
- Clear your login token from storage
- Return to login screen

---

## ⚠️ Important Notes

### **Pending Status:**
- You cannot login until admin approves your account
- Check with your hospital admin for approval
- You'll see message: "Your account is pending approval"

### **Email Uniqueness:**
- Each user must have a unique email
- Cannot sign up with the same email twice
- Contact admin if you need password reset

### **Patient Bed Numbers:**
- Must be unique (cannot register same bed twice)
- Format: 101, 102, ICU-01, etc.
- Cannot be changed after registration

### **Risk Levels:**
- **High Risk:** Patient needs turning every 2 hours
- **Medium Risk:** Patient needs turning every 3 hours
- **Low Risk:** Patient needs turning every 4 hours

---

## 🎨 UI Colors & What They Mean

| Color | Meaning | Status |
|-------|---------|--------|
| 🟢 Green | Recently turned / On track | Good |
| 🟡 Yellow | Due soon / Needs attention | Caution |
| 🔴 Red | Overdue / Urgent | Alert |

All buttons use green (#22C55E) color scheme with glow effects for positive actions.

---

## 📱 Device Support

SafeTurn works on:
- ✅ Desktop/Laptop (best experience)
- ✅ Tablet 
- ✅ Mobile (responsive design)

Best viewed on large screens for ward stations.

---

## 🆘 Troubleshooting

### **Can't Login?**
- Check email and password are correct
- Ensure admin has approved your account
- Clear browser cache and try again

### **Can't Register Patient?**
- Bed number already exists → use different bed
- Make sure you're logged in with approved account
- Check bed number format is correct

### **Can't See Patients?**
- Refresh page (Refresh now button)
- Wait for 30-second auto-refresh
- Check if patients were registered

### **Not Seeing Signup Option?**
- You should see "Don't have an account? Sign Up" link
- Click it to switch to signup form
- Fill in all required fields

---

## 📞 For More Help

Refer to the full [AUTHENTICATION.md](./AUTHENTICATION.md) document for technical API details and advanced configuration.
