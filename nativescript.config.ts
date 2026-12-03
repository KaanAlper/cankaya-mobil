import { NativeScriptConfig } from '@nativescript/core';

export default {
  id: 'tr.edu.cankaya.ogrenci',
  appPath: 'app',
  appResourcesPath: 'App_Resources',
  android: {
    v8Flags: '--expose_gc',
    markingMode: 'none'
  }
} as NativeScriptConfig;