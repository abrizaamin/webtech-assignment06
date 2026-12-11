# AI Log for EvenUp

I used AI while building EvenUp, but mostly to talk through ideas, look over my code and help when I got stuck. I didn't ask it to build the app for me. Everything I kept, I tested on my own computer, and I also tried it with two different accounts to see if it really worked.

Here are the main times I used it.

## The database

At the start I didn't know how to set up the database for groups, different kinds of splits, settlements and invite codes. I also didn't want people to see data from groups they aren't in. So I asked for a PostgreSQL design with Row Level Security, and I asked how to keep money safe in JavaScript, since I had read that decimals can go wrong.

I ended up with 6 tables: profiles, groups, group_members, expenses, expense_splits and settlements. For money, I decided to store everything as whole numbers in paisa (1 PKR = 100 paisa), so there are no floating point errors. To test the security rules I went to the Supabase SQL Editor and tried to read one account's data from another account. It was blocked, so the rules worked.

## Leaving Next.js

I started with the Next.js boilerplate, but after a while I realised I didn't understand a lot of what was in it, and that made bugs hard to fix. So I asked how I could move everything to plain HTML, CSS and JavaScript and still keep Supabase for login and the database.

Now the project is just a few files: index.html, dashboard.html, group.html and config.js, plus splitter.js for the math and style.css for the design. Supabase comes from a CDN link. I went through the code afterwards and checked that I could follow every button click, query and function from start to end.

## The math in splitter.js

This part took the longest. I wanted splits to give the same answer every time, and I wanted the fewest possible payments when settling. I talked through what to do with leftover paisa, like when 1000 paisa is split between 3 people, and how to turn everyone's balance into the smallest number of payments.

I wrote toPaisa, formatPKR, calculateEqualSplits, calculateNetBalances and simplifyDebts. Then I tested the awkward cases, mostly the leftover paisa. The extra paisa is always given out in the same order, so the splits always add up to exactly what was paid.

## A routing problem and deploying

When I ran the site with `npx serve`, it removed the .html from the address and lost the `?id=...` part, so the group page wouldn't open properly. I asked why, and ended up using Python's server instead (`python -m http.server 3000`), which keeps the query string.

After that I put the site on Vercel. For login to work on the live site, I had to set the Site URL and Redirect URLs in Supabase to my Vercel address (`https://...vercel.app/**`).

## Renaming and final testing

The app was called HisaabSplit first, and I changed it to EvenUp. I used search and replace for the titles, headings and docs. Then I asked for a simple plan to test with two accounts.

I opened one normal window and one incognito window. I made a group called Sunday Dinner, joined it from the second account with the 6-character invite code, added a split expense and checked that both accounts showed the same balances. Last, I recorded a settlement and the balances went back to 0.00 PKR.