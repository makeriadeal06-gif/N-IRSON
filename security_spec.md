# Security Specification: NØIRSON System Authentication & RBAC

This specification outlines the data invariants, test payloads, and rules required to secure the NØIRSON System Firestore database.

## 1. Data Invariants
1. **Self-Ownership only**: Standard users (`client`, `technician`, `manager`) can only read and write their own `/users/{userId}` documents where `{userId} == request.auth.uid`.
2. **Admin Wildcard**: Fully authenticated and verified administrators can read and list all profiles, and can write/deactivate profiles.
3. **Immutability of Key Fields**: Once created, `uid`, `email`, and `createdAt` cannot be modified.
4. **Role Lock**: Standard users cannot modify their own `role` or `permissions` fields during an update.
5. **Verified Email Constraint**: Write operations on users must require `request.auth.token.email_verified == true`.
6. **Temporal integrity**: `createdAt` must match `request.time` exactly upon creation.

---

## 2. The "Dirty Dozen" Malicious Payloads

The following payloads represent unauthorized writes or privilege escalations that must be rejected by the security rules:

### Payload 1: Unauthorized Creation (Identity Hijack)
- **Actor**: `request.auth.uid = "user_abc"`
- **Target Path**: `/users/user_xyz` (Different user id)
- **Action**: Create
- **Outcome**: `PERMISSION_DENIED`

### Payload 2: Self-Promotion (Role Spoofing)
- **Actor**: `request.auth.uid = "client_user"` (Role is 'client')
- **Target Path**: `/users/client_user`
- **Action**: Create/Update with `role: "admin"`
- **Outcome**: `PERMISSION_DENIED`

### Payload 3: Shadow Privilege Escalation (Modifying Permissions)
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users/client_user`
- **Action**: Update with `permissions: { "dashboard": true, "users": true }`
- **Outcome**: `PERMISSION_DENIED`

### Payload 4: Overwriting Immutable Field (`createdAt`)
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users/client_user`
- **Action**: Update changing `createdAt` from its initial value.
- **Outcome**: `PERMISSION_DENIED`

### Payload 5: Spoofing Creation Timestamp (`createdAt` != `request.time`)
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users/client_user`
- **Action**: Create with `createdAt: "2030-01-01T00:00:00Z"` (Future client timestamp)
- **Outcome**: `PERMISSION_DENIED`

### Payload 6: Deactivated Account Access
- **Actor**: `request.auth.uid = "disabled_user"` (where `active` was previously `false`)
- **Target Path**: `/users/disabled_user`
- **Action**: Any Write
- **Outcome**: `PERMISSION_DENIED` (Deactivated users cannot write)

### Payload 7: Injecting Extra Fields (Shadow Fields / Schema Poisoning)
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users/client_user`
- **Action**: Create with `extra_unauthorized_field: true`
- **Outcome**: `PERMISSION_DENIED`

### Payload 8: String Value Poisoning (Exceeding Bounds)
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users/client_user`
- **Action**: Update with a 50,000-character name.
- **Outcome**: `PERMISSION_DENIED`

### Payload 9: Invalid Role Assignment
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users/client_user`
- **Action**: Create with `role: "super-god-administrator"`
- **Outcome**: `PERMISSION_DENIED`

### Payload 10: Anonymous Write Try
- **Actor**: `request.auth` is null or anonymous
- **Target Path**: `/users/some_uid`
- **Action**: Create/Update
- **Outcome**: `PERMISSION_DENIED`

### Payload 11: Unverified Email Write
- **Actor**: `request.auth.token.email_verified` is false
- **Target Path**: `/users/user_uid`
- **Action**: Create/Update
- **Outcome**: `PERMISSION_DENIED`

### Payload 12: Wildcard Query Listing
- **Actor**: `request.auth.uid = "client_user"`
- **Target Path**: `/users` (Collection list query without filter)
- **Action**: List
- **Outcome**: `PERMISSION_DENIED`
