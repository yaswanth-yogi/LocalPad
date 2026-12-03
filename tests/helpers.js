// Tiny browser harness: loads index.html and script.js from the repo root
// into jsdom, with stubs for browser APIs jsdom does not implement.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');

function boot({ seed = {}, confirm = true } = {}) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  const dom = new JSDOM(html, {
    url: 'https://localpad.test/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;

  // File.text() is not implemented by jsdom.
  if (!window.File.prototype.text) {
    window.File.prototype.text = function () {
      return new Promise((resolve, reject) => {
        const reader = new window.FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    };
  }

  window.confirm = () => confirm;
  window.alert = (message) => { window.__alerts = (window.__alerts || []).concat(message); };
  Object.defineProperty(window.navigator, 'clipboard', {
    value: { writeText: async (text) => { window.__copied = text; } },
  });
  window.URL.createObjectURL = () => 'blob:mock';
  window.URL.revokeObjectURL = () => {};
  window.__downloads = [];
  window.HTMLAnchorElement.prototype.click = function () {
    window.__downloads.push({ name: this.download, href: this.href });
  };

  for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, value);
  window.eval(js);
  return window;
}

function type(window, text) {
  const pad = window.document.getElementById('pad');
  pad.value = text;
  pad.dispatchEvent(new window.Event('input', { bubbles: true }));
}

function importPayload(window, payload) {
  const input = window.document.getElementById('importFile');
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  Object.defineProperty(input, 'files', {
    value: [new window.File([body], 'backup.json')],
    configurable: true,
  });
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
}

const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = { boot, type, importPayload, settle };
