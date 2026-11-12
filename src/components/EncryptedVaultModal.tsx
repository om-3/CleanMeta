/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Unlock,
  ShieldCheck,
  Download,
  Trash2,
  FileArchive,
  KeyRound,
  FileImage,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import {
  listVaultRecords,
  StoredEncryptedRecord,
  decryptVaultItem,
  DecryptedVaultItem,
  deleteVaultItem,
  clearVault,
  exportEncryptedVaultFile,
} from '../utils/vaultEngine';

interface EncryptedVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  vaultPassphrase?: string;
  setVaultPassphrase: (p: string) => void;
}

export const EncryptedVaultModal: React.FC<EncryptedVaultModalProps> = ({
  isOpen,
  onClose,
  vaultPassphrase,
  setVaultPassphrase,
}) => {
  const [passwordInput, setPasswordInput] = useState(vaultPassphrase || '');
  const [isUnlocked, setIsUnlocked] = useState(Boolean(vaultPassphrase));
  const [records, setRecords] = useState<StoredEncryptedRecord[]>([]);
  const [decryptedCache, setDecryptedCache] = useState<Record<string, DecryptedVaultItem>>({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchRecords = async () => {
    try {
      const recs = await listVaultRecords();
      setRecords(recs);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRecords();
      if (vaultPassphrase) {
        setIsUnlocked(true);
      }
    }
  }, [isOpen, vaultPassphrase]);

  const handleUnlock = async () => {
    setErrorMsg(null);
    if (!passwordInput) {
      setErrorMsg('Please enter your vault passphrase.');
      return;
    }
    setLoading(true);

    try {
      // Test decrypting the first record if any exists
      if (records.length > 0) {
        await decryptVaultItem(records[0], passwordInput);
      }
      setIsUnlocked(true);
      setVaultPassphrase(passwordInput);
    } catch (err: any) {
      setErrorMsg('Incorrect passphrase or corrupted encrypted record.');
    } finally {
      setLoading(false);
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setVaultPassphrase('');
    setPasswordInput('');
    setDecryptedCache({});
  };

  const handleDecryptAndPreview = async (rec: StoredEncryptedRecord) => {
    if (decryptedCache[rec.id]) return;
    try {
      const decrypted = await decryptVaultItem(rec, vaultPassphrase || passwordInput);
      setDecryptedCache((prev) => ({ ...prev, [rec.id]: decrypted }));
    } catch (err) {
      setErrorMsg('Failed to decrypt image.');
    }
  };

  const handleDownloadDecrypted = async (rec: StoredEncryptedRecord) => {
    try {
      let item = decryptedCache[rec.id];
      if (!item) {
        item = await decryptVaultItem(rec, vaultPassphrase || passwordInput);
      }
      const a = document.createElement('a');
      a.href = item.previewUrl;
      a.download = rec.meta.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setErrorMsg('Failed to download decrypted file.');
    }
  };

  const handleDelete = async (id: string) => {
    await deleteVaultItem(id);
    fetchRecords();
  };

  const handleClearAll = async () => {
    if (confirm('Are you sure you want to permanently delete all items in this encrypted vault?')) {
      await clearVault();
      fetchRecords();
      setDecryptedCache({});
    }
  };

  const handleExportVaultFile = async () => {
    const blob = await exportEncryptedVaultFile();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AuraClean_Encrypted_Vault_Backup_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 shrink-0 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <span>Encrypted Local Storage Vault</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-normal">
                  AES-256-GCM
                </span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Zero-knowledge client-side encryption. Stored locally in browser IndexedDB.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Viewport */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!isUnlocked ? (
            /* Locked State */
            <div className="py-8 text-center max-w-sm mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  Unlock Encrypted Storage
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Enter your master passphrase to decrypt stored images.
                </p>
              </div>

              <div className="space-y-3">
                <input
                  type="password"
                  placeholder="Master Passphrase"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                  className="w-full px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />

                <button
                  onClick={handleUnlock}
                  disabled={loading}
                  className="w-full px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{loading ? 'Decrypting...' : 'Unlock Vault'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Unlocked State */
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 text-xs">
                <div className="flex items-center gap-2 font-mono text-neutral-600 dark:text-neutral-400">
                  <span>{records.length} encrypted records</span>
                  <span>·</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Vault Unlocked</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportVaultFile}
                    className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Backup (.json)</span>
                  </button>

                  <button
                    onClick={handleLock}
                    className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Lock Vault</span>
                  </button>

                  {records.length > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors"
                      title="Wipe Entire Vault"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Records List */}
              {records.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
                  <FileImage className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    Vault is Empty
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Purify images from the batch queue and click "Save to Vault" to store them encrypted locally.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-neutral-900">
                  {records.map((rec) => {
                    const decrypted = decryptedCache[rec.id];

                    return (
                      <div
                        key={rec.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-800 overflow-hidden shrink-0 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center">
                            {decrypted ? (
                              <img
                                src={decrypted.previewUrl}
                                alt={rec.meta.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Lock className="w-4 h-4 text-neutral-400" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <h5 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                              {rec.meta.name}
                            </h5>
                            <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-mono mt-0.5">
                              <span>{(rec.meta.size / 1024).toFixed(1)} KB</span>
                              <span>·</span>
                              <span>{new Date(rec.meta.createdAt).toLocaleDateString()}</span>
                              <span>·</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Encrypted AES-256</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!decrypted ? (
                            <button
                              onClick={() => handleDecryptAndPreview(rec)}
                              className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 bg-neutral-100 dark:bg-neutral-800 rounded-lg hover:bg-neutral-200 transition-colors"
                            >
                              Decrypt Preview
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDownloadDecrypted(rec)}
                              className="px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </button>
                          )}

                          <button
                            onClick={() => handleDelete(rec.id)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
