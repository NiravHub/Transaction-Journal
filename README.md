# 💰 Transaction Journal

A modern, full-stack personal finance and transaction management web application built with **Node.js, Express, PostgreSQL, and Cloudinary**. Designed with a sleek **Soft Neomorphism** dark theme and built as an installable **Progressive Web App (PWA)** with native receipt sharing support.

Transaction Journal allows users to effortlessly track income and expenses, attach compressed receipt images, categorize payment methods, record transaction locations, search and filter history, and view comprehensive financial analytics.

---

## ✨ Features

### 📊 Dashboard & Analytics
- **Financial Overview**: Real-time summary displaying Total Transactions, Total Spent (💸), and Total Received (💰).
- **Payment Method Breakdown**: Visual summary of total expenditure and transaction counts grouped by payment method.
- **Quick Action Navigation**: Direct shortcuts to add transactions, view records, or manage profile settings.

### 💳 Transaction Management
- **Full CRUD Support**: Create, view, edit, and delete transactions with instant UI updates.
- **Dual Transaction Types**: Toggle between **Spent** and **Received** entries with dynamic form adaptations.
- **Customizable Payment Methods**: Native presets for popular UPI/digital methods (**GPay**, **Paytm**, **BHIM**, **POP UPI**) plus custom names for **Other** methods.
- **Location & Notes**: Optional location tagging (📍) and multi-line notes for detailed context.
- **Date-Only Precision**: Clean `YYYY-MM-DD` date picking with current-day auto-selection and future-date prevention.
- **Chronological Grouping**: Transactions automatically grouped and sorted by Month and Year.
- **Duplicate Prevention**: Backend rate-limiting guards against rapid duplicate submissions.

### 🔍 Search & Multi-Criteria Filtering
- **Debounced Instant Search**: Search across transaction titles, notes, and locations simultaneously.
- **Multi-Dimensional Filters**:
  - **Transaction Type**: All Types, Spent, Received
  - **Payment Method**: All Payments, GPay, Paytm, BHIM, POP UPI, Other
  - **Month**: January through December
  - **Year**: Dynamically loaded from user's recorded transaction history
- **Responsive Filter Experience**: Inline controls on desktop and an intuitive slide-up bottom sheet with active filter badges on mobile.

### 📷 Smart Receipt Attachments & Cloudinary Storage
- **Cloud Storage**: Secure receipt image hosting powered by Cloudinary.
- **Client-Side Compression**: High-resolution receipts are automatically resized (max 1600px) and compressed via HTML5 Canvas before uploading for fast mobile submissions.
- **Delivery Optimization**: Dynamic Cloudinary image transformation (`f_auto,q_auto,w_800`) for responsive and bandwidth-friendly previews.
- **Automated Lifecycle Cleanup**: Cloudinary images are automatically deleted when a receipt is replaced or when a transaction is deleted.

### 📱 Progressive Web App (PWA) & Mobile First
- **Installable**: Full Web App Manifest support with standalone display, dark theme styling (`#1c1c1e`), and high-resolution maskable icons.
- **Offline Static Caching**: Service Worker precaches core application assets for instant load times.
- **Web Share Target API**: Share receipt images directly from mobile gallery or camera apps into Transaction Journal using IndexedDB and server-side fallback pipelines.

### 🔐 Authentication & Security
- **User Registration & Login**: Password hashing via `bcrypt` (10 rounds).
- **Persistent Sessions**: Secure session management via `express-session` with PostgreSQL session storage (`connect-pg-simple`).
- **One-Click Demo Login**: Pre-seeded demo account allowing instant full-featured testing without creating an account.
- **Forgot Password & Token Reset**:
  - Generic responses to prevent username and account enumeration.
  - Cryptographically secure single-use tokens (`crypto.randomBytes(32)`) stored with SHA-256 hashing and 1-hour expiration.
  - Dedicated token verification and password update interfaces.
- **Protected Routes**: Backend authentication middleware enforcing strict user data isolation.

### 📦 Export Section
- **Dedicated Export Hub**: Integrated `/export` page section in the SPA navigation with infrastructure prepared for transaction data exports (CSV, Excel, PDF).

---

## 🛠️ Tech Stack

### Frontend
- **HTML5 & CSS3**: Custom responsive styling with Soft Neomorphism dark design system.
- **Vanilla JavaScript (ES6+)**: Modular Single-Page Application (SPA) architecture with History API routing.
- **PWA Technologies**: Service Worker API, Web App Manifest, Web Share Target API, IndexedDB, HTML5 Canvas API.

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **File Uploads**: Multer (in-memory buffer storage)
- **Session Management**: `express-session`, `connect-pg-simple`
- **Security & Cryptography**: `bcrypt`, Node.js `crypto`

### Database & Storage
- **Database**: PostgreSQL (`pg` connection pool)
- **Image Storage & CDN**: Cloudinary

### Performance & Deployment
- **Performance**: `@vercel/speed-insights`
- **Hosting Target**: Vercel / Node.js Server Environment

---

## 📂 Project Structure

```
transaction-journal/
├── config/
│   ├── cloudinary.js            # Cloudinary SDK configuration
│   ├── db.js                    # PostgreSQL connection pool setup
│   └── upload.js                # Multer configuration & Cloudinary buffer upload
├── controllers/
│   ├── authController.js        # User profile & financial aggregation logic
│   └── transactionController.js # Transaction CRUD, filtering & Cloudinary sync
├── middleware/
│   └── auth.js                  # Authentication validation middleware
├── public/
│   ├── css/
│   │   ├── dashboard.css        # Dashboard & analytics styles
│   │   ├── forms.css            # Form inputs, custom selects & buttons
│   │   ├── responsive.css       # Mobile responsiveness & bottom sheets
│   │   ├── style.css            # Base styles, CSS variables & typography
│   │   └── transactions.css     # Transaction cards & filter panel styles
│   ├── images/
│   │   ├── icon-192.png         # PWA application icon (192x192)
│   │   └── icon-512.png         # PWA application icon (512x512)
│   ├── js/
│   │   └── pwa.js               # Service worker registration & Web Share Target
│   ├── about.html               # About page redirect stub
│   ├── favicon.ico              # App favicon
│   ├── forgot-password.html     # Forgot password request page
│   ├── index.html               # Main Single-Page Application (SPA)
│   ├── login.html               # User login & demo login page
│   ├── manifest.json            # PWA Web App Manifest
│   ├── profile.html             # Profile page redirect stub
│   ├── register.html            # User registration page
│   ├── reset-password.html      # Password reset page (token-based)
│   └── sw.js                    # Service worker (static asset cache & share target)
├── routes/
│   ├── auth.js                  # Authentication, profile & password reset routes
│   └── transactions.js          # Transaction API endpoints
├── validators/
│   └── transactionValidator.js  # Request validation logic
├── .env.example                 # Template for environment variables
├── .gitignore                   # Git ignore patterns
├── index.js                     # Express application entrypoint & database init
├── package.json                 # Project dependencies and npm scripts
└── README.md                    # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **PostgreSQL** database instance
- **Cloudinary** account (for receipt image storage)

### 1. Clone the Repository

```bash
git clone https://github.com/NiravHub/transaction-journal.git
cd transaction-journal
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory (refer to `.env.example`):

```env
# PostgreSQL Database URL
DATABASE_URL=postgresql://username:password@localhost:5432/transaction_journal

# Express Session Secret
SESSION_SECRET=your_long_random_session_secret_here

# Cloudinary Credentials (Required for receipt image uploads)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Optional Server Port (Defaults to 3000)
PORT=3000
```

### 4. Start the Application

```bash
npm start
```

Open your browser and navigate to:

```text
http://localhost:3000
```

---

## 🌐 Production & Vercel Deployment

When deploying to **Vercel** or other serverless/cloud platforms:

1. **Environment Variables**: Add the following keys in your hosting provider's dashboard for both **Production** and **Preview** environments:
   - `DATABASE_URL`
   - `SESSION_SECRET`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
2. **Database Initialization**: The database schema (including `users`, `transactions`, `password_resets`, and `user_sessions` tables) and the default demo user are automatically initialized upon application boot.
3. **Receipt Upload Graceful Degradation**: If Cloudinary environment variables are not set, non-receipt transactions continue to work normally, and receipt uploads return an informative 503 response.

---

## 👨‍💻 Author

**Nirav Panwala**
- GitHub: [@NiravHub](https://github.com/NiravHub)

---

## ⭐ Support

If you found this project helpful or interesting, please consider giving it a ⭐ on [GitHub](https://github.com/NiravHub/transaction-journal)!
