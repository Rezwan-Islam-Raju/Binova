# Module 2 — User Journey Flowchart (Mermaid)

```mermaid
flowchart TD
    %% Start
    A[Start: App opened] --> B{Open a new shop?}

    %% Registration branch
    B -- Yes --> C[Registration: shop name + email + password]
    C --> D[Tenant created: status = active]
    D --> E[First user created: role = admin, status = active]
    E --> F[Welcome email sent (background)]
    F --> G[Redirect to login page]

    %% Login branch
    B -- No --> G[Login page: email + password]

    %% Login flow
    G --> H{User found?}
    H -- No --> I[Error: "Email or password is incorrect"]
    I --> G
    H -- Yes --> J{User status?}
    J -- inactive --> K[Access blocked: "Your account is inactive"]
    K --> G
    J -- active --> L{Tenant status?}
    L -- inactive --> M[Access blocked: "Your shop is inactive"]
    M --> G
    L -- active --> N[Generate JWT token → Dashboard]

    %% Dashboard / Profile
    N --> O[View own profile]
    O --> P[Update name / password]
    P --> Q[Email cannot be changed]
    Q --> N

    %% Forgot password
    N --> R[Forgot password?]
    R --> S[Enter email → OTP sent]
    S --> T[Verify OTP]
    T --> U[Set new password]
    U --> G[Return to login page]

    %% Logout
    N --> V[Logout]
    V --> W[Token added to blacklist → Login page]
    W --> G

    %% Admin only section
    subgraph Admin Only [Only Admin]
        N --> X[View user list]
        X --> Y{New user?}
        Y -- Yes --> Z[Create user: role + status]
        Y -- No --> AA[Select user → Edit / Delete]
        AA --> AB[Update name / role / status]
        AB --> X
        Z --> X
        AA --> AC[Delete user]
        AC --> X
    end

    %% Styling
    style A fill:#e1f5fe,stroke:#01579b
    style C fill:#fff3e0,stroke:#e65100
    style G fill:#f3e5f5,stroke:#4a148c
    style N fill:#e8f5e9,stroke:#1b5e20
    style K fill:#ffebee,stroke:#b71c1c
    style M fill:#ffebee,stroke:#b71c1c
    style X fill:#fff3e0,stroke:#e65100
    style Z fill:#fff3e0,stroke:#e65100
```

---

## Summary of User Journey Steps

| Step | Screen | User | What they do |
|------|--------|------|--------------|
| 1 | Registration | New shop owner | Create shop + first admin user |
| 2 | Login | Registered user | Login with email + password |
| 3 | Profile view | Logged-in user | View own name, email, role, status |
| 4 | Profile update | Logged-in user | Update name & password (except email) |
| 5 | Password reset | User who forgot password | OTP to email → set new password |
| 6 | Logout | Logged-in user | End session → return to login page |
| 7 | User list | Admin only | View all users of own shop |
| 8 | Create user | Admin only | Create new user (role + status) |
| 9 | Update user | Admin only | Change name / role / status |
| 10 | Delete user | Admin only | Delete user account |

---

## File location

This diagram is saved in `Product_Engineering/user_journey_module2.md`. Open it in a viewer that supports Mermaid to see the flowchart.
