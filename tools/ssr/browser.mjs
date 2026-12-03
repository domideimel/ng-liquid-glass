// Browser entry of the hydration test (tools/hydration-test.mjs): the same app as the SSR smoke test, hydrated
// when the test calls `window.lgHydrate()`, so it can interact with the server-rendered page first.
import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { App } from './app.mjs';

window.lgHydrate = async () => {
  const app = await bootstrapApplication(App, {
    providers: [provideZonelessChangeDetection(), provideClientHydration()],
  });
  await app.whenStable();
};
