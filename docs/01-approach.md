# Approach Document - Expense Splitter Web App

## 1. Understanding the problem

Think about a hostel room, a weekend trip to Murree, or a group of coworkers ordering lunch. Someone always ends up paying for the rent, the fuel, the groceries or the food, and the rest of the group owes them money. Most people track this in a WhatsApp group, and honestly it falls apart quickly. Messages get buried, people forget what they owe, and then somebody has to send the awkward reminder. This app is meant for exactly these groups: hostel students, friends on trips and coworkers who share meals.

I had to assume a few things to keep the project realistic. Every expense inside one group is in PKR. Everyone has internet and a phone or laptop with a browser. And the people in a group trust each other enough to enter honest expenses and pay one another outside the app, using JazzCash, Easypaisa, bank transfer or plain cash.

There are also three things I decided not to build.

- Payments inside the app. Payment gateways need a merchant account and charge fees, and that breaks my free-tier rule and makes the project far too big. The app only shows who owes whom. People pay outside and then press "Settle Up".
- Multiple currencies. It needs a live exchange rate API, and a hostel or trip group doesn't need it anyway.
- Recurring bills. It's too much for a 3-day MVP. Someone can just enter the rent by hand each month.

## 2. Tech stack

For every big choice I compared two free options before picking one.

For the frontend I looked at Next.js (App Router) with Tailwind CSS against plain HTML, CSS and JS. Plain HTML is easier to start and has no build step. But my app needs split forms, filtered lists and mobile screens, and that gets messy with raw DOM code. React components and Tailwind make it a lot easier, so I went with Next.js and Tailwind.

For the backend, database and login I compared Firebase and Supabase. Firebase has a nice free tier and simple login. The problem is that expense splitting is very relational: users belong to groups, one expense has many splits, and a settlement connects two users. Supabase gives me PostgreSQL with foreign keys, and that keeps orphan records out better than a NoSQL database would. So Supabase it is.

For hosting I compared Render and Vercel. Render's free plan puts the app to sleep when nobody is using it, which is annoying. Vercel is built for Next.js and deploys from GitHub with almost no setup, so I picked Vercel.

## 3. Build order

1. Planning and data design (in the `docs/` folder). I want the tables, the split math and the wireframes decided before I write any code.
2. Core math functions in plain TypeScript: equal split, exact split check and debt simplification. I'll test these on their own first.
3. Supabase setup: tables, row-level security rules, and the sign-up and login pages.
4. Groups and invites. Users can create a group and join with an invite link or code.
5. Expenses and custom splits. Add, edit and delete an expense, with Equal and Exact split modes.
6. Balances and Settle Up. Show each person's balance, a simple "who pays whom" list and a Settle Up button.
7. History filters and deployment. Filter by date, category and member, test on mobile sizes, then deploy to Vercel.

Two parts worry me the most, which are the money math and the database permissions, so I want to deal with them early. The money math is covered in step 2 with unit tests, before there is any UI or database. For permissions (Row Level Security), a user should only see and edit expenses in groups they belong to. I'll test that right after I create the Supabase tables.

## 4. Data model

Here are the tables I plan to make:

```
profiles        id (same as Supabase Auth user), name, email
groups          id, name, invite_code, created_by, created_at
group_members   group_id, user_id, joined_at
expenses        id, group_id, paid_by, description, amount_paisa, category, expense_date, created_at
expense_splits  id, expense_id, user_id, owed_paisa
settlements     id, group_id, paid_by, paid_to, amount_paisa, settled_at
```

`group_members` is the table that links users and groups, and every money column is an integer.

I went back and forth on whether to keep a running balance in `group_members` or work it out from `expenses`, `expense_splits` and `settlements` each time. I decided to calculate it every time. A saved balance can easily go out of sync the moment someone edits or deletes an expense. A normal group only has a few dozen or maybe a few hundred expenses, so adding them up is quick, and I get one source of truth for free.

## 5. Money and calculation logic

First, how to store money. I compared normal JavaScript numbers with whole-number paisa (1 PKR = 100 paisa). Floats cause small errors, like `0.1 + 0.2 = 0.30000000000000004`, and that could break the check that the splits add up to the total. So everything will be stored as integer paisa. PKR 100.50 becomes `10050`.

Next, the leftover paisa. Say PKR 100 is split between 3 people. That is `10000` paisa, and divided by 3 it gives `3333` each with `1` left over. My rule is to sort the people by `user_id` and hand out one extra paisa to the first few people until the leftover is used up, so the result is `3334`, `3333`, `3333`. Is that fair? I think so. One paisa is basically nothing on a single bill, the order never changes so the numbers don't jump around when the page refreshes, and the total is still exact (`3334 + 3333 + 3333 = 10000`).

The debt simplification works like this:

1. Work out each member's net balance: (paid in expenses + paid in settlements) - (owed in splits + received in settlements). A positive number means they should get money back (creditor) and a negative number means they owe money (debtor).
2. Make two lists, debtors and creditors, and leave out anyone with a balance of `0`.
3. Take the biggest debtor and the biggest creditor. The transfer is `min(abs(debtor.balance), creditor.balance)`. Save "debtor pays creditor this amount", take that amount off both balances, and remove anyone who reaches `0`.
4. Keep going until both lists are empty.

Here is an example. Ali pays `9000`, Sara pays `3000` and Usman pays `0`. The total is `12000`, so each share is `4000`.

- Ali: 9000 - 4000 = +5000 (creditor)
- Sara: 3000 - 4000 = -1000 (debtor)
- Usman: 0 - 4000 = -4000 (debtor)

The biggest debtor is Usman (-4000) and the biggest creditor is Ali (+5000), so the transfer is min(4000, 5000) = 4000. Usman pays Ali PKR 4,000. Now Usman is at 0 and Ali is at +1000.

After that, the only debtor left is Sara (-1000) and the only creditor is Ali (+1000). The transfer is 1000, so Sara pays Ali PKR 1,000. Everyone is at 0 and we're done.

## 6. How I will use AI

The core thinking is mine. I came up with the problem breakdown, the database design, the paisa rounding rules and the test cases, so I know how the main logic works. For the more routine stuff I'll use AI (Gemini): Next.js starter code, Tailwind layouts, Supabase SQL queries and help when TypeScript or React throws an error I don't understand.

To get useful answers, every prompt will include my exact table and column names, a note that money is stored as integer paisa, and my existing helper functions, so the new code actually matches what I already have.

I won't just copy and paste whatever it gives me. Before I trust any generated code, I'll write 5 test cases in `02-plan.md` and calculate the answers by hand, then run the same numbers through the generated split and balance functions. For database code, I'll check by hand that every expense update confirms the splits add up to the total before it saves.

## 7. Risks

1. AI might add floating-point bugs. To avoid this I'll use integer paisa everywhere in the backend and helper functions, and only convert to PKR when showing a number on screen (`paisa / 100`).
2. Supabase free tier or login redirect problems on Vercel. I'll keep it simple with email and password sign-up, turn off email confirmation in Supabase Auth during development so testing is quick, and make sure the Vercel environment variables are set properly.
3. Someone edits or deletes an expense that other people depend on. The MVP needs members to be able to edit and delete, so I'll allow it and keep an `updated_at` time. Balances are calculated every time, so they update straight away and nothing gets corrupted.
4. Someone leaves a group while still owing money. I won't let anyone leave or be removed if their net balance isn't zero (`balance !== 0`). They have to settle up first.