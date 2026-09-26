# 💰 Transaction Journal

A modern personal transaction management web application built with **Node.js, Express, PostgreSQL, and Cloudinary**.

Transaction Journal helps you securely store and organize your daily financial transactions with receipt images, notes, payment methods, and locations.

---

## ✨ Features

- 🔐 User Authentication
- 📊 Modern Dashboard
- ➕ Add Transactions
- ✏️ Edit Transactions
- 🗑️ Delete Transactions
- 📷 Upload Receipt Images
- ☁️ Cloudinary Image Storage
- 📍 Store Transaction Location
- 📝 Notes for Every Transaction
- 💳 Payment Method Tracking
- 🔍 Search Transactions
- 🎯 Advanced Filters
  - Transaction Type
  - Payment Method
  - Month
  - Year
- 📈 Payment Method Summary
- 👤 User Profile
- ℹ️ About Page
- 📱 Responsive Design

---

## 🛠️ Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript (Vanilla)

### Backend
- Node.js
- Express.js

### Database
- PostgreSQL

### Image Storage
- Cloudinary

### Authentication
- Express Session
- bcrypt

---

## 📂 Project Structure

```
transaction-journal/
│
├── controllers/
│   ├── authController.js
│   └── transactionController.js
│
├── middleware/
│   └── auth.js
│
├── public/
│   ├── css/
│   ├── images/
│   ├── js/
│   ├── about.html
│   ├── index.html
│   ├── login.html
│   ├── profile.html
│   └── register.html
│
├── routes/
│   ├── auth.js
│   └── transactions.js
│
├── uploads/
│
├── validators/
│   └── transactionValidator.js
│
├── .env
├── .gitignore
├── index.js
├── package.json
├── package-lock.json
└── README.md
```

---

## 🚀 Installation

### Clone the repository

```bash
git clone https://github.com/NiravHub/transaction-journal.git
```

### Open project

```bash
cd transaction-journal
```

### Install dependencies

```bash
npm install
```

### Create `.env`

```env
DATABASE_URL=your_database_url

CLOUDINARY_CLOUD_NAME=your_cloud_name

CLOUDINARY_API_KEY=your_api_key

CLOUDINARY_API_SECRET=your_api_secret

SESSION_SECRET=your_secret
```

### Start the application

```bash
npm start
```

Open your browser and visit:

```text
http://localhost:3000
```

### Vercel (Production / Preview)

The `.env` file is **not** deployed (it is gitignored). Vercel injects variables from the project dashboard only.

Receipt upload requires these **exact** names (same as `config/cloudinary.js` and `config/upload.js`):

| Variable | Required for |
|----------|----------------|
| `DATABASE_URL` | Database |
| `SESSION_SECRET` | Login sessions |
| `CLOUDINARY_CLOUD_NAME` | Receipt upload |
| `CLOUDINARY_API_KEY` | Receipt upload |
| `CLOUDINARY_API_SECRET` | Receipt upload |

In [Vercel](https://vercel.com) → your project → **Settings** → **Environment Variables**:

1. Add each variable using the values from your local `.env` (or Cloudinary dashboard).
2. Enable **Production** and **Preview** (not Development only).
3. **Redeploy** the latest deployment so functions pick up new variables.

If any of the three `CLOUDINARY_*` variables are missing in the deployment environment, the API returns **503** with *"Receipt upload is not available right now."*

---

## 📸 Screenshots

Add screenshots here:

- Login
- Dashboard
- Add Transaction
- Transactions
- Profile

---

## 🔮 Future Improvements

- Settings Page
- Export CSV/PDF
- PWA Support
- Analytics Dashboard
- Monthly Reports

---

## 👨‍💻 Author

**Nirav Panwala**

GitHub:  
https://github.com/NiravHub

---

## ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub.

---
