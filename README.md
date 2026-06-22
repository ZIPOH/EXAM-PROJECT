# PropSpace

PropSpace is a full-stack property listing application for rental and sale listings. It includes account registration, secure login tokens, profile settings, password updates, public property search, and protected CRUD screens for the current user's listings.

## Run Locally

```bash
npm start
```

Open `http://localhost:3000`.

The frontend uses React 18 through browser CDN scripts, so keep internet access available when loading the UI.

## Project Features

- Public property feed with city and price filters.
- User registration with unique email and salted password hashing.
- Login with signed, expiring authorization tokens.
- Protected dashboard route in the frontend.
- Backend route guards for profile and listing management.
- Profile update for username, phone, and avatar URL.
- Password change that verifies the old password first.
- Create, read, update, and delete property listings.
- Backend ownership checks that block non-authors from updating or deleting listings.
- Modular backend layout: routes in `server/app.js`, controllers, services, repositories, and utilities.
- Frontend loading, empty, success, and error states.

## Data Storage

The app stores local development data in `data/db.json` so it works immediately on a fresh machine without a database install. The repository layer is isolated under `server/repositories`, which is the intended replacement point for a MongoDB/Mongoose implementation when a MongoDB URI is available.

## Required Submission Step

Create a public GitHub repository, push this project, then submit the repository URL using the project form from the PDF:

`https://forms.gle/iNVWSozYFX2BoKqaA`
