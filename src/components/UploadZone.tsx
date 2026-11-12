/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';
import { PRESET_SAMPLES, createSampleFile } from '../utils/sampleData';

interface UploadZoneProps {
  onFilesSelected: (files: File[]) => void;
  onLoadPreset: (file: File) => void;
  isProcessing: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({
  onFilesSelected,
  onLoadPreset,
  isProcessing,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const validateAndAddFiles = (fileList: FileList | File[]) => {
    setErrorMessage(null);
    const validFiles: File[] = [];
    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
    const maxSizeBytes = 50 * 1024 * 1024; // 50MB

    Array.from(fileList).forEach((file) => {
      const isExtValid = /\.(jpe?g|png|webp|avif|gif)$/i.test(file.name);
      if (!supportedTypes.includes(file.type) && !isExtValid) {
        setErrorMessage(`"${file.name}" has an unsupported format. Please upload JPEG, PNG, WebP, or AVIF images.`);
        return;
      }
      if (file.size > maxSizeBytes) {
        setErrorMessage(`"${file.name}" exceeds the 50MB file size limit.`);
        return;
      }
      validFiles.push(file);
    });

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
      // Reset input value so re-selecting same file triggers change
      e.target.value = '';
    }
  };

  const handleLoadSample = async (presetId: string) => {
    const preset = PRESET_SAMPLES.find((p) => p.id === presetId);
    if (!preset) return;
    try {
      const sampleFile = await createSampleFile(preset.type, preset.name);
      onLoadPreset(sampleFile);
    } catch (err) {
      setErrorMessage('Failed to generate sample file.');
    }
  };

  return (
    <div className="w-full">
      {/* Drag & Drop Container */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 ${
          isDragOver
            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 scale-[0.99]'
            : 'border-neutral-300 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload image files"
        />

        <div className="flex flex-col items-center justify-center max-w-md mx-auto pointer-events-none">
          <div className="w-14 h-14 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 transition-transform group-hover:scale-105">
            <UploadCloud className="w-7 h-7" />
          </div>

          <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
            Drop images to inspect C2PA manifests & invisible watermarks
          </h3>

          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mb-6">
            Supports batch processing for JPEG, PNG, WebP & AVIF.
          </p>

          <button
            type="button"
            className="px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-lg shadow-sm transition-colors pointer-events-auto"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            Browse files
          </button>
        </div>
      </div>

      {/* Validation Error Message */}
      {errorMessage && (
        <div className="mt-3 p-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Quick Test Presets strip */}
      <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-600 dark:text-neutral-400">
        <div className="flex items-center gap-2 font-medium text-neutral-700 dark:text-neutral-300">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>Test without files:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESET_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              onClick={() => handleLoadSample(sample.id)}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-100/70 dark:bg-neutral-800/70 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-colors flex items-center gap-1.5 font-mono text-[11px]"
            >
              <ImageIcon className="w-3 h-3 text-neutral-500" />
              <span>{sample.badge}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
