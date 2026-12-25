# CleanMeta (AuraClean)

**Browser-based image metadata inspection and privacy sanitization prototype**

The repository contains AuraClean, a React application for exploring image provenance indicators, reviewing metadata, creating sanitized image copies and storing selected images in a local encrypted vault.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

## Features

- Inspect C2PA/JUMBF indicators, EXIF/XMP text markers and AI-related metadata.
- Visualize pixel residuals and heuristic watermark/provenance signals.
- Strip selected JPEG/PNG metadata or create a re-encoded sanitized copy.
- Review before/after reports; download individual files or export a ZIP with an audit manifest.
- Generate synthetic sample images for demonstration without using personal photos.
- Save image data to an IndexedDB vault encrypted with a user-supplied passphrase.

## Important limitations

This is an experimental inspector, not a certified provenance verifier.

- Metadata signatures and filenames are used as indicators; the current C2PA parser does not cryptographically validate manifest signatures or certificate chains.
- Watermark scores are heuristics, not official SynthID or Meta Content Seal detectors. They cannot reliably establish AI origin, authenticity, or absence of a watermark.
- The frequency visualization includes a simulated heatmap; it is not a verified forensic spectrum.
- The metadata-only path retains compressed image data for supported JPEG/PNG inputs, but removing metadata can affect orientation, color profiles or provenance. Other formats may be re-encoded.
- Deep cleaning can change pixels and re-encode images. There is no guarantee of watermark removal, exhaustive metadata removal or 100% quality preservation.
- Keep originals, inspect output carefully, and process only content you are authorized to modify. Do not use altered provenance as proof that an image is authentic.

## Architecture

~~~mermaid
flowchart LR
  A[Local image files] --> B[Inspection engine]
  B --> C[Batch queue and report]
  C --> D[Sanitization engine]
  D --> E[Individual or ZIP export]
  D --> F[Encrypted browser vault]
~~~

| Module | Responsibility |
| --- | --- |
| `provenanceEngine.ts` | Marker extraction, metadata summaries and heuristic image analysis |
| `sanitizerEngine.ts` | JPEG/PNG metadata processing and image re-encoding |
| `vaultEngine.ts` | IndexedDB storage and Web Crypto encryption/decryption |
| `sampleData.ts` | Synthetic demonstration fixtures |

## Local encrypted vault

Image bytes are encrypted with AES-256-GCM, using PBKDF2 with 100,000 iterations and a randomized salt for passphrase-based key derivation. The vault stores encrypted image bytes in IndexedDB and supports exporting encrypted records. Record metadata (such as names and timestamps) is stored separately in readable form, so the vault is not a zero-knowledge store for all information.

Use a strong unique passphrase, keep encrypted backups and remember that browser storage can be cleared.

## Getting started

Prerequisites: a current Node.js LTS (Node 22 or 24 recommended for Vite 8), npm or Bun, Git and a modern browser supporting Canvas, IndexedDB and Web Crypto.

~~~bash
git clone https://github.com/om-3/CleanMeta.git
cd CleanMeta
npm install
npm run dev
~~~

Open http://localhost:3000. The inspected core inspection, sanitization and vault workflows run client-side; no Gemini API key is required for these workflows. The repository includes an AI Studio environment template for optional integrations. Never place real keys in shared files.

## Build and checks

~~~bash
npm run lint
npm run build
npm run preview
~~~

The production build is generated in `dist/`. Use localhost or HTTPS for APIs that require a secure context.

## Project structure

~~~text
src/
  App.tsx                         App state and batch processing flow
  components/                     Upload, queue, inspector and vault interfaces
  utils/provenanceEngine.ts       Metadata and pixel analysis
  utils/sanitizerEngine.ts        Image sanitization
  utils/vaultEngine.ts            Encrypted local storage
  utils/sampleData.ts             Synthetic test fixtures
vite.config.ts                    Vite configuration
package.json                      Scripts and dependencies
~~~

## Next steps

- Integrate a standards-compliant C2PA verification library.
- Validate analysis against independently labeled test data and quantify false positives and negatives.
- Add regression tests for supported image formats, orientation, color profiles, vault encryption and export.
- Improve format consistency and distinguish verified results from heuristic visualizations.

Repository-wide licensing and distribution terms have not been established in a root license file.
