import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { NativeModules, Platform } from 'react-native';
import { reactNativeRuntime } from '../platform';

const scope = globalThis as { expo?: { modules?: Record<string, unknown> } };
const modules = NativeModules as Record<string, unknown>;

describe('React Native runtime', () => {
  afterEach(() => {
    delete scope.expo;
    delete modules.RNDeviceInfo;
    jest.restoreAllMocks();
  });

  it('reads the app and model from expo-application and expo-device', () => {
    scope.expo = {
      modules: {
        ExpoApplication: {
          applicationId: 'ir.shop.app',
          nativeApplicationVersion: '2.1.0',
          nativeBuildVersion: '210',
        },
        ExpoDevice: { modelId: 'iPhone16,2', modelName: 'iPhone 15 Pro Max' },
      },
    };
    expect(Platform.OS).toBe('ios');
    expect(reactNativeRuntime.info()).toMatchObject({
      os: 'ios',
      manufacturer: 'Apple',
      // The model identifier, as the native iOS and Flutter SDKs report it.
      model: 'iPhone16,2',
      app: { id: 'ir.shop.app', version: '2.1.0', build: '210' },
    });
  });

  it('reads them from react-native-device-info when the app has it instead', () => {
    modules.RNDeviceInfo = {
      bundleId: 'ir.shop.app',
      appVersion: '2.1.0',
      buildNumber: '210',
      deviceId: 'iPhone16,2',
      model: 'iPhone 15 Pro Max',
    };
    expect(reactNativeRuntime.info()).toMatchObject({
      model: 'iPhone16,2',
      app: { id: 'ir.shop.app', version: '2.1.0', build: '210' },
    });
  });

  it('fills gaps from the next source and leaves out what no source knows', () => {
    scope.expo = {
      modules: {
        ExpoApplication: {
          applicationId: 'ir.shop.app',
          nativeBuildVersion: '',
        },
      },
    };
    modules.RNDeviceInfo = {
      appVersion: '2.1.0',
      buildNumber: 'unknown',
      model: 'iPhone 15 Pro Max',
    };
    const info = reactNativeRuntime.info();
    expect(info.app).toEqual({ id: 'ir.shop.app', version: '2.1.0' });
    expect(info.model).toBe('iPhone 15 Pro Max');
  });

  it('takes the Android model from React Native, never the board name', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'constants', 'get').mockReturnValue({
      Release: '14',
      Manufacturer: 'samsung',
      Model: 'SM-G781B',
    } as never);
    modules.RNDeviceInfo = { deviceId: 'kona', model: 'SM-G781B-other' };
    expect(reactNativeRuntime.info()).toMatchObject({
      os: 'android',
      osVersion: '14',
      manufacturer: 'samsung',
      model: 'SM-G781B',
    });
  });

  it('works without any of them', () => {
    const info = reactNativeRuntime.info();
    expect(info.app).toEqual({});
    expect(info.model).toBeUndefined();
  });
});
