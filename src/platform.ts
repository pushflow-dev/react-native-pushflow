import {
  AppState,
  Dimensions,
  Linking,
  NativeModules,
  Platform,
} from 'react-native';
import {
  type AppInfo,
  type AppStateName,
  intlLocale,
  intlTimezone,
  type PlatformInfo,
  type Runtime,
} from './runtime';

type Constants = Record<string, unknown>;

const text = (value: unknown) =>
  typeof value === 'string' && value !== '' && value !== 'unknown'
    ? value
    : undefined;

const object = (value: unknown) =>
  typeof value === 'object' && value !== null
    ? (value as Constants)
    : undefined;

/** An Expo module the app has linked (`expo-application`, `expo-device`), read without importing it. */
function expoModule(name: string): Constants | undefined {
  try {
    return object(
      (globalThis as { expo?: { modules?: Constants } }).expo?.modules?.[name]
    );
  } catch {
    return undefined;
  }
}

/** A classic native module the app has linked (`react-native-device-info`), read without importing it. */
function nativeModule(name: string): Constants | undefined {
  try {
    return object((NativeModules as Constants)[name]);
  } catch {
    return undefined;
  }
}

const first = (...values: unknown[]) =>
  values.map(text).find((value) => value !== undefined);

/**
 * React Native exposes neither the app's version nor, on iOS, the phone's model. Both are read from
 * `expo-application` / `expo-device` or `react-native-device-info`, whichever the app has linked (every app
 * with `expo-notifications` has `expo-application`). They are looked up at run time, never imported, so none
 * is a dependency of the SDK.
 *
 * The model is what the native SDKs report: `Build.MODEL` on Android, the model identifier (`iPhone16,2`) on
 * iOS, so the same phone reads the same in the dashboard whichever SDK the app uses.
 */
function nativeDetails(
  os: 'ios' | 'android',
  constants: Constants
): { app: AppInfo; model?: string } {
  const application = expoModule('ExpoApplication');
  const device = expoModule('ExpoDevice');
  const deviceInfo = nativeModule('RNDeviceInfo');
  const id = first(application?.applicationId, deviceInfo?.bundleId);
  const version = first(
    application?.nativeApplicationVersion,
    deviceInfo?.appVersion
  );
  const build = first(application?.nativeBuildVersion, deviceInfo?.buildNumber);
  const model =
    os === 'ios'
      ? first(
          device?.modelId,
          deviceInfo?.deviceId,
          device?.modelName,
          deviceInfo?.model
        )
      : first(constants.Model, device?.modelName, deviceInfo?.model);
  return {
    app: {
      ...(id ? { id } : {}),
      ...(version ? { version } : {}),
      ...(build ? { build } : {}),
    },
    ...(model ? { model } : {}),
  };
}

export const reactNativeRuntime: Runtime = {
  info(): PlatformInfo {
    const constants = (Platform.constants ?? {}) as Constants;
    const os = Platform.OS === 'ios' ? 'ios' : 'android';
    const native = nativeDetails(os, constants);
    return {
      os,
      osVersion:
        os === 'android'
          ? (text(constants.Release) ?? String(Platform.Version))
          : String(Platform.Version),
      manufacturer:
        os === 'ios'
          ? 'Apple'
          : (text(constants.Manufacturer) ?? text(constants.Brand)),
      model: native.model,
      app: native.app,
      isDev: (globalThis as { __DEV__?: boolean }).__DEV__ === true,
    };
  },
  appState: () => (AppState.currentState ?? 'unknown') as AppStateName,
  onAppStateChange(listener) {
    const subscription = AppState.addEventListener('change', (state) =>
      listener(state as AppStateName)
    );
    return () => subscription.remove();
  },
  openUrl: async (url) => {
    await Linking.openURL(url);
  },
  screenSize() {
    const { width, height } = Dimensions.get('window');
    return { width: Math.round(width), height: Math.round(height) };
  },
  locale: intlLocale,
  timezone: intlTimezone,
  now: () => Date.now(),
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) =>
    clearTimeout(handle as ReturnType<typeof setTimeout>),
};
