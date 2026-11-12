/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Moon, Sun, Lock, Sparkles, HelpCircle } from 'lucide-react';

interface NavbarProps {
  activeTab: 'inspector' | 'queue' | 'spectral' | 'vault';
  setActiveTab: (tab: 'inspector' | 'queue' | 'spectral' | 'vault') => void;
  queueCount: number;
  vaultCount: number;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  onOpenHowItWorks: () => void;
  onLoadSample: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  queueCount,
  vaultCount,
  theme,
  setTheme,
  onOpenHowItWorks,
  onLoadSample,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md sticky top-0 z-30 transition-colors">
      {/* Zone 1: Brand wordmark (single text element) */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-sm">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <button
          onClick={() => setActiveTab('inspector')}
          className="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-50 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <span>AuraClean</span>
          <span className="text-xs font-mono font-normal text-neutral-400 dark:text-neutral-500 border border-neutral-200 dark:border-neutral-800 px-1.5 py-0.5 rounded">
            C2PA & SynthID
          </span>
        </button>
      </div>

      {/* Zone 2: Concise navigation links (single-line, clean typography) */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600 dark:text-neutral-400">
        <button
          onClick={() => setActiveTab('inspector')}
          className={`hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'inspector'
              ? 'text-neutral-900 dark:text-neutral-100 font-semibold underline underline-offset-8 decoration-indigo-600 dark:decoration-indigo-400'
              : ''
          }`}
        >
          Inspector & Queue {queueCount > 0 && <span className="font-mono text-xs">({queueCount})</span>}
        </button>

        <button
          onClick={() => setActiveTab('vault')}
          className={`hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            activeTab === 'vault'
              ? 'text-neutral-900 dark:text-neutral-100 font-semibold underline underline-offset-8 decoration-indigo-600 dark:decoration-indigo-400'
              : ''
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Encrypted Vault {vaultCount > 0 && <span className="font-mono text-xs">({vaultCount})</span>}</span>
        </button>

        <button
          onClick={onOpenHowItWorks}
          className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 text-xs"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>About C2PA & SynthID</span>
        </button>
      </nav>

      {/* Zone 3: Primary action + Theme toggle */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onLoadSample}
          className="px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          title="Load test sample with C2PA and SynthID"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>Load Test Sample</span>
        </button>

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
