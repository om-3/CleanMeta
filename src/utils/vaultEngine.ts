/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Local Encrypted Storage Vault Engine
 * 
 * Implements client-side AES-256-GCM encryption with PBKDF2 key derivation.
 * Stores sanitized images in browser IndexedDB with zero plain-text leaks,
 * and allows exporting encrypted vault packages or downloading decrypted files.
 */

export interface VaultItemMeta {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  createdAt: number;
  tags?: string[];
  notes?: string;
  originalName: string;
  isPurified: boolean;
}

export interface StoredEncryptedRecord {
  id: string;
  meta: VaultItemMeta;
  salt: string; // base64
  iv: string; // base64
  cipherData: string; // base64 ciphertext of arrayBuffer
}

export interface DecryptedVaultItem {
  meta: VaultItemMeta;
  blob: Blob;
  previewUrl: string;
}

const DB_NAME = 'AuraCleanVaultDB';
const DB_VERSION = 1;
const STORE_NAME = 'vault_records';

/**
 * Opens or initializes IndexedDB for encrypted vault storage
 */
function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Derives an AES-GCM 256-bit CryptoKey from passphrase using PBKDF2
 */
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encrypts an image Blob and saves to IndexedDB
 */
export async function saveToEncryptedVault(
  blob: Blob,
  meta: Omit<VaultItemMeta, 'id' | 'createdAt'>,
  passphrase: string
): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);

  const arrayBuffer = await blob.arrayBuffer();
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    arrayBuffer
  );

  const id = `vault_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const itemMeta: VaultItemMeta = {
    ...meta,
    id,
    createdAt: Date.now(),
  };

  const record: StoredEncryptedRecord = {
    id,
    meta: itemMeta,
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    cipherData: bufferToBase64(encryptedBuffer),
  };

  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve(id);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Retrieves all encrypted vault records
 */
export async function listVaultRecords(): Promise<StoredEncryptedRecord[]> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Decrypts a specific encrypted vault item
 */
export async function decryptVaultItem(
  record: StoredEncryptedRecord,
  passphrase: string
): Promise<DecryptedVaultItem> {
  const salt = base64ToBuffer(record.salt);
  const iv = base64ToBuffer(record.iv);
  const cipherBytes = base64ToBuffer(record.cipherData);

  const key = await deriveKey(passphrase, salt);

  try {
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipherBytes as BufferSource
    );

    const blob = new Blob([decryptedBuffer], { type: record.meta.mimeType || 'image/jpeg' });
    const previewUrl = URL.createObjectURL(blob);

    return {
      meta: record.meta,
      blob,
      previewUrl,
    };
  } catch (err) {
    throw new Error('Incorrect vault passphrase or corrupted encrypted record.');
  }
}

/**
 * Deletes an item from the vault
 */
export async function deleteVaultItem(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Wipes all vault data from IndexedDB
 */
export async function clearVault(): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Exports all vault records into an encrypted JSON envelope
 */
export async function exportEncryptedVaultFile(): Promise<Blob> {
  const records = await listVaultRecords();
  const payload = {
    format: 'AuraCleanEncryptedVault',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    recordCount: records.length,
    records,
  };
  const json = JSON.stringify(payload, null, 2);
  return new Blob([json], { type: 'application/json' });
}
