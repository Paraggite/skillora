# Skillora

MERN hackathon prototype for internal talent discovery. Includes an employee social feed and a company workforce-intelligence workspace.

## Current functionality

- One shared login form for employees and company users.
- Backend authenticates the email/password, reads the account role and returns the signed-in user.
- Frontend redirects `employee` accounts to `/home` and `company` accounts to `/company/overview`.
- Employee registration and company workspace registration remain separate entry points; both use the same `/api/auth/register` endpoint and MongoDB `User` collection.
- Employee and company routes are role-gated in the frontend. API endpoints that expose private data must also use backend authentication/role middleware.
- Company pages: overview, talent discovery, candidate comparison and workforce analytics.
- Employee pages: home feed, assessment, skills, explore, opportunities and profile.

## Run locally

Requirements: Node.js 18+ and MongoDB.

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGO_URI`, a long random `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173`.
3. Install dependencies:

   ```bash
   npm install
   npm install --prefix client
   npm install --prefix server
   ```

4. Start MongoDB.
5. Start both apps from the project root:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:5173/login`.

## Account creation

- Employee: choose **Create an employee account** on the common login screen. Employee onboarding requires employee ID, department and designation.
- Company: choose **Register a company**. Create the company workspace, then use the same common login page.
- After login, the server-provided `user.role` determines the destination. Do not select a role on the login form.

## API

- `POST /api/auth/register` — create employee or company account (`role` is `employee` or `company`).
- `POST /api/auth/login` — shared login; returns public user data including role and sets an HTTP-only cookie.
- `GET /api/auth/me` — current authenticated user.
- `POST /api/auth/logout` — clears the session cookie.
- `GET/POST /api/posts` — employee feed endpoints.

## Data and demo limitations

The provided eight-employee/two-project hackathon JSON is sample data, not verified real-world employee information. The UI may use it for a clearly labelled demo workforce. Do not present sample records, inferred skills, or illustrative numbers as verified employee facts. Assessments, resume parsing, evidence verification, robust skill scoring, project matching, file uploads and production-grade company tenancy still require implementation.

## Security notes before deployment

Use HTTPS, a strong `JWT_SECRET`, secure cookie settings, rate limiting, input validation, CSRF protection appropriate to the cookie setup, company membership/tenant scoping, and backend role checks on every private route. Frontend route guards are a navigation convenience, not a security boundary.
