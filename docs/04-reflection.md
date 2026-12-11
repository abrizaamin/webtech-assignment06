# Reflection on EvenUp

Looking back, this project went better than I thought it would. I still ran into a few annoying problems, and there are things I would like to add if I had more time.

## What went well

The best decision was leaving the big framework and going back to plain HTML, CSS and JavaScript. When I used the DOM directly, I could see exactly where every request went, where the login check happened and what changed on the screen. That also made it much easier to explain my own code, which I didn't expect.

I also kept all the balance math inside `splitter.js`, away from the HTML and the Supabase queries. Because of that, the money logic stayed simple. The functions take numbers in and give numbers back, so I could test them without opening the browser at all.

Storing money in whole paisa was another good call. I didn't have to deal with things like `0.1 + 0.2` not equalling `0.3`, and the splits always added up to the exact total.

The thing that helped me the most was testing the live Vercel site with two accounts in two browser windows. It showed me problems that I would never have noticed alone. For example, I could check that a person who just joined a group showed up straight away in the dropdown when adding an expense. I could also see that a settlement really brought the balances back to zero.

## Problems I ran into

The first one was with `npx serve`. It took the `.html` off the address, and it also lost the `?id=` part when I went from `dashboard.html` to `group.html`. So the group page just hung and never loaded any data. It took me a while to work out that the server was the problem and not my code. I switched to `python -m http.server 3000`, which keeps the exact file name and the query string, and then it worked.

The second one was Row Level Security. A user should only see the groups they belong to, but a new user also has to find a group using its 6-character invite code so they can join it. Those two rules fight each other a bit. I set up the policies on `groups`, `group_members`, `expenses`, `expense_splits` and `settlements` so that being a member decides who can read and write. Then I tested joining with a second account to make sure it worked from start to end.

The third one was login on the deployed site. After I put the app on Vercel, Supabase kept sending me back to `localhost:3000`. The fix was to change the Site URL in Supabase Authentication to my Vercel address and add `https://<project>.vercel.app/**` to the Redirect URLs list.

## What I would add next

I would like to add splits by percentage or by shares (like 60% and 40%), next to the Equal and Exact options I have now. That would mean changing `splitter.js` and the add expense popup.

I would also let the person who created an expense edit or delete it, and then recalculate the balances properly. This one is a bit tricky because old balances depend on it.

Last, I think a one-click CSV or printable summary would be useful for trips and for hostel accounts at the end of a semester.