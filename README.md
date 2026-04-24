# 📊 Data Analysis Pro: Premium Full-Stack Insights Platform

[![React](https://img.shields.io/badge/Frontend-React-61DAFB?logo=react&logoColor=white)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/Database-MySQL-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Data Analysis Pro** is a high-performance, full-stack web application designed for professional data exploration, cleaning, and visualization. Featuring a stunning glassmorphic interface and a robust Node.js backend, it transforms raw CSV/Excel files into actionable intelligence with a single click.

---

## ✨ Features

### 🚀 Advanced Analytics
- **Dynamic Previews**: Instant high-fidelity table views of any size dataset.
- **Statistical Summaries**: Detailed metrics including Mean, Standard Deviation, and Quartiles.
- **Outlier Detection**: interactive scatter plots to identify data anomalies instantly.

### 🧹 Professional Data Cleaning
- **Intelligent Filtering**: Precision exclusion of categorical values.
- **Null Handling**: Strategy-based missing data management (Fill or Drop).
- **Column Transformation**: renaming and dropping columns with a "Drafting" workflow.

### 🔗 Data Wrangling
- **Seamless Merging**: Combine datasets using a shared Key (Inner join logic).
- **Concatenation**: Vertical stacking of datasets for temporal or regional analysis.

### 🔐 Security & History
- **Modern Auth**: Secure JWT-based registration and login system with 3D-tilt login card.
- **Analysis Audit**: persistent history tracking via MySQL to audit all previous uploads and transformations.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, Framer Motion (Animations), Recharts (Visualization), Lucide React (Icons).
- **Backend**: Node.js, Express, Multer (File Handling), XLSX/CSV-Parse (Data Engine).
- **Database**: MySQL (History & User Persistence).

---

## 🚦 Getting Started

### 1. Database Setup
Ensure you have MySQL installed and running. Create a database named `data_analysis` or follow the `.env` configuration.

### 2. Installation
Clone the repository and install dependencies for both the frontend and backend:

```bash
# Install Backend Dependencies
cd backend
npm install

# Install Frontend Dependencies
cd ../frontend
npm install
```

### 3. Environment Configuration
Create a `.env` file in the `backend` directory with following variables:
```env
DB_HOST=localhost
DB_USER=your_root
DB_PASS=your_password
DB_NAME=data_analysis
JWT_SECRET=your_secure_secret
PORT=5000
```

### 4. Running the App
Start both servers simultaneously:

```bash
# In backend directory
npm run dev

# In frontend directory
npm run dev
```

The app will be live at `http://localhost:5174`.

---

## 📸 Screenshots
*(Animations and High-Fidelity UI are best experienced live)*

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---
*Developed with ❤️ for Professional Data Scientists.*