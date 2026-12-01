export type AppStateName = 'active' | 'background' | 'inactive' | 'unknown';

export interface AppInfo {
  /** Bundle id (iOS) or application id (Android). */
  id?: string;
  /** Version name, such as `1.4.0`. */
  version?: string;
  /** Build number: iOS `CFBundleVersion`, Android `versionCode`. */
  build?: string;
}

export interface PlatformInfo {
  os: 'ios' | 'android';
  osVersion: string;
  manufacturer?: string;
  model?: string;
  app: AppInfo;
  isDev: boolean;
}

export interface Runtime {
  info(): PlatformInfo;
  appState(): AppStateName;
  onAppStateChange(listener: (state: AppStateName) => void): () => void;
  openUrl(url: string): Promise<void>;
  screenSize(): { width: number; height: number };
  locale(): string | undefined;
  timezone(): string | undefined;
  now(): number;
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export function intlLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

export function intlTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}
