# 🩸 BloodLink – Blood Donation Application

A community-driven platform that connects blood donors with people in need, making the donation process simple and efficient.

**Live URL:** https://blood-donation-client-plum.vercel.app/

## 🔑 Demo Login

| Role | Email | Password |
|---|---|---|
| Admin | junaynah@gmail.com | junaynah09876 |
| Volunteer | kothakoli0067@gmail.com | kothakoli |

## 🎯 Purpose

Finding a blood donor in an emergency can be difficult. BloodLink lets users register as donors, post donation requests, search donors by blood group and location, and manage everything from a role-based dashboard.

## ✨ Key Features

### Public
- Home page with banner, featured section, contact form and footer
- Browse pending blood donation requests
- Search donors by blood group, district and upazila

### Authentication and Security
- Registration and login with email and password (BetterAuth)
- Avatar upload using ImageBB
- JWT verification for private APIs
- Role-based access control
- Secrets stored in environment variables

### Donor 🩸
- View and update profile
- Create, edit, view and delete own donation requests
- See the 3 most recent requests on the dashboard
- Filter requests by status with pagination
- Update status from *in progress* to *done* or *canceled*

### Admin 🌐
- Statistics for total donors, funding and donation requests
- Block or unblock users
- Promote users to volunteer or admin
- Manage all donation requests

### Volunteer 🤝
- View and filter all donation requests
- Update donation status

### Funding
- Online donation through Stripe and funding history

### AI Chatbot 🤖
- Gemini-powered answers to basic blood donation questions
- Medical advice should always come from a healthcare professional

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) |
| Backend | Express.js |
| Database | MongoDB |
| Authentication | BetterAuth, JWT |
| Payment | Stripe |
| AI | Google Gemini |
| Deployment | Vercel |

## 📦 NPM Packages

**Client:** `next`, `react`, `react-dom`, `better-auth`, `tailwindcss`

**Server:** `express`, `mongodb`, `cors`, `dotenv`, `jsonwebtoken`

## ⚙️ Run Locally

```bash
# Client
git clone <client-repo-url>
cd <client-folder>
npm install
npm run dev

# Server
git clone <server-repo-url>
cd <server-folder>
npm install
npm run dev
```

## 🔐 Environment Variables

Create a `.env.local` file in the client and a `.env` file in the server. Use the same variable names as in your code.

```env
# Client (.env.local)
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_IMGBB_API_KEY=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
MONGODB_URL=
IMGBB_API_KEY=
GEMINI_API_KEY=

# Server (.env)
PORT=
NODE_ENV=
MONGODB_URI=
CLIENT_URL=
STRIPE_SECRET_KEY=
JWT_SECRET=
JWT_EXPIRES_IN=
```
