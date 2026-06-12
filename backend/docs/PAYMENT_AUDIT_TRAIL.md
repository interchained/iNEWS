# Payment Audit Trail Documentation

## Complete Transaction Flow with Audit Records

Every payment in the Interchained Hosting Platform creates a comprehensive audit trail for accounting and administrative purposes.

---

## 🔄 Payment Workflow

### Step 1: Invoice Creation
**Endpoint:** `POST /api/hosting/payments/create-invoice`

**Records Created:**
- ✅ `HostingPayment` record with status `pending`
- Contains: amount, currency, user_id, order_id, invoice metadata

**Stored In:**
- Redis key: `hosting:payment:{payment_id}`
- User index: `hosting:payments:{user_id}` (sorted set by timestamp)

**Data Captured:**
```python
{
    "id": "uuid",
    "user_id": "user_uuid",
    "amount": 50.00,
    "currency": "USD",
    "provider": "nowpayments",
    "provider_payment_id": null,  # Set after invoice created
    "status": "pending",
    "metadata": {
        "order_id": "deposit_abc123_xyz789",
        "invoice_url": "https://nowpayments.io/payment/...",
        "invoice_data": {...}  # Full NowPayments response
    },
    "created_at": "2025-10-28T05:00:00Z"
}
```

---

### Step 2: User Makes Payment
**User Action:** Clicks invoice URL, sends crypto payment

**NowPayments Updates:**
- Payment status transitions: `waiting` → `confirming` → `confirmed`
- We poll via `GET /api/hosting/payments/{payment_id}/status`
- Or receive webhook at `POST /api/hosting/payments/webhook`

---

### Step 3: Payment Confirmation
**Trigger:** Polling detects `payment_status: "confirmed"` or webhook received

**Records Updated:**
- ✅ `HostingPayment` status → `completed`
- ✅ `completed_at` timestamp set

**Transaction Created:**
- ✅ `HostingTransaction` record (type: `credit`)

**Stored In:**
- Redis key: `hosting:transaction:{tx_id}`
- User index: `hosting:transactions:{user_id}` (sorted set)

**Data Captured:**
```python
{
    "id": "tx_uuid",
    "user_id": "user_uuid",
    "type": "credit",
    "amount": 50.00,
    "balance_after": 150.00,
    "description": "Deposit from USD payment",
    "reference_id": "payment_uuid",  # Links to HostingPayment
    "metadata": null,
    "created_at": "2025-10-28T05:05:00Z"
}
```

---

### Step 4: Balance Credit (Atomic)
**Process:** USDx balance credited using Lua script (atomic operation)

**Records Updated:**
- ✅ `hosting:balance:{user_id}` fields updated:
  - `balance` += amount
  - `total_credited` += amount
  - `last_updated` = now

**Atomicity Guarantee:**
- Lua script ensures no race conditions
- All-or-nothing transaction
- Prevents double-crediting

---

## 📊 Query Audit Trail

### Get Payment History
```python
# Get all payments for user
GET /api/hosting/balance/history

Response:
{
    "balance": 150.00,
    "transactions": [
        {
            "id": "tx_uuid",
            "type": "credit",
            "amount": 50.00,
            "balance_after": 150.00,
            "description": "Deposit from USD payment",
            "reference_id": "payment_uuid",
            "created_at": "2025-10-28T05:05:00Z"
        },
        {
            "id": "tx_uuid_2",
            "type": "debit",
            "amount": 12.50,
            "balance_after": 100.00,
            "description": "Initial payment for MyServer (monthly)",
            "reference_id": "server_provision_MyServer",
            "created_at": "2025-10-28T05:10:00Z"
        }
    ]
}
```

### Get Specific Payment
```python
# Lookup payment by ID
payment = await db.get_payment(payment_id)

# Access full details
{
    "id": payment_id,
    "user_id": user_id,
    "amount": 50.00,
    "status": "completed",
    "provider_payment_id": "np_12345",
    "created_at": "...",
    "completed_at": "...",
    "metadata": {
        "invoice_url": "...",
        "order_id": "..."
    }
}
```

---

## 🔐 Server Provisioning Audit Trail

When a user provisions a server, additional records are created:

### Step 1: Balance Deduction
**Transaction Created:**
- ✅ `HostingTransaction` (type: `debit`)
- Links to server via `reference_id`

### Step 2: Server Record
**Record Created:**
- ✅ `HostingServer` with status `provisioning`
- Contains: product specs, costs, billing cycle

**Data Captured:**
```python
{
    "id": "server_uuid",
    "user_id": "user_uuid",
    "name": "MyProductionServer",
    "status": "provisioning",  # → installing → online
    "product_slug": "s-2vcpu-4gb",
    "cpu": 2,
    "ram": 4.0,
    "storage": 80,
    "monthly_cost": 24.00,
    "hourly_cost": 0.0357,
    "balance_reserved": 23.14,  # Reserved for future billing
    "billing_cycle": "monthly",
    "droplet_id": 123456789,  # DigitalOcean droplet ID
    "ip_address": "192.168.1.1",
    "region": "nyc3",
    "metadata": {
        "initial_tx_id": "tx_uuid",
        "product_name": "Performance",
        "droplet_data": {...}
    },
    "created_at": "2025-10-28T05:10:00Z",
    "provisioned_at": "2025-10-28T05:11:00Z"
}
```

### Step 3: Provisioning Failure Handling
**If provisioning fails:**
- ✅ Server status → `error`
- ✅ Refund transaction created (type: `refund`)
- ✅ Balance restored atomically

---

## 📋 Administrative Queries

### Total Revenue
```redis
# Sum of all completed payments
HGET hosting:balance:{user_id} total_credited
```

### Total Spending
```redis
# Sum of all server costs
HGET hosting:balance:{user_id} total_spent
```

### Payment Reconciliation
```python
# All payments by status
pending_payments = await db.get_payments_by_status("pending")
completed_payments = await db.get_payments_by_status("completed")
failed_payments = await db.get_payments_by_status("failed")
```

---

## 🔍 Audit Trail Benefits

1. **Full Traceability:** Every dollar tracked from invoice → payment → balance → spending
2. **Refund Support:** Failed provisions automatically refund with transaction record
3. **Accounting Ready:** Transaction ledger suitable for financial reporting
4. **Dispute Resolution:** Complete payment metadata for user support
5. **Atomic Operations:** No race conditions, no double-charging
6. **Historical Records:** Sorted sets maintain chronological order

---

## 🎯 Key Features

- ✅ Invoice creation records
- ✅ Payment status tracking
- ✅ Webhook verification
- ✅ Atomic balance operations
- ✅ Transaction ledger
- ✅ Server provisioning trail
- ✅ Automatic refunds on errors
- ✅ Reference linking (payment → transaction → server)
- ✅ Queryable by user, status, date range
- ✅ Full metadata preservation

---

## 🛠️ Testing

Test balance was added with complete audit trail:
```bash
python backend/scripts/add_test_hosting_balance.py
```

This creates:
1. HostingPayment record (completed)
2. HostingTransaction record (credit)
3. Updated balance (atomic)

All queryable via API endpoints for verification.
