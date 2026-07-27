# 🇮🇳 BharatSharan — Blockchain-Based Identity & Aid Management System

> A Government of India initiative under the Ministry of Home Affairs for transparent, tamper-proof identity management and humanitarian aid distribution for migrants and refugees using Ethereum blockchain.

![Solidity](https://img.shields.io/badge/Solidity-0.8.17-blue)
![React](https://img.shields.io/badge/React-18-61DAFB)
![Ethereum](https://img.shields.io/badge/Ethereum-Ganache-orange)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📌 Overview

BharatSharan is a decentralized application (DApp) with **3 role-based portals**:

| Portal | Role | Access |
|--------|------|--------|
| 🧑‍🤝‍🧑 Refugee Portal | Migrants & Refugees | Self-register, upload documents, submit aid requests |
| 🏛️ Government Portal | Ministry of Home Affairs | Verify refugees, approve requests, assign NGOs |
| 🤝 NGO Portal | Aid Organizations | View assignments, fulfill or decline requests |

---

## 🛠️ Tech Stack

- **Smart Contract** — Solidity 0.8.17, Truffle, Ganache
- **Frontend** — React 18 + Vite, Tailwind CSS, Framer Motion
- **Blockchain** — Ethereum (local), Ethers.js v6, MetaMask
- **Testing** — Vitest + fast-check (property-based testing)
- **PDF** — jsPDF + jspdf-autotable

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Truffle: `npm install -g truffle`
- Ganache (desktop app or CLI)
- MetaMask browser extension

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/bharatsharan.git
cd bharatsharan
```

### 2. Install root dependencies
```bash
npm install
```

### 3. Start Ganache
Open Ganache desktop app. Set port to **7545**, network ID **5777**.

### 4. Deploy the smart contract
```bash
truffle migrate --network ganache
```
Note the deployed contract address from the output.

### 5. Update contract address
Edit `Frontend/src/contracts/RefugeeSystem.json` — update the `"address"` field with your deployed address.

### 6. Seed dummy data (optional)
```bash
truffle exec scripts/seed.js --network ganache
```
This adds 8 refugees, 3 NGOs, aid requests, and approvals.

### 7. Install frontend dependencies
```bash
cd Frontend
npm install
```

### 8. Run the frontend
```bash
npm run dev
```
Open `http://localhost:5173`

---

## 🦊 MetaMask Setup

1. Install MetaMask browser extension
2. Add custom network:
   - Network Name: `Ganache`
   - RPC URL: `http://127.0.0.1:7545`
   - Chain ID: `1337`
   - Currency: `ETH`
3. Import Ganache accounts using their private keys:

| Account | Role |
|---------|------|
| Account 0 | Government (deployer) |
| Account 1 | NGO — Red Cross India |
| Account 2 | NGO — UNHCR India |
| Account 3 | Refugee — Priya Mehta |
| Account 4 | Refugee — Mohammed Iqbal |

---

## ✨ Features

- ✅ Role-based access control enforced by smart contract
- ✅ Refugee self-registration + government-side registration
- ✅ Document verification using SHA-256 hashing (only hashes on-chain)
- ✅ Aid request lifecycle: Submit → Approve + Assign NGO → Fulfill/Decline
- ✅ QR code generation for refugee identity cards
- ✅ PDF report export with India government branding
- ✅ Status timeline (Registered → Verified → Requested → Approved → Fulfilled)
- ✅ Notification system for refugees
- ✅ Search & filter in government portal
- ✅ 37 property-based tests passing

---

## 🧪 Run Tests

```bash
cd Frontend
npm run test:run
```

---

## 📁 Project Structure

```
bharatsharan/
├── contracts/
│   └── RefugeeSystem.sol          # Main smart contract
├── migrations/
│   └── 2_deploy_contracts.js
├── scripts/
│   └── seed.js                    # Dummy data seeder
├── Frontend/
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/            # Navbar, QRModal, Spinner, StatusTimeline
│       ├── pages/
│       │   ├── LandingPage.jsx
│       │   ├── refugee/           # RefugeePortal
│       │   ├── government/        # GovernmentPortal
│       │   └── ngo/               # NGOPortal
│       └── utils/                 # web3, roles, validation, formatting, pdf
└── truffle-config.js
```

---

## 📄 License

MIT — free to use for educational purposes.

---

*Built as a Final Year Engineering Project — B.E. Information Technology*
