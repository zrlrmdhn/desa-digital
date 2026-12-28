# Desa Digital — Stage 1

Starter frontend for a village administration and public-service application.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (normally http://localhost:5173).

## Production build
```bash
npm run build
npm run preview
```

## Stage 1 scope
- Responsive modern dashboard shell
- Sidebar navigation and mobile navigation
- Dashboard overview with clearly labelled demonstration data
- Initial page shells for residents, regions, letters, complaints, announcements and reports
- Login screen shell (not yet connected to authentication)

## Important
This is a frontend foundation only. Demonstration values are placeholders and must not be used as real village records. Firebase Authentication, Firestore, security rules, and the selected free storage alternative are planned for later stages. Do not enter real NIK, KK, or personal documents in this prototype.

## Next stage
Configure a Firebase project, add Firebase SDK, implement sign-in, and establish secure role-aware data access. File storage will use a replaceable adapter and a genuinely free provider/configuration; no paid billing is enabled by this starter.
