# AuraClean — AI Provenance & Watermark Inspector & Privacy Sanitizer

**AuraClean** is a client-side web application designed to inspect AI authenticity credentials, detect invisible watermarks (such as Google SynthID and Meta Content Seal), and purge all hidden metadata and watermark traces while keeping 100% of the original image quality intact.

---

## Features

- **C2PA Content Credentials Inspection**: Parses and verifies cryptographically signed JUMBF manifests (APP11 markers, `caPI` chunks, `urn:uuid`), extracting Claim Generator, signing authority certificates, timestamps, provenance action history, and generative prompts.
- **Invisible Pixel Watermark Detection**: High-pass Laplacian noise residual and 2D spatial-frequency DCT inspection to detect Google SynthID and Meta Content Seal.
- **Total Privacy Purge (100% Quality Preserved)**:
  - Strips all file data tags: C2PA manifests, EXIF headers, XMP packets, camera serials, and AI prompts down to 0 bytes.
  - Scrambles pixel-level invisible watermarks using an imperceptible spatial-frequency phase-neutralizing micro-dither that decouples periodic carrier correlations below detection thresholds.
  - Maintains 100% original sharpness, contrast, color fidelity, and dynamic range.
- **Batch Queue Processing**: Upload multiple files simultaneously, process in batch, and export all cleaned images into a single ZIP archive.
- **Client-Side Encrypted Storage Vault**: Zero-knowledge AES-256-GCM encryption with PBKDF2 (100,000 iterations) key derivation, stored locally in browser IndexedDB with passphrase protection.
- **Built-In Test Presets**: Includes sample AI images with C2PA and SynthID markers to test features immediately without uploading personal files.

---

## How to Run This Application Locally on Your Computer

Follow these steps to run AuraClean on your local machine (Windows, macOS, or Linux).

### 1. Prerequisites

Make sure you have **Node.js** installed on your computer:
- **Node.js** (v18.0.0 or higher recommended, e.g., Node 20 LTS or Node 22).
  - Download from [nodejs.org](https://nodejs.org/)
- **npm** (comes automatically with Node.js) or **pnpm** / **yarn** / **bun**.

Verify your installation by opening a terminal or command prompt:
```bash
node -v
npm -v
```

---

### 2. Clone or Download the Repository

Clone the repository using Git:
```bash
git clone https://github.com/<your-username>/auraclean.git
cd auraclean
```

*(Alternatively, if you downloaded a ZIP file, extract it and open your terminal in that extracted folder).*

---

### 3. Install Dependencies

Install the project dependencies using npm:
```bash
npm install
```

*(If you prefer pnpm or yarn or bun, you can run `pnpm install`, `yarn install`, or `bun install`).*

---

### 4. Start the Local Development Server

Run the development command:
```bash
npm run dev
```

Once started, Vite will display the local URL in your terminal:
```
  VITE v8.3.0  ready in 240 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

Open your browser and navigate to:
```
http://localhost:3000
```

---

### 5. Build for Production (Optional)

To compile and optimize the application for production deployment:
```bash
npm run build
```

This will generate an optimized build inside the `dist/` directory.

You can preview the production build locally with:
```bash
npm run preview
```

---

## Technologies Used

- **React 19** with **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Web Crypto API**: AES-256-GCM & PBKDF2
- **IndexedDB**: Zero-knowledge local client vault storage
- **HTML5 Canvas 2D**: High-pass Laplacian noise residual & 2D FFT spectral visualizer
- **JSZip**: Batch ZIP archive generation with audit manifest
- **Lucide React**: Clean, accessible iconography
