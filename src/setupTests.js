// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { clearCache } from './api/cache';

// Each test starts with an empty data cache (src/api/cache.js keeps responses in memory + localStorage).
beforeEach(() => {
  clearCache();
  try {
    window.localStorage.clear();
  } catch (e) {}
  delete window.__SOAR_PRELOAD__;
});
