# GATE Study OS (Jan 4, 2027 – Dec 31, 2028)

Offline-first, zero-dependency engineering dashboard for the **From-Zero → International ECE + Software Spine → GATE EC AIR <100 (2029)** plan.

## 1. Run Offline on Laptop (Zero Setup)
Double-click `index.html` in Chrome, Edge, or Brave. Every edit saves permanently to browser `localStorage`.

## 2. Install on Your Phone (Free via GitHub Pages)
1. Create a public GitHub repo (e.g., `gate-study-os`) and upload the entire folder (`index.html`, `css/`, `js/`).
2. Go to **Repo Settings → Pages → Source: Deploy from a branch (`main` / `/root`)**.
3. Open your GitHub Pages URL on your phone browser and tap **Add to Home Screen** — it launches full-screen with the thumb-friendly bottom navigation bar.

## 3. Enable Phone ↔ Laptop GitHub Commit Sync (Private Data)
1. Create a **separate PRIVATE repo** on GitHub (e.g., `gate-study-os-data`) and initialize it with a README so the `main` branch exists.
2. Go to **GitHub Settings → Developer Settings → Personal Access Tokens → Fine-grained tokens → Generate new token**.
   - **Repository access:** *Only select repositories* → pick `gate-study-os-data`.
   - **Repository permissions:** **Contents → Read and write**.
3. Open the app → **Themes & GitHub Sync** on both your laptop and phone, enter your Username, Private Repo (`gate-study-os-data`), and Token, and click **Save Config**.
4. Tap **Push Sync ↑** after studying on one device, and **Pull Sync ↓** before starting on the other. Your token stays strictly inside each device's local browser storage.