# Module 2 — User Journey Flowchart & User Stories (Slide-ready)

> Purpose: Present each user story on its own slide for the presentation, step by step.

---

## 1. User Journey Flowchart (Module 2)

```mermaid
flowchart TD
    A[Start: App opened] --> B{New shop?
    Yes}
    B -- Yes --> C[Registration: shop +
    first admin user]
    C --> D[Email verification / welcome]
    D --> E[Login page]

    B -- No --> E[Login page: email + password]

    E --> F{User status?
    Active}
    F -- inactive --> G[Access blocked:
    "Your account is inactive"]
    F -- active --> H[Generate JWT token →
    Dashboard]

    H --> I[View own profile]
    I --> J[Update name / password]
    J --> K[Email cannot be changed]

    H --> L[Forgot password?]
    L --> M[OTP sent to email]
    M --> N[Verify OTP + set new password]

    H --> O[Logout: token blacklist]

    subgraph Admin Only
    H --> P[View user list]
    P --> Q[Create new user
    Role: admin/manager/salesman]
    Q --> R[Update user: name/role/status]
    R --> S[Delete user]
    end

    style G fill:#f96,stroke:#333
    style H fill:#9f6,stroke:#333
```

---

## 2. Slide-by-slide User Stories (one step per slide)

### Slide 1 — Registration (opening a shop + first admin)

**As a** new shop owner  
**I want** to fill in a registration form to create a shop and the first admin user  
**So that** I can start running my business

**Input fields:**
- Shop name (business name)
- Email (unique, used as login)
- Password (validated)
- Confirm password

**Action:** "Create Account" button

**Result:**
- New tenant record created (status = active)
- First user created (role = admin, status = active)
- Welcome email sent (background job)
- Redirect to dashboard

**Slide note:** Only an admin can open a shop; afterward, other users of that shop will be created.

---

### Slide 2 — Login

**As a** registered user  
**I want** to log in with my email and password  
**So that** I can access my dashboard

**Input:**
- Email
- Password

**Validation:**
- Case-insensitive email matching
- Password compared via bcrypt/argon2 hash

**Status check:**
- Whether the user is `active` → otherwise "Your account is inactive, contact your admin"
- Whether the tenant is `active` → otherwise "Your shop is inactive"

**Result:** JWT access token + refresh token → dashboard

**Slide note:** Inactive users cannot log in.

---

### Slide 3 — "My Profile" view (viewing own profile)

**As a** logged-in user  
**I want** to see my name, email, role, status, and last login time on my profile page  
**So that** I can verify my account information

**Visible information:**
- Name
- Email (not editable)
- Role (admin / manager / salesman)
- Status (active / inactive)
- Last login time

**Action:** "Edit Profile" button

**Slide note:** Only your own profile — not other users'.

---

### Slide 4 — "My Profile" update (name & password)

**As a** logged-in user  
**I want** to update my name and password, but not change my email  
**So that** I can edit my account's personal information

**Editable:**
- Name
- Current password (verified before setting a new password)
- New password
- Confirm new password

**Prohibited:**
- Email cannot be changed (the email field will be disabled or hidden)

**Result:** After a successful update, a "Profile updated" message and return to the profile page

**Slide note:** Email is immutable, locked for security.

---

### Slide 5 — Password Reset (forgot password)

**As a** user who forgot their password  
**I want** to receive an OTP at my registered email and set a new password  
**So that** I can get back into my account

**Steps:**
1. Click the "Forgot password?" link
2. Enter email → "Send OTP" button
3. System sends a 4-digit OTP to the email (background job, SMTP)
4. User enters the OTP and clicks "Verify"
5. Set new password → "Reset Password" button

**Limits:**
- OTP expiry (e.g., 10 minutes)
- Attempt limit (brute-force protection)
- A used OTP cannot be reused

**Slide note:** Email is sent via SendGrid/Mailgun-type service (e.g., SES/Mailgun).

---

### Slide 6 — Logout

**As a** logged-in user  
**I want** to be able to log out  
**So that** no one else can use my account from my device

**Action:** "Logout" button in the navbar

**Behind-the-scenes work:**
- The JWT token's jti is added to the token blacklist
- Login session is invalidated
- Redirect to login page

**Slide note:** After logout, the token will no longer work.

---

### Slide 7 — User List (Admin only)

**As an** admin user  
**I want** to view the list of all users in my shop  
**So that** I can review which users exist and what role/status they have

**Visible:**
- User name
- Email
- Role (admin / manager / salesman)
- Status (active / inactive)
- Last login time

**Actions:**
- "New User" button (Slide 8)
- "Edit" (Slide 9) and "Delete" (Slide 10) icons for each user
- Pagination (10/25/50 users per page)
- Search (name/email)

**Restriction:** Only users of your own tenant — not another shop's.

**Slide note:** Managers and salesmen cannot see this page.

---

### Slide 8 — Create New User (Admin only)

**As an** admin user  
**I want** to create new users in my shop, selecting role and status  
**So that** I can create accounts for my team members

**Form fields:**
- Name (required)
- Email (required, unique)
- Role dropdown: admin / manager / salesman
- Status dropdown: active / inactive
- Password (system will send via email or admin sets it)

**Action:** "Create User" button

**Result:**
- New user record created (tenant_id = admin's tenant)
- Default menus copied from `role_default_menus` to `user_menus`
- Notification email (if a password is sent)

**Slide note:** Email cannot be changed later — it can only be set at creation time.

---

### Slide 9 — Update User (Admin only)

**As an** admin user  
**I want** to change a user's name, role, or status (except email)  
**So that** I can update employees' roles or access status

**Editable fields:**
- Name
- Role (admin / manager / salesman)
- Status (active / inactive)

**Prohibited:**
- Email cannot be changed (disabled)

**Action:** "Update" button

**Special rules:**
- If a user is set to `inactive`, they cannot log in
- If your own role or status is changed, the change does not affect the current session (takes effect from the next login)

**Slide note:** Only users of your own tenant can be updated.

---

### Slide 10 — Delete User (Admin only)

**As an** admin user  
**I want** to delete a user  
**So that** I can remove inactive or unnecessary accounts

**Action:** Click the "Delete" icon in the user list → confirmation dialog

**Confirmation message:**
- "Are you sure you want to delete this user? This action is not reversible."

**Result:**
- User record deleted (user_menus cascade deleted)
- The user may be logged out if the deleted user is logged in

**Restrictions:**
- You cannot delete yourself
- Only users of your own tenant

**Slide note:** Instead of deleting, it may be suggested to set the user to inactive.

---

### Slide 11 — User Status: Active / Inactive

**As the** system  
**I want** to block login for inactive users  
**So that** inactive employees' accounts are not used

**Rules:**
- Default status when creating a user = active
- Admin can set any user to inactive
- An inactive user gets the message "Your account is inactive" on the login page
- An inactive user cannot access the dashboard

**Visible:** Status badge in the user list (green = active, red = inactive)

**Slide note:** The tenant's status is separate (if the tenant is inactive, all users are blocked).

---

### Slide 12 — Role-based Menu Access (RBAC)

**As a** system administrator  
**I want** to set default menus per role and show only that role's permitted menus after a user logs in  
**So that** employees only see features relevant to their work

**Roles and menus:**
| Role | Default menus |
|------|---------------|
| Admin | All menus (Dashboard, Products, Stock, Sales, Customers, Reports, User Management, Settings) |
| Manager | Dashboard, Products, Stock, Sales, Customers (no User Management) |
| Salesman | Dashboard (limited), Sales (POS) |

**Actions:**
- After login, load the user's menus from the `user_menus` table
- Show only permitted menus in the sidebar navbar
- Directly visiting another menu's URL returns 403 Forbidden

**Slide note:** When a new user is created, menus are copied from `role_default_menus`.

---

## 3. Summary of Flowchart Steps (slide numbers)

| Step | Slide | User | Feature |
|------|-------|------|---------|
| 1 | Slide 1 | New shop owner | Registration + first admin |
| 2 | Slide 2 | Registered user | Login (active only) |
| 3 | Slide 3 | Logged-in user | "My Profile" view |
| 4 | Slide 4 | Logged-in user | "My Profile" update (except email) |
| 5 | Slide 5 | User who forgot password | Password reset via OTP |
| 6 | Slide 6 | Logged-in user | Logout |
| 7 | Slide 7 | Admin only | User list |
| 8 | Slide 8 | Admin only | Create new user |
| 9 | Slide 9 | Admin only | Update user |
| 10 | Slide 10 | Admin only | Delete user |
| 11 | Slide 11 | System | Active / inactive status |
| 12 | Slide 12 | System | Role-based menu access |

---

## 4. Tips for the Presentation

- Keep the **User Story** (As a / I want / So that) at the top of each slide
- Put a screenshot or wireframe sketch in the middle
- List "Actions" and "Result" at the bottom
- Slides 1–6 are common for all users
- Slides 7–10 are for Admin only (mark them with a red border)
- Slides 11–12 are for system rules

You can save this document as `Product_Engineering/user_journey_module2.md`.
