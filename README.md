# The Stacks — Home Library Manager

A responsive, dark premium-style personal library app.

## What's included
- First-run password creation (no preset password)
- Add, edit, delete and search books
- Categories and reading statuses
- Borrowing / return tracking
- Native browser barcode scanning where supported
- Book-cover photo attachment
- JSON backup export and import
- Local browser storage; no database or AI API required

## Run it
Open `index.html` in a modern browser, or deploy the folder as a static website using GitHub Pages or another static host. Camera access and barcode scanning generally require HTTPS or localhost.

## Your password
There is **no default password**. The first time you open the app, create one with at least 8 characters. Use that same password to unlock it later.

## Important privacy and storage notes
This no-API version stores books, cover images and a salted password hash in the browser's `localStorage` on the device/browser where you use it. It does not sync between devices and clearing browser site data can erase the collection. Export regular JSON backups.

The password screen is a basic personal-use lock, **not secure website authentication**. Because this is a static client-side app, someone with technical access to the site files or browser storage could bypass it. Do not use it for sensitive information. For genuine multi-device accounts and server-side protection, add a backend authentication/database service later.

## No external APIs
This version does not call Open Library, Google Books, an AI provider, or any other book-data API. Barcode scanning uses the browser's built-in `BarcodeDetector` when available. Cover photos are saved as images, but this build does not perform automatic OCR; without an OCR engine/model bundled locally, the title and author need to be entered manually. No photo is sent to an AI service.

## Suggested next upgrade
A fully offline OCR engine can be bundled locally in a later version. That would allow cover text extraction without an AI API, but it adds sizeable OCR language-model files to the project.
