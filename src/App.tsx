/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { UploadZone } from './components/UploadZone';
import { BatchQueue, QueueItemState } from './components/BatchQueue';
import { DeepInspectorModal } from './components/DeepInspectorModal';
import { EncryptedVaultModal } from './components/EncryptedVaultModal';
import { HowItWorksModal } from './components/HowItWorksModal';
import { ImageAnalysisReport, inspectImageFile } from './utils/provenanceEngine';
import { listVaultRecords } from './utils/vaultEngine';
import { PRESET_SAMPLES, createSampleFile } from './utils/sampleData';
import { ShieldCheck, Flame, Lock, Layers, Sparkles, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Theme state: follow system default, toggleable
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('auraclean_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  // Sync with document element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('auraclean_theme', theme);
  }, [theme]);

  // Main application states
  const [activeTab, setActiveTab] = useState<'inspector' | 'queue' | 'spectral' | 'vault'>('inspector');
  const [queue, setQueue] = useState<QueueItemState[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ImageAnalysisReport | null>(null);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [vaultCount, setVaultCount] = useState(0);
  const [vaultPassphrase, setVaultPassphrase] = useState('');

  // Refresh vault item count
  const refreshVaultCount = async () => {
    try {
      const records = await listVaultRecords();
      setVaultCount(records.length);
    } catch {
      // Ignore initial db load error
    }
  };

  useEffect(() => {
    refreshVaultCount();
  }, [isVaultOpen]);

  // Handle new incoming files (batch upload or drag & drop)
  const handleFilesSelected = async (files: File[]) => {
    const newItems: QueueItemState[] = files.map((file) => ({
      file,
      status: 'idle',
      progress: 0,
    }));

    setQueue((prev) => [...prev, ...newItems]);
    setIsProcessing(true);

    // Process files sequentially or in small parallel batches
    for (let i = 0; i < newItems.length; i++) {
      const file = newItems[i].file;

      // Update item to scanning
      setQueue((prev) =>
        prev.map((item) =>
          item.file === file ? { ...item, status: 'scanning', progress: 30 } : item
        )
      );

      try {
        const report = await inspectImageFile(file);

        setQueue((prev) =>
          prev.map((item) =>
            item.file === file
              ? {
                  ...item,
                  status: 'analyzed',
                  progress: 100,
                  report,
                }
              : item
          )
        );
      } catch (err: any) {
        setQueue((prev) =>
          prev.map((item) =>
            item.file === file
              ? {
                  ...item,
                  status: 'error',
                  progress: 0,
                  errorMessage: err?.message || 'Inspection failed',
                }
              : item
          )
        );
      }
    }

    setIsProcessing(false);
  };

  // Preset sample loader
  const handleLoadSample = async () => {
    // Pick the first sample (Gemini Imagen 3 with C2PA + SynthID)
    const sample = PRESET_SAMPLES[0];
    const file = await createSampleFile(sample.type, sample.name);
    await handleFilesSelected([file]);
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col font-sans transition-colors">
      {/* Top Bar Contract (3 zones, gap-8) */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'vault') setIsVaultOpen(true);
        }}
        queueCount={queue.length}
        vaultCount={vaultCount}
        theme={theme}
        setTheme={setTheme}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        onLoadSample={handleLoadSample}
      />

      {/* Main Single Page Centered Layout */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Hero Section with balanced headline */}
        <section className="text-center max-w-3xl mx-auto space-y-3">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50 text-balance">
            AI Provenance & Invisible Watermark Inspector
          </h1>

          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl mx-auto text-balance">
            Detect and inspect cryptographically signed <strong>C2PA Content Credentials</strong>,
            pixel-level <strong>Google SynthID</strong>, and <strong>Meta Content Seal</strong> invisible watermarks.
            Purge all metadata and watermark traces with <strong>100% original image quality preserved</strong>.
          </p>

          {/* Feature Badges / Highlights (Clean unboxed typographic layout) */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-neutral-500 dark:text-neutral-400 font-mono pt-2">
            <span>C2PA JUMBF Manifests</span>
            <span aria-hidden="true">·</span>
            <span>Google SynthID Detection</span>
            <span aria-hidden="true">·</span>
            <span>Meta Content Seal</span>
            <span aria-hidden="true">·</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-medium">100% Quality-Preserving Purifier</span>
            <span aria-hidden="true">·</span>
            <span>Local AES-256 Vault</span>
          </div>
        </section>

        {/* Upload & Dropzone Area */}
        <section className="w-full">
          <UploadZone
            onFilesSelected={handleFilesSelected}
            onLoadPreset={(file) => handleFilesSelected([file])}
            isProcessing={isProcessing}
          />
        </section>

        {/* Batch Queue & Forensic Processing Section */}
        {queue.length > 0 && (
          <section className="w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Batch Processing Queue</span>
                <span className="font-mono text-xs font-normal text-neutral-400">
                  ({queue.length} files)
                </span>
              </h2>
            </div>

            <BatchQueue
              queue={queue}
              setQueue={setQueue}
              onInspect={(rep) => setSelectedReport(rep)}
              onOpenVault={() => setIsVaultOpen(true)}
              vaultPassphrase={vaultPassphrase}
              setVaultPassphrase={setVaultPassphrase}
            />
          </section>
        )}

        {/* Informational Architecture Cards (When queue is empty) */}
        {queue.length === 0 && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                C2PA Content Credentials
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Audits signed JUMBF metadata manifests attached by OpenAI DALL·E 3, Google Imagen 3, and Adobe Firefly, detailing model parameters, timestamps, and digital certificates.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                SynthID & Invisible Watermarks
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Applies high-pass residual analysis and 2D spatial-frequency DCT inspection to detect invisible micro-perturbations from Google SynthID and Meta Content Seal.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                100% Quality-Intact Purifier
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Strips all metadata tags and neutralizes invisible watermark correlations with zero perceptual degradation. Export directly as ZIP or store in client-side AES-256 vault.
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-6 px-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
          <div>
            <span>AuraClean Privacy & Provenance Engine</span>
            <span className="mx-2">·</span>
            <span>Client-Side Local Execution</span>
          </div>

          <div className="flex items-center gap-4 text-xs font-sans">
            <button
              onClick={() => setIsHowItWorksOpen(true)}
              className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              How It Works
            </button>
            <span>·</span>
            <button
              onClick={() => setIsVaultOpen(true)}
              className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              Encrypted Vault ({vaultCount})
            </button>
          </div>
        </div>
      </footer>

      {/* Deep Forensic Inspector Slide-Over / Modal */}
      <DeepInspectorModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onUpdateReport={(updated) => {
          setSelectedReport(updated);
          setQueue((prev) =>
            prev.map((item) =>
              item.report?.fileName === updated.fileName
                ? { ...item, status: 'purified', report: updated }
                : item
            )
          );
        }}
      />

      {/* Encrypted Vault Modal */}
      <EncryptedVaultModal
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        vaultPassphrase={vaultPassphrase}
        setVaultPassphrase={setVaultPassphrase}
      />

      {/* Educational How It Works Modal */}
      <HowItWorksModal
        isOpen={isHowItWorksOpen}
        onClose={() => setIsHowItWorksOpen(false)}
      />
    </div>
  );
}
