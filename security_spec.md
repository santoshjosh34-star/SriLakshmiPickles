# Security Specification — Sri Lakshmi Pickles

## 1. Data Invariants
1. Customers browse categories, enabled products, public settings, custom translations, and **approved** reviews without signing in.
2. Customers can never read, list, update, or delete orders, enquiries, feedback, staff roles, or activity logs (strict PII isolation).
3. Customers can never modify product prices, sizes, inventory counts, categories, or site settings.
4. Customer-created orders must start in `status == 'new'`, `stockDeducted == false`, have `total >= 0`, `items.size() <= 50`, and server timestamp `createdAt == request.time`.
5. Customer-created reviews must start in `status == 'pending'` with empty `ownerReply` and rating between 1 and 5.
6. Only verified staff (`request.auth.token.email_verified == true` and either verified Master email or active `staff/{uid}` doc) may manage products, categories, orders, reviews, feedback, and enquiries.
7. Only verified `MASTER_ADMIN` may manage `settings/public`, `staff/{uid}`, `translations/custom`, and read `activityLogs`.
8. Activity logs are append-only: nobody can update or delete them via client SDK.
9. Order stock deduction executes atomically in a Firestore `runTransaction` by authenticated staff when confirming an order, ensuring stock never drops below zero.
10. Private login credentials, master access code, and recovery email addresses are never stored in Firestore or client source code.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated Product Price Tampering**: `update /products/mango-1 { sizes: [{ price: 1 }] }`
2. **Unauthenticated Order Listing (PII Scrape)**: `list /orders`
3. **Forged Pre-Confirmed Order**: `create /orders/ord-1 { ..., status: 'confirmed', stockDeducted: true }`
4. **Shadow Field Injection on Review**: `create /reviews/rev-1 { ..., status: 'approved', isVerified: true }`
5. **Unapproved Review Scrape**: `list /reviews` without `where('status', '==', 'approved')`
6. **Spoofed Admin Email (Unverified)**: `write /settings/public` with `email: 'srilakshmi.pickles.7@gmail.com', email_verified: false`
7. **Self-Assigned Role Escalation**: `create /staff/attackerUid { uid: 'attackerUid', role: 'MASTER_ADMIN', active: true }`
8. **ID Poisoning**: `create /orders/${'a'.repeat(300)} { ... }`
9. **Out-of-Range Rating**: `create /reviews/rev-2 { ..., rating: 99, status: 'pending' }`
10. **Forged Created Timestamp**: `create /enquiries/enq-1 { ..., createdAt: Timestamp(2020-01-01) }`
11. **Terminal Order Mutation by Non-Master**: `update /orders/ord-done { status: 'new' }` after `status == 'completed'`
12. **Activity Log Deletion**: `delete /activityLogs/log-1` even by Master Admin
