# Firebase setup for CTF admin editing

This portfolio is a static site. Firebase Authentication signs in the editor, and Cloud Firestore stores CTF entries. Public visitors can read entries; the Firestore rules allow writes only from the one configured Firebase Authentication UID.

## 1. Create and configure the Firebase web app

1. Create a Firebase project and add a Web app in the Firebase console.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create the admin account in **Authentication → Users**. Do not add public account creation to the site.
4. Copy the web app config values into `firebase-config.js`.
5. Copy the admin account's UID into `adminUid` in `firebase-config.js`.
6. Create a Cloud Firestore database.

## 2. Apply Firestore security rules

Before publishing, replace `REPLACE_WITH_ADMIN_AUTH_UID` in `firestore.rules` with the same admin UID, then publish these rules in **Firestore → Rules**. This server-side check is what protects the collection; the editor's UI check alone is not a security boundary.

The browser Firebase config is expected to be visible to visitors. Never put a service account key or Firebase Admin SDK credential in this folder.

## 3. Serve the site over HTTP

Open `index.html` through Firebase Hosting or another static web server. ES modules and Firebase browser SDK imports do not work reliably when opened as `file://` URLs.

Visit `portfolio.html` from the hosted site, choose **ADMIN LOGIN**, and sign in using the pre-created admin account. Add and delete CTF entries there. A non-admin can still read the published entries but cannot write to Firestore under the supplied rules. The initial sample rows are replaced by the live Firestore list once Firebase is configured.
