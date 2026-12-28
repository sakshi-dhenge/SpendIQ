# Bank emails, on Android

From 1 January 2027 banks need not text payments of ₹500 or less, but they must email them. So SpendIQ can read a bank's
emails as well as its texts.

## Try it with no setup

In the sample month, Add → Bank emails opens a sample inbox, with one forged email in it. Nothing is read from a real
account.

## Read a real inbox

This needs a Google Cloud project of your own. It is free and needs no card.

1. In a Google Cloud project, turn on the Gmail API.
2. In Google Auth Platform, choose External, and add the scope `gmail.readonly`. In testing, add your Gmail address as a
   test user. In production, up to 100 people can use it before Google has reviewed it.
3. Create an Android client with the package `com.spendiq.app` and the SHA-1 of the key that signs your build. There is no
   key or secret to put in the app.

Then open Add → Bank emails in the app, with your own money and not the sample month, and choose a Gmail account. Up to
three accounts can be added.

## What to expect

- Google warns that it hasn't verified the app. Tap its "Go to" link.
- In testing, the permission ends after seven days, and you give it again.
- If you pick an account and Google never asks for permission, the page shows Google's error number. `Google 10` means
  the package or SHA-1 in step 3 doesn't match your build.

## What is read, and what is kept

- Emails are read only on the phone, straight from Google. No email goes to a server or to AI.
- The app asks Gmail for mail from known banks, and uses an email only when Google's own check says the bank sent it.
- It keeps the amount, place, date, reference, balance and card bill, and never the email itself.
- The page counts every email it opened. One tap stops it, ends the permission at Google, and removes what it added.

[PRIVACY.md](PRIVACY.md) has the rest, and [DATA.md](DATA.md) says how an email and a text about one payment become one
row.
