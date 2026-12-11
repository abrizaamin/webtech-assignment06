# EvenUp

EvenUp is a web app for splitting shared expenses in a group. I made it for roommates, friends and trips, where one person pays and everyone else owes them. It's built with plain HTML, CSS and JavaScript, and it uses Supabase for login and the database. All the money is in PKR. The app stores amounts as whole paisa so there are no rounding mistakes, and it works out the smallest number of payments needed to settle everyone up.

Live demo: https://evenup-expense-splitter-pink.vercel.app

## What it can do

You can sign up and log in with an email and password. Supabase handles the login, and `dashboard.html` and `group.html` check your session, so you can't open them if you aren't logged in.

You can create a group and invite people with a 6-character code. When a friend enters the code, they join the group.

When you add an expense, you can split it equally or put in exact amounts for each person. If an equal split leaves a few paisa extra, they are given out in the same order every time, so the answer never changes.

All the math is in `splitter.js`. It changes every PKR amount into integer paisa (1 PKR = 100 paisa) before it calculates splits, balances or settlements. Then it works out who owes whom and cuts down the number of payments needed to clear the group.

When someone pays another person back, they press Settle Up. The balances change straight away.

Row Level Security in the database makes sure you can only see the groups, expenses and settlements that belong to groups you are in.

## Built with

- HTML5, CSS3 and JavaScript (no framework)
- Supabase for PostgreSQL, login and Row Level Security
- Vercel for hosting

## Running it on your computer

1. Put your own Supabase URL and anon key in `config.js`.
2. Start a local server in the project folder with `python -m http.server 3000`.
3. Open `http://localhost:3000` in your browser.

I used Python's server because `npx serve` removed the `.html` from the address and lost the `?id=` part of the URL, so the group page wouldn't load.

## Project structure

```text
webtech-assignment06/
├── index.html          # login and sign-up page
├── dashboard.html      # your groups, create a group, join with a code
├── group.html          # one group: add expenses, settle up, balances, who pays whom
├── config.js           # sets up the Supabase client
├── splitter.js         # the math: paisa, net balances, debt simplification
├── style.css           # all the styling
├── docs/
│   ├── 01-approach.md  # the problem, the design and why I chose the tools
│   ├── 02-plan.md      # tasks, database design, flows and test cases
│   ├── 03-ai-log.md    # how I used AI and what I checked myself
│   └── 04-reflection.md# what I learned and what I would add next
└── README.md           # this file
```