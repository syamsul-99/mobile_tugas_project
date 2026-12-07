import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import type { Report } from '@/types/report';

/** Cache laporan & antrean outbox offline di documentDirectory (Scoped Storage). */
const FOLDER = 'cache';
const REPORTS_FILE = 'reports.json';
const OUTBOX_FILE = 'reports-outbox.json';

const isWeb = Platform.OS === 'web';

function cacheDir(): Directory {
  const dir = new Directory(Paths.document, FOLDER);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function webStorage(): Storage | null {
  if (!isWeb) return null;
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

async function readJson<T>(fileName: string): Promise<T | null> {
  if (isWeb) {
    try {
      const raw = webStorage()?.getItem(`udarawaspada.${fileName}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  try {
    const file = new File(cacheDir(), fileName);
    if (!file.exists) return null;
    return (await file.json()) as T;
  } catch {
    return null;
  }
}

async function writeJson(fileName: string, value: unknown): Promise<void> {
  if (isWeb) {
    try {
      webStorage()?.setItem(`udarawaspada.${fileName}`, JSON.stringify(value));
    } catch {
      // Cache bersifat best-effort di web.
    }
    return;
  }
  try {
    const file = new File(cacheDir(), fileName);
    if (!file.exists) file.create({ intermediates: true });
    await file.write(JSON.stringify(value));
  } catch {
    // Cache bersifat best-effort; kegagalan tulis tidak boleh menggagalkan UI.
  }
}

export async function readCachedReports(): Promise<Report[] | null> {
  const data = await readJson<unknown>(REPORTS_FILE);
  return Array.isArray(data) ? (data as Report[]) : null;
}

export async function writeCachedReports(reports: Report[]): Promise<void> {
  await writeJson(REPORTS_FILE, reports);
}

export async function readPendingOutbox(): Promise<Report[]> {
  const data = await readJson<unknown>(OUTBOX_FILE);
  return Array.isArray(data) ? (data as Report[]) : [];
}

export async function writePendingOutbox(outbox: Report[]): Promise<void> {
  await writeJson(OUTBOX_FILE, outbox);
}
