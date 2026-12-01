# NEXUS — Event Hosting & Ticketing Portal
**Turning Ideas Into Experiences**

Official single-page event registration, payment, and cryptographic QR ticketing platform for **Club Nexus**.

---

## Features

- **Editable Single-Page Home (`/`)**: Displays the active event poster, schedule, venue, live seat availability, and a modal registration flow.
- **Admin Event CMS (`/admin`)**: Allows authorized organizers to upload/replace event posters, update event details, toggle registration status, monitor revenue, and export attendee CSVs.
- **Server-Verified Razorpay Payments**: Initiates orders with database-enforced pricing and verifies payments via server-side HMAC-SHA256 signatures and webhooks.
- **Tamper-Proof QR Entry Passes**: Generates cryptographically signed QR tokens (`NXS.<uuid>.<hmac>`) upon payment confirmation, complete with downloadable PNG passes and lost-ticket recovery by USN + Email.
- **Venue QR Check-In Scanner (`/admin/scan`)**: Mobile-first camera scanner for event volunteers to verify ticket authenticity and prevent duplicate entries.

---

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS & Lucide Icons
- **Database, Auth & Storage**: Supabase (PostgreSQL, Supabase Auth, Storage)
- **Payments**: Razorpay
- **QR Code & Scanning**: `qrcode`, `html5-qrcode`, Node.js `crypto` (HMAC-SHA256)
- **Deployment**: Vercel

---

## Local Setup

1. **Clone the repository and install dependencies**:
   ```bash
   git clone [https://github.com/](https://github.com/)<your-username>/nexus-event-portal.git
   cd nexus-event-portal
   npm install
   
