const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, type, importPayload, settle } = require('./helpers');

// Feature 01: base page
test('renders the base page with year', () => {
  const w = boot();
  assert.ok(w.document.getElementById('pad'));
  assert.equal(w.document.getElementById('year').textContent, String(new Date().getFullYear()));
});

// Feature 02: autosave
test('autosaves the note body to localStorage', () => {
  const w = boot();
  type(w, 'hello world');
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.equal(notes[0].body, 'hello world');
});

test('loads existing notes from localStorage on boot', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([{ id: 1, title: 'Saved', body: 'persist me' }]) } });
  assert.equal(w.document.getElementById('pad').value, 'persist me');
  assert.equal(w.document.getElementById('title').value, 'Saved');
});

// Feature 03: save status indicator
test('shows Saving... then Saved locally', async () => {
  const w = boot();
  type(w, 'x');
  const state = w.document.getElementById('saveState');
  assert.equal(state.textContent, 'Saving...');
  await settle(500);
  assert.equal(state.textContent, 'Saved locally');
});

// Feature 04: word and character count
test('counts words and characters', () => {
  const w = boot();
  type(w, 'one two three');
  assert.equal(w.document.getElementById('count').textContent, '3 words, 13 chars');
  type(w, '');
  assert.equal(w.document.getElementById('count').textContent, '0 words, 0 chars');
});

// Feature 05: sidebar with new notes
test('creates a new note', () => {
  const w = boot();
  w.document.getElementById('newNote').click();
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.equal(notes.length, 2);
});

test('renders one list item per note', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'A', body: '' },
    { id: 2, title: 'B', body: '' },
  ]) } });
  assert.equal(w.document.getElementById('list').children.length, 2);
});

// Feature 06: click a note to switch
test('switches notes when a list item is clicked', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'A', body: 'first' },
    { id: 2, title: 'B', body: 'second' },
  ]) } });
  const items = w.document.getElementById('list').children;
  items[1].click();
  assert.equal(w.document.getElementById('pad').value, 'second');
  assert.equal(w.document.getElementById('title').value, 'B');
});

// Feature 07: delete note
test('deletes the current note after confirmation', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'A', body: '' },
    { id: 2, title: 'B', body: '' },
  ]) } });
  w.document.getElementById('delNote').click();
  assert.equal(JSON.parse(w.localStorage.getItem('localpad.notes')).length, 1);
});

test('keeps a note when delete is cancelled', () => {
  const w = boot({ confirm: false });
  type(w, 'draft');
  w.document.getElementById('delNote').click();
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.equal(notes.length, 1);
  assert.equal(notes[0].body, 'draft');
});

test('always leaves at least one note', () => {
  const w = boot();
  w.document.getElementById('delNote').click();
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.equal(notes.length, 1);
  assert.ok(w.document.getElementById('pad'));
});

// Feature 08: editable note title
test('updates the note title and sidebar', () => {
  const w = boot();
  const title = w.document.getElementById('title');
  title.value = 'My snippet';
  title.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(JSON.parse(w.localStorage.getItem('localpad.notes'))[0].title, 'My snippet');
  assert.ok(w.document.getElementById('list').textContent.includes('My snippet'));
});

// Feature 09 + 10: theme toggle + persistence
test('toggles dark theme and remembers it', () => {
  const w = boot();
  const btn = w.document.getElementById('theme');
  btn.click();
  assert.equal(w.document.body.dataset.theme, 'dark');
  assert.equal(w.localStorage.getItem('localpad.theme'), 'dark');
  assert.equal(btn.textContent, 'Light');
  const w2 = boot({ seed: { 'localpad.theme': 'dark' } });
  assert.equal(w2.document.body.dataset.theme, 'dark');
});

// Feature 11: search notes
test('filters notes by title and body', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'Alpha', body: 'findme' },
    { id: 2, title: 'Beta', body: 'nothing' },
  ]) } });
  const search = w.document.getElementById('search');
  search.value = 'findme';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.document.getElementById('list').children.length, 1);
  assert.ok(w.document.getElementById('list').textContent.includes('Alpha'));
});

// Feature 12: language per note
test('stores a language per note', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'A', body: '', lang: 'js' },
    { id: 2, title: 'B', body: '' },
  ]) } });
  assert.equal(w.document.getElementById('lang').value, 'js');
  const items = w.document.getElementById('list').children;
  items[1].click();
  assert.equal(w.document.getElementById('lang').value, 'text');
});

// Feature 13: Tab inserts spaces
test('inserts two spaces on Tab', () => {
  const w = boot();
  const pad = w.document.getElementById('pad');
  pad.value = 'ab';
  pad.selectionStart = pad.selectionEnd = 2;
  pad.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
  assert.equal(pad.value, 'ab  ');
});

// Feature 14: copy to clipboard
test('copies the note body to the clipboard', async () => {
  const w = boot();
  type(w, 'copy me');
  const btn = w.document.getElementById('copy');
  btn.click();
  await settle(0);
  assert.equal(w.__copied, 'copy me');
  assert.equal(btn.textContent, 'Copied!');
});

// Feature 15: download note as file
test('downloads the note with the right extension', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'script', body: 'print(1)', lang: 'py' },
  ]) } });
  w.document.getElementById('download').click();
  const dl = w.__downloads[w.__downloads.length - 1];
  assert.equal(dl.name, 'script.py');
});

// Feature 16: export all notes
test('exports all notes as JSON', () => {
  const w = boot();
  w.document.getElementById('exportAll').click();
  const dl = w.__downloads[w.__downloads.length - 1];
  assert.equal(dl.name, 'localpad-backup.json');
});

// Feature 17: import notes from JSON
test('imports notes from a JSON backup', async () => {
  const w = boot();
  importPayload(w, [{ id: 10, title: 'Imported', body: 'from backup' }]);
  await settle();
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.ok(notes.some((n) => n.title === 'Imported'));
});

test('rejects a non-array backup', async () => {
  const w = boot();
  importPayload(w, { foo: 'bar' });
  await settle();
  assert.ok(w.__alerts[0].includes('not a valid'));
});

test('rejects invalid JSON', async () => {
  const w = boot();
  importPayload(w, '{not json');
  await settle();
  assert.ok(w.__alerts[0].includes('not a valid'));
});

test('exports and re-imports a backup', async () => {
  const w = boot();
  type(w, 'round trip');
  w.document.getElementById('exportAll').click();
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.equal(notes[0].body, 'round trip');
  const w2 = boot();
  importPayload(w2, notes);
  await settle();
  assert.ok(JSON.parse(w2.localStorage.getItem('localpad.notes')).some((n) => n.body === 'round trip'));
});

// Feature 18: keyboard shortcuts
test('Alt+N creates a new note', () => {
  const w = boot();
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'n', altKey: true, bubbles: true, cancelable: true }));
  assert.equal(JSON.parse(w.localStorage.getItem('localpad.notes')).length, 2);
});

test('Ctrl+S downloads instead of opening the browser save dialog', () => {
  const w = boot();
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true }));
  assert.equal(w.__downloads.length, 1);
});

// Feature 19: pin notes
test('pins a note to the top', () => {
  const w = boot({ seed: { 'localpad.notes': JSON.stringify([
    { id: 1, title: 'A', body: '' },
    { id: 2, title: 'B', body: '' },
  ]) } });
  const items = w.document.getElementById('list').children;
  items[1].click();
  w.document.getElementById('pin').click();
  const first = w.document.getElementById('list').children[0];
  assert.ok(first.textContent.includes('★'));
  assert.ok(first.textContent.includes('B'));
});

// Feature 20: font size controls
test('changes and remembers font size', () => {
  const w = boot();
  const pad = w.document.getElementById('pad');
  assert.equal(pad.style.fontSize, '14px');
  w.document.getElementById('fontUp').click();
  assert.equal(pad.style.fontSize, '16px');
  assert.equal(w.localStorage.getItem('localpad.fs'), '16');
  const w2 = boot({ seed: { 'localpad.fs': '16' } });
  assert.equal(w2.document.getElementById('pad').style.fontSize, '16px');
});

test('clamps font size between 10 and 28', () => {
  const w = boot();
  const up = w.document.getElementById('fontUp');
  for (let i = 0; i < 20; i++) up.click();
  assert.equal(w.document.getElementById('pad').style.fontSize, '28px');
  const down = w.document.getElementById('fontDown');
  for (let i = 0; i < 20; i++) down.click();
  assert.equal(w.document.getElementById('pad').style.fontSize, '10px');
});

// Feature 21: last edited time
test('shows and stores last edited time', () => {
  const w = boot();
  type(w, 'edit me');
  const notes = JSON.parse(w.localStorage.getItem('localpad.notes'));
  assert.ok(Number.isFinite(notes[0].updated));
  assert.ok(w.document.getElementById('edited').textContent.startsWith('Edited '));
});

// Feature 22: online/offline badge
test('shows the network badge', () => {
  const w = boot();
  const net = w.document.getElementById('net');
  assert.ok(net.textContent.length > 0);
  assert.ok(net.className === 'ok' || net.className === 'off');
});

// Accessibility
