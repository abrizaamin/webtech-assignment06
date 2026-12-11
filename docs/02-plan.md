# Project Plan - Expense Splitter Web App

## 1. Tasks, priorities and time

This is my task list in the order I plan to do it. Tasks 1 to 10 are needed for the MVP. Tasks 11 and 12 are extras, so I will only try them if there is time left at the end.

| # | Task | Priority | Time | Status |
|---|---|---|---|---|
| 1 | Set up the repo, write `01-approach.md` and `02-plan.md` | Must have | 1 hr | Done |
| 2 | Create the Next.js + Tailwind project | Must have | 0.5 hr | Pending |
| 3 | Write the split and debt simplification logic and check it with 5 test cases | Must have | 1 hr | Pending |
| 4 | Set up Supabase (project, PostgreSQL tables, login) | Must have | 1 hr | Pending |
| 5 | Make sign up, login and logout pages and protect the private pages | Must have | 1 hr | Pending |
| 6 | Make group creation and joining with an invite link or code | Must have | 1 hr | Pending |
| 7 | Make the add, edit and delete expense form (Equal and Exact split) | Must have | 1.5 hrs | Pending |
| 8 | Make the balances page, the "who pays whom" list and the Settle Up popup | Must have | 1.5 hrs | Pending |
| 9 | Make the history list with date, category and member filters | Must have | 1 hr | Pending |
| 10 | Check on mobile, deploy to Vercel and finish the docs | Must have | 1 hr | Pending |
| 11 | Export expenses to CSV | Nice to have | 0.5 hr | Optional |
| 12 | Chart for spending by category | Nice to have | 1 hr | Optional |

All the must-have tasks together come to about 10.5 hours. I put the split logic (task 3) before the database and screens on purpose. If the money math is wrong, everything else is wrong too, so I want to fix it first.

---

## 2. ER diagram

This shows how my tables are connected. PK means primary key and FK means foreign key.

```text
+------------------+       +---------------------+       +------------------+
|     profiles     |       |    group_members    |       |      groups      |
+------------------+       +---------------------+       +------------------+
| PK id (uuid)     |---<   | PK,FK group_id      |   >---| PK id (uuid)     |
|    name          |       | PK,FK user_id       |       |    name          |
|    email         |       |    joined_at        |       |    invite_code   |
+------------------+       +---------------------+       | FK created_by    |
        |                                                |    created_at    |
        |                                                +------------------+
        |                                                         |
        | (paid_by)                                               |
        v                                                         v
+------------------+       +---------------------+       +------------------+
|   settlements    |       |   expense_splits    |       |     expenses     |
+------------------+       +---------------------+       +------------------+
| PK id (uuid)     |       | PK id (uuid)        |   >---| PK id (uuid)     |
| FK group_id      |       | FK expense_id       |       | FK group_id      |
| FK paid_by       |       | FK user_id          |       | FK paid_by       |
| FK paid_to       |       |    owed_paisa (int) |       |    description   |
|    amount_paisa  |       +---------------------+       |    amount_paisa  |
|    settled_at    |                                     |    category      |
+------------------+                                     |    expense_date  |
                                                         +------------------+
```

How to read it:

- One user can be in many groups and one group has many users, so `group_members` sits in between.
- Every expense belongs to one group and has one person who paid it (`paid_by`).
- `expense_splits` keeps how much each person owes for an expense, so one expense can have many splits.
- A settlement is money going from one user (`paid_by`) to another (`paid_to`) inside a group.
- Every money column ends in `_paisa` and is an integer, so I don't have to worry about decimals.

---

## 3. Main user flows

### Flow A: Adding an expense

1. The user opens a group dashboard and clicks "+ Add Expense".
2. They fill in the description (for example "Dinner at Butt Karahi"), the amount in PKR (for example `4500`), the date, the category (Food, Rent, Fuel, Groceries, Utilities or Other) and who paid.
3. They pick how to split it:
   - Equal split: they choose which members are part of it and the app divides `amount_paisa` equally between them.
   - Exact split: they type the PKR amount for each member. The app checks that `sum(splits) === total_amount`, and the Save button stays disabled until it matches.
4. They click Save Expense. It gets saved in `expenses` and `expense_splits`, and the balances and suggested payments update right away.

### Flow B: Settling up

1. The user looks at the "Suggested Settlements" part of the group dashboard, for example "Sara pays Ali PKR 1,000".
2. They click "Settle Up" next to that payment. They can also click the general "Settle Up" button and choose the payer, receiver and amount themselves.
3. A popup opens with the payer (`Sara`), receiver (`Ali`) and amount (`1000`) already filled in.
4. They click Confirm Payment. A new row goes into `settlements`, the net balances update right away, and the payment shows up in History.

---

## 4. Wireframes (main screens)

### Screen 1: Groups dashboard (`/dashboard`)

```text
+-------------------------------------------------------+
| ExpenseSplitter                     [User Name] [Logout]|
+-------------------------------------------------------+
| My Groups                           [+ Create Group]  |
|                                                       |
| +-----------------------+  +------------------------+ |
| | Hostel Room 12        |  | Murree Trip            | |
| | 4 members             |  | 3 members              | |
| | You are owed PKR 2500 |  | You owe PKR 1000       | |
| +-----------------------+  +------------------------+ |
|                                                       |
| Have an invite code? [___________] [Join Group]       |
+-------------------------------------------------------+
```

### Screen 2: Group detail and balances (`/groups/[id]`)

```text
+-------------------------------------------------------+
| <- Back   Murree Trip   [Invite Code: MUR92X] [Copy]  |
+-------------------------------------------------------+
| [+ Add Expense]   [Settle Up]                         |
|                                                       |
| NET BALANCES              | SIMPLIFIED PAYMENTS       |
| - Ali:   +PKR 5,000       | - Usman -> Ali: PKR 4,000 |
| - Sara:  -PKR 1,000       |   [Mark Paid]             |
| - Usman: -PKR 4,000       | - Sara  -> Ali: PKR 1,000 |
|                           |   [Mark Paid]             |
+-------------------------------------------------------+
| HISTORY  [Filter: All Categories v] [Member v] [Date] |
| - 09 Dec | Hotel (Food/Stay) | Ali paid PKR 9,000 [E][D]|
| - 09 Dec | Fuel (Transport)  | Sara paid PKR 3,000[E][D]|
+-------------------------------------------------------+
```

### Screen 3: Add / edit expense popup

```text
+---------------------------------------+
| Add Expense                       [X] |
+---------------------------------------+
| Description: [Hotel Booking         ] |
| Amount (PKR): [9000                 ] |
| Category:    [Travel v] Date: [Today] |
| Paid By:     [Ali v]                  |
|                                       |
| Split Mode:  (o) Equal   ( ) Exact    |
| [x] Ali      PKR 3,000.00             |
| [x] Sara     PKR 3,000.00             |
| [x] Usman    PKR 3,000.00             |
| Remaining: PKR 0.00                   |
|                                       |
|              [Cancel] [Save Expense]  |
+---------------------------------------+
```

---

## 5. Testing plan (5 test cases I calculated by hand)

I worked out the answers on paper first. Later I will run the same inputs through my functions and compare.

**Test 1: Basic equal split and simplification (the example from the problem statement)**

- Input: 3 users (Ali, Sara, Usman). Ali pays PKR 9,000 (equal 3-way) and Sara pays PKR 3,000 (equal 3-way).
- By hand: the total is PKR 12,000, so each share is PKR 4,000. Net balances are Ali `+5000`, Sara `-1000`, Usman `-4000`.
- Expected: Usman pays Ali PKR 4,000 and Sara pays Ali PKR 1,000.

**Test 2: Leftover paisa**

- Input: PKR 100.00 (`10000` paisa) paid by `User_A` and split equally between `User_A`, `User_B` and `User_C` (sorted by ID).
- By hand: `10000 / 3 = 3333` with `1` left over. The first user gets `3334` paisa (PKR 33.34) and the other two get `3333` paisa (PKR 33.33).
- Expected: splits are `[3334, 3333, 3333]` and they add up to `10000`. Net balances are `User_A = +6666`, `User_B = -3333`, `User_C = -3333`.

**Test 3: Exact split check (one wrong input, one correct input)**

- Input A (wrong): the total is PKR 500 (`50000` paisa). The exact splits are Ali `30000` and Sara `15000`, which add up to `45000`.
- Expected A: it should be rejected with an error like "Splits must equal total amount; PKR 50.00 remaining".
- Input B (correct): Ali `30000` and Sara `20000`, which add up to `50000`.
- Expected B: it should be accepted and saved.

**Test 4: Part payment changes the balances**

- Input: start from Test 1 (Usman owes Ali PKR 4,000 and Sara owes Ali PKR 1,000). Then Usman records a settlement of PKR 2,500 paid to Ali.
- By hand: Usman is `-4000 + 2500 = -1500`. Ali is `+5000 - 2500 = +2500`. Sara stays at `-1000`.
- Expected: the suggested payments change to Usman pays Ali PKR 1,500 and Sara pays Ali PKR 1,000.

**Test 5: Circular debt cancels out**

- Input: Ali pays PKR 1,000 for Sara only (Exact: Sara 1000). Sara pays PKR 1,000 for Usman only (Exact: Usman 1000). Usman pays PKR 1,000 for Ali only (Exact: Ali 1000).
- By hand: Ali is `+1000 - 1000 = 0`, Sara is `+1000 - 1000 = 0`, and Usman is `+1000 - 1000 = 0`.
- Expected: all net balances are `0` and the suggested payments list is empty (`[]`), so everyone is settled.

## Stack Adjustment Note
Switched the frontend implementation from Next.js/TypeScript to plain HTML, CSS, and vanilla JavaScript (using the Supabase JS CDN) so every frontend file is straightforward to read, debug, and explain without build-step complexity.