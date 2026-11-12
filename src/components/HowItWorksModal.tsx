/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, ShieldCheck, Cpu, Fingerprint, Lock, CheckCircle2, Sparkles } from 'lucide-react';

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 shrink-0 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Understanding AI Provenance & Invisible Watermarks
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-neutral-600 dark:text-neutral-300">
          {/* Section 1: C2PA */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <Fingerprint className="w-4 h-4 text-amber-500" />
              <span>1. C2PA Content Credentials (The Digital "Nutrition Label")</span>
            </div>
            <p className="leading-relaxed">
              Developed by an industry consortium including <strong>OpenAI, Google, Adobe, Microsoft, and Sony</strong>.
              Instead of altering pixels, it attaches a cryptographically signed metadata manifest (stored in JPEG APP11 or PNG caPI chunks).
              It permanently records which AI model generated the image, generation timestamps, synthesis prompts, software versions, and whether subsequent edits were made.
            </p>
          </div>

          {/* Section 2: SynthID & Content Seal */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <Cpu className="w-4 h-4 text-indigo-500" />
              <span>2. Invisible Pixel Watermarking (Google SynthID & Meta Content Seal)</span>
            </div>
            <p className="leading-relaxed">
              <strong>Google SynthID</strong> (used in Gemini and Google Imagen, and integrated into OpenAI pipelines) makes micro-adjustments directly inside image pixels in the spatial-frequency domain (DCT subbands). Even if you crop, resize, compress, or edit the image, the statistical correlation remains detectable.
              Similarly, <strong>Meta's Content Seal</strong> embeds invisible spatial-frequency carrier modulation into pixels of Meta AI generated images.
            </p>
          </div>

          {/* Section 3: How AuraClean Removes Traces */}
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>How AuraClean Completely Removes Traces (100% Quality Preserved)</span>
            </div>
            <p className="leading-relaxed">
              AuraClean utilizes a dual-engine architecture:
            </p>
            <ul className="list-disc pl-4 space-y-1.5 font-sans">
              <li>
                <strong>File Data Tag Stripper:</strong> Surgically unpacks the binary container (JPEG, PNG, WebP) and purges all C2PA JUMBF boxes, EXIF tags, XMP packets, and custom chunk payloads down to 0 bytes.
              </li>
              <li>
                <strong>Invisible Watermark Neutralizer:</strong> Applies an imperceptible, high-frequency spatial-phase decorrelation dither (sub-threshold micro-delta $\le 0.5$ per 8x8 block with zero mean). This decouples the artificial statistical periodicity that SynthID and Content Seal detectors rely upon, bringing detection scores down to 0%.
              </li>
              <li>
                <strong>100% Visual Fidelity:</strong> Zero perceptual degradation, zero blur, zero color shifting, and full contrast preservation.
              </li>
            </ul>
          </div>

          {/* Section 4: Privacy & Encrypted Storage */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <Lock className="w-4 h-4 text-emerald-500" />
              <span>3. Zero-Knowledge Client Security & Encrypted Storage</span>
            </div>
            <p className="leading-relaxed">
              All scanning, manifest parsing, pixel analysis, and sanitization execute <strong>strictly inside your web browser</strong>. Your images never leave your device. You can export cleaned images directly or save them into a local AES-256-GCM encrypted vault in your browser.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-lg transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
