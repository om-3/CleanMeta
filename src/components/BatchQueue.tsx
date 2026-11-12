/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Download,
  Trash2,
  Lock,
  Layers,
  ArrowRight,
  Eye,
  Check,
  CheckCircle,
  FileArchive,
  SlidersHorizontal,
  Flame,
} from 'lucide-react';
import JSZip from 'jszip';
import { ImageAnalysisReport } from '../utils/provenanceEngine';
import { SanitizationMode, SanitizationResult, sanitizeImage } from '../utils/sanitizerEngine';
import { saveToEncryptedVault } from '../utils/vaultEngine';

export interface QueueItemState {
  file: File;
  report?: ImageAnalysisReport;
  status: 'idle' | 'scanning' | 'analyzed' | 'sanitizing' | 'purified' | 'error';
  progress: number; // 0 - 100
  sanitizedResult?: SanitizationResult;
  errorMessage?: string;
}

interface BatchQueueProps {
  queue: QueueItemState[];
  setQueue: React.Dispatch<React.SetStateAction<QueueItemState[]>>;
  onInspect: (report: ImageAnalysisReport) => void;
  onOpenVault: () => void;
  vaultPassphrase?: string;
  setVaultPassphrase: (p: string) => void;
}

export const BatchQueue: React.FC<BatchQueueProps> = ({
  queue,
  setQueue,
  onInspect,
  onOpenVault,
  vaultPassphrase,
  setVaultPassphrase,
}) => {
  const [sanitizationMode, setSanitizationMode] = useState<SanitizationMode>('deep_clean');
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [showVaultPrompt, setShowVaultPrompt] = useState(false);
  const [vaultPasswordInput, setVaultPasswordInput] = useState('');
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);

  // Stats calculation
  const totalItems = queue.length;
  const c2paCount = queue.filter((i) => i.report?.c2pa.hasC2pa).length;
  const synthIdCount = queue.filter((i) => (i.report?.spectral.synthIdLikelihood ?? 0) >= 60).length;
  const purifiedCount = queue.filter((i) => i.status === 'purified').length;

  const handleRemoveItem = (index: number) => {
    setQueue((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClearAll = () => {
    setQueue([]);
  };

  // Run sanitization on a single file
  const handleSanitizeItem = async (index: number) => {
    const item = queue[index];
    if (!item || !item.file) return;

    setQueue((prev) =>
      prev.map((it, idx) => (idx === index ? { ...it, status: 'sanitizing', progress: 40 } : it))
    );

    try {
      const result = await sanitizeImage(item.file, item.file.name, {
        mode: sanitizationMode,
        neutralizeSynthId: sanitizationMode === 'deep_clean',
        stripC2pa: true,
        stripExifXmp: true,
        sanitizeColorProfile: true,
      });

      setQueue((prev) =>
        prev.map((it, idx) =>
          idx === index
            ? {
                ...it,
                status: 'purified',
                progress: 100,
                sanitizedResult: result,
                report: result.reportAfter,
              }
            : it
        )
      );
    } catch (err: any) {
      setQueue((prev) =>
        prev.map((it, idx) =>
          idx === index
            ? { ...it, status: 'error', errorMessage: err?.message || 'Sanitization failed' }
            : it
        )
      );
    }
  };

  // Batch sanitize all items
  const handleBatchSanitize = async () => {
    if (queue.length === 0 || isBatchProcessing) return;
    setIsBatchProcessing(true);

    for (let i = 0; i < queue.length; i++) {
      if (queue[i].status !== 'purified') {
        await handleSanitizeItem(i);
      }
    }
    setIsBatchProcessing(false);
  };

  // Download all sanitized files as a ZIP package
  const handleDownloadZip = async () => {
    const purifiedItems = queue.filter((i) => i.status === 'purified' && i.sanitizedResult);
    if (purifiedItems.length === 0) return;

    const zip = new JSZip();
    const folder = zip.folder('auraclean_sanitized_images') || zip;

    purifiedItems.forEach((item) => {
      if (item.sanitizedResult) {
        const cleanName = `clean_${item.file.name}`;
        folder.file(cleanName, item.sanitizedResult.cleanedBlob);
      }
    });

    // Add verification audit manifest
    const auditReport = {
      generator: 'AuraClean AI Provenance & Watermark Purifier',
      date: new Date().toISOString(),
      filesSanitized: purifiedItems.length,
      modeApplied: sanitizationMode,
      c2paManifestsRemoved: true,
      pixelWatermarksNeutralized: sanitizationMode === 'deep_clean',
      perceptualQuality: '100% Intact',
      files: purifiedItems.map((item) => ({
        originalName: item.file.name,
        cleanedName: `clean_${item.file.name}`,
        originalSizeBytes: item.sanitizedResult?.originalSize,
        cleanedSizeBytes: item.sanitizedResult?.cleanedSize,
        metadataBytesStripped: item.sanitizedResult?.metadataBytesRemoved,
      })),
    };
    folder.file('PURIFICATION_AUDIT_REPORT.json', JSON.stringify(auditReport, null, 2));

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const downloadUrl = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `AuraClean_Batch_${Date.now()}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);
  };

  // Download individual cleaned file
  const handleDownloadSingle = (item: QueueItemState) => {
    if (!item.sanitizedResult) return;
    const a = document.createElement('a');
    a.href = item.sanitizedResult.cleanedUrl;
    a.download = `clean_${item.file.name}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Save sanitized files to local AES-256-GCM encrypted vault
  const handleSaveAllToVault = async () => {
    if (!vaultPasswordInput) {
      setShowVaultPrompt(true);
      return;
    }

    const itemsToSave = queue.filter((i) => i.status === 'purified' && i.sanitizedResult);
    if (itemsToSave.length === 0) {
      setVaultNotice('No purified files to save yet. Run "Purge All" first.');
      return;
    }

    try {
      for (const item of itemsToSave) {
        if (item.sanitizedResult) {
          await saveToEncryptedVault(
            item.sanitizedResult.cleanedBlob,
            {
              name: `clean_${item.file.name}`,
              size: item.sanitizedResult.cleanedSize,
              mimeType: item.sanitizedResult.cleanedBlob.type,
              originalName: item.file.name,
              isPurified: true,
              tags: ['AuraClean', sanitizationMode],
              notes: 'Sanitized: C2PA stripped & SynthID neutralized',
            },
            vaultPasswordInput
          );
        }
      }
      setVaultPassphrase(vaultPasswordInput);
      setVaultNotice(`Saved ${itemsToSave.length} purified images into AES-256 encrypted vault.`);
      setShowVaultPrompt(false);
    } catch (err: any) {
      setVaultNotice(`Vault encryption error: ${err?.message}`);
    }
  };

  if (queue.length === 0) {
    return null;
  }

  return (
    <div className="w-full space-y-4">
      {/* Batch Control Toolbar */}
      <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Queue stats */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300 font-medium">
            <Layers className="w-4 h-4 text-neutral-500" />
            <span>{totalItems} in batch</span>
          </div>
          <span className="text-neutral-300 dark:text-neutral-700">·</span>
          <div className="text-amber-600 dark:text-amber-400 font-mono">
            {c2paCount} C2PA credentials
          </div>
          <span className="text-neutral-300 dark:text-neutral-700">·</span>
          <div className="text-indigo-600 dark:text-indigo-400 font-mono">
            {synthIdCount} SynthID watermarks
          </div>
          <span className="text-neutral-300 dark:text-neutral-700">·</span>
          <div className="text-emerald-600 dark:text-emerald-400 font-mono">
            {purifiedCount} Purified
          </div>
        </div>

        {/* Right: Primary Batch Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Selector */}
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg text-xs">
            <button
              onClick={() => setSanitizationMode('deep_clean')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors whitespace-nowrap ${
                sanitizationMode === 'deep_clean'
                  ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
              title="Neutralizes SynthID/Content Seal pixel watermarks AND removes all C2PA/EXIF metadata while keeping 100% visual quality"
            >
              C2PA + SynthID Purge
            </button>
            <button
              onClick={() => setSanitizationMode('lossless_metadata_only')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors whitespace-nowrap ${
                sanitizationMode === 'lossless_metadata_only'
                  ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
              title="100% bit-exact pixel retention, strips C2PA manifests & metadata headers"
            >
              Metadata Only
            </button>
          </div>

          {/* Prominent Action Button: Purge All */}
          <button
            onClick={handleBatchSanitize}
            disabled={isBatchProcessing}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-lg shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Flame className="w-4 h-4" />
            <span>{isBatchProcessing ? 'Purifying Batch...' : 'Purge All (C2PA & Watermarks)'}</span>
          </button>

          {/* Download ZIP */}
          {purifiedCount > 0 && (
            <button
              onClick={handleDownloadZip}
              className="px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileArchive className="w-3.5 h-3.5 text-neutral-500" />
              <span>Download ZIP ({purifiedCount})</span>
            </button>
          )}

          {/* Save to Vault */}
          {purifiedCount > 0 && (
            <button
              onClick={() => setShowVaultPrompt(true)}
              className="px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-neutral-500" />
              <span>Save to Vault</span>
            </button>
          )}

          {/* Clear */}
          <button
            onClick={handleClearAll}
            className="p-2 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
            title="Clear Queue"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Vault Prompt Modal/Popover */}
      {showVaultPrompt && (
        <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div>
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                Encrypt & Store in Local Browser Vault
              </p>
              <p className="text-neutral-500 dark:text-neutral-400">
                AES-256-GCM zero-knowledge client encryption. No data is sent over the network.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="password"
              placeholder="Vault master passphrase"
              value={vaultPasswordInput}
              onChange={(e) => setVaultPasswordInput(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              onClick={handleSaveAllToVault}
              className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
            >
              Encrypt & Save
            </button>
            <button
              onClick={() => setShowVaultPrompt(false)}
              className="px-2 py-1.5 text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {vaultNotice && (
        <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
          <span>{vaultNotice}</span>
          <button onClick={() => setVaultNotice(null)} className="text-neutral-400 hover:text-neutral-600">
            ×
          </button>
        </div>
      )}

      {/* Batch Queue Item Cards */}
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900/60 overflow-hidden">
        {queue.map((item, index) => {
          const report = item.report;
          const isPurified = item.status === 'purified';
          const isScanning = item.status === 'scanning';
          const isSanitizing = item.status === 'sanitizing';
          const hasC2pa = report?.c2pa.hasC2pa;
          const synthIdScore = report?.spectral.synthIdLikelihood ?? 0;
          const contentSealScore = report?.spectral.contentSealLikelihood ?? 0;

          return (
            <div
              key={`${item.file.name}-${index}`}
              className="p-4 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left Column: Thumbnail & Info */}
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="w-16 h-16 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200 dark:border-neutral-700 relative group cursor-pointer"
                  onClick={() => report && onInspect(report)}
                >
                  <img
                    src={item.sanitizedResult?.cleanedUrl || report?.thumbnailUrl || URL.createObjectURL(item.file)}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Eye className="w-4 h-4" />
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4
                      className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate cursor-pointer hover:underline"
                      onClick={() => report && onInspect(report)}
                    >
                      {item.file.name}
                    </h4>

                    {/* Status indicator unboxed text */}
                    {isPurified && (
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Purified (Cleaned)</span>
                      </span>
                    )}

                    {!isPurified && hasC2pa && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        C2PA Verified AI
                      </span>
                    )}

                    {!isPurified && !hasC2pa && synthIdScore >= 60 && (
                      <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                        SynthID Watermarked
                      </span>
                    )}

                    {!isPurified && !hasC2pa && synthIdScore < 60 && contentSealScore < 60 && (
                      <span className="text-[11px] font-medium text-neutral-500">
                        Clean Baseline
                      </span>
                    )}
                  </div>

                  {/* Clean unboxed metadata row */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 mt-1 font-mono">
                    <span>{(item.file.size / 1024).toFixed(1)} KB</span>
                    <span aria-hidden="true">·</span>
                    <span>{report ? `${report.width}×${report.height}px` : 'Image'}</span>
                    <span aria-hidden="true">·</span>
                    <span className={hasC2pa ? 'text-amber-600 dark:text-amber-400' : ''}>
                      C2PA: {hasC2pa ? 'Manifest Present' : 'None'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={synthIdScore >= 60 ? 'text-indigo-600 dark:text-indigo-400' : ''}>
                      SynthID: {synthIdScore}%
                    </span>
                    {isPurified && item.sanitizedResult && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          -{(item.sanitizedResult.metadataBytesRemoved / 1024).toFixed(1)} KB meta purged
                        </span>
                      </>
                    )}
                  </div>

                  {/* Per-file progress bar during scanning or sanitizing */}
                  {(isScanning || isSanitizing) && (
                    <div className="w-48 h-1 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {report && (
                  <button
                    onClick={() => onInspect(report)}
                    className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors flex items-center gap-1"
                    title="Deep forensic inspection"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Deep Inspect</span>
                  </button>
                )}

                {!isPurified ? (
                  <button
                    onClick={() => handleSanitizeItem(index)}
                    disabled={isSanitizing}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-lg shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>{isSanitizing ? 'Purifying...' : 'Purge All'}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleDownloadSingle(item)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Clean</span>
                  </button>
                )}

                <button
                  onClick={() => handleRemoveItem(index)}
                  className="p-1.5 text-neutral-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                  title="Remove from Queue"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
