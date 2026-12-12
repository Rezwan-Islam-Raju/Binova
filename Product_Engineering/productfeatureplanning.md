# Module 2 — User and Role Management

Project: Binova (multi-tenant shop SaaS)
Module number: 2
Tables: `users`, `menus`, `user_menus`, `role_default_menus`, `password_reset_otps`, `token_blacklist`

---

## 1. User Roles / Actors

| Role | Who | What permissions they have |
|---|---|---|
| **Admin** | Tenant owner | Can create/update/delete/view all users of their own tenant. Can update their own profile, cannot change email. Can reset password. Can see all menus. |
| **Manager** | Tenant's manager | Can view some of the tenant's menus (per the Admin role's default menus). Can update their own profile, cannot change email. Can reset password. Cannot create/delete other users. |
| **Salesman** | Shop salesperson | Can only see menus used for sales/POS. Can update their own profile, cannot change email. Can reset password. Cannot view/create the user list. |

> **Rule:** A user can only view/edit data of their own tenant. Other tenants' users or data must not be accessible.

---

## 2. Feature List

| # | Feature name | Description | Priority | MVP |
|---|---|---|---|---|
| 1 | Registration (opening a shop) | Create a new tenant and the first admin user | Must | Yes |
| 2 | Login | Login with email + password; only `active` users can log in | Must | Yes |
| 3 | "My Profile" view | Logged-in user can view their own profile | Must | Yes |
| 4 | "My Profile" update | Can update name & password (email cannot be changed) | Must | Yes |
| 5 | Password reset (forgot password) | OTP sent to email, set new password | Must | Yes |
| 6 | Logout | Adds JWT token to blacklist | Must | Yes |
| 7 | User list | Admin only; can view all users of own tenant | Must | Yes |
| 8 | Create user | Admin only; create new user (select role, status) | Must | Yes |
| 9 | Update user | Admin only; update user's name/role/status (email cannot be changed) | Must | Yes |
| 10 | Delete user | Admin only; can delete a user | Should | Yes |
| 11 | User status (Active/Inactive) | Inactive users cannot log in | Must | Yes |
| 12 | Menu access control | Show/hide menus based on role | Must | Yes |

---

## 3. User Stories (Must-have)

| # | User Story |
|---|---|
| 1 | As a shop owner, I want to open a new shop so that I can run my business. |
| 2 | As a user, I want to log in with email & password so that I can see the dashboard. |
| 3 | As a user, I want to view my profile so that I can verify my information. |
| 4 | As a user, I want to update my name and password but not change my email. |
| 5 | As a user, I want to receive an OTP by email and set a new password when I forget my password. |
| 6 | As an Admin, I want to view the list of all users in my shop. |
| 7 | As an Admin, I want to create a new user (role: Admin/Manager/Salesman, status: Active/Inactive). |
| 8 | As an Admin, I want to change a user's role or status. |
| 9 | As an Admin, I want to delete a user. |
| 10 | As the system, inactive users must not be able to log in. |

---

## 4. API Endpoints (list only)

| # | Method | Path | Description | Authorization |
|---|---|---|---|---|
| 1 | POST | `/api/v1/auth/register` | Register new tenant & admin user | Public |
| 2 | POST | `/api/v1/auth/login` | Login, returns JWT | Public |
| 3 | POST | `/api/v1/auth/logout` | Token blacklist | Authenticated user |
| 4 | GET | `/api/v1/users/me` | View own profile | Authenticated user |
| 5 | PUT | `/api/v1/users/me` | Update own profile (name, password) | Authenticated user |
| 6 | POST | `/api/v1/auth/forgot-password` | Send OTP for password reset | Public |
| 7 | POST | `/api/v1/auth/reset-password` | Verify OTP and set new password | Public |
| 8 | GET | `/api/v1/users` | User list (own tenant only) | Admin only |
| 9 | POST | `/api/v1/users` | Create new user | Admin only |
| 10 | PUT | `/api/v1/users/{user_id}` | Update user (name, role, status) | Admin only |
| 11 | DELETE | `/api/v1/users/{user_id}` | Delete user | Admin only |
| 12 | GET | `/api/v1/menus` | Menu list (accessible per role) | Authenticated user |

---

## 5. Background Jobs (Heavy tasks)

| Job | Description |
|---|---|
| Password reset email | Send OTP to email for forgot password |
| Welcome email | Email after a new tenant registers |

---

## 6. Non-functional Requirements

- **Auth:** JWT (access + refresh), password bcrypt/argon2 hash
- **Multi-tenancy:** `tenant_id` filter on every request; client must not send tenant id separately (resolved from subdomain or JWT)
- **Permission:** Role-based access control (RBAC); Admin manages only their own tenant's users
- **Pagination:** Pagination on the user list
- **Email:** Console/Mailgun in development, SMTP in production
- **Rate limit:** Brute-force protection on login and registration
- **Security:** Case-insensitive unique email, email cannot be changed, inactive users blocked from login

---

## 7. Risks / Unstable Areas

| Area | Urgency |
|---|---|
| Tenant resolution | How to determine which tenant's user a request belongs to (subdomain vs header vs JWT claim) |
| Email delivery | Whether email works in development, which SMTP provider in production |
| Email lock on update | Whether the email-update-blocking logic lives in the router or service layer |

---

## 8. Summary (for README)

Binova Module 2 is the user and role management module of the multi-tenant shop software. It includes registration, login, "My Profile" view & update, password reset, logout, user list, user create/update/delete (Admin only), user status (Active/Inactive), and role-based menu access control. An admin can only manage users of their own tenant. Email cannot be changed.

---

## 9. Alembic Migration Order

1. `tenants`
2. `users`
3. `menus` (system level, no tenant_id)
4. `role_default_menus`
5. `user_menus`
6. `password_reset_otps`
7. `token_blacklist`
