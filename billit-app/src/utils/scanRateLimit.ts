import AsyncStorage from '@react-native-async-storage/async-storage';

const SCAN_LIMIT_KEY = 'billit:scan-submissions';
const SCAN_LIMIT_MAX = 5;
const SCAN_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000;

type ScanLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAt?: number;
};

const readTimestamps = async () => {
  const raw = await AsyncStorage.getItem(SCAN_LIMIT_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'number') : [];
  } catch {
    return [];
  }
};

export const formatRetryTime = (timestamp: number) => {
  const minutes = Math.max(1, Math.ceil((timestamp - Date.now()) / 60000));
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;

  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
};

export async function reserveScanSubmission(): Promise<ScanLimitResult> {
  const now = Date.now();
  const activeTimestamps = (await readTimestamps()).filter((timestamp) => now - timestamp < SCAN_LIMIT_WINDOW_MS);

  if (activeTimestamps.length >= SCAN_LIMIT_MAX) {
    return {
      allowed: false,
      remaining: 0,
      retryAt: activeTimestamps[0] + SCAN_LIMIT_WINDOW_MS,
    };
  }

  const nextTimestamps = [...activeTimestamps, now];
  await AsyncStorage.setItem(SCAN_LIMIT_KEY, JSON.stringify(nextTimestamps));

  return {
    allowed: true,
    remaining: SCAN_LIMIT_MAX - nextTimestamps.length,
  };
}
