// LocalPad - Build 01: base page
const pad = document.getElementById('pad');
document.getElementById('year').textContent = new Date().getFullYear();

// Build 02: Autosave to localStorage
const KEY = 'localpad.notes';
let notes = JSON.parse(localStorage.getItem(KEY) || 'null') || [{ id: 1, title: 'Untitled', body: '' }];
let current = notes[0];
pad.value = current.body;
function save() { localStorage.setItem(KEY, JSON.stringify(notes)); }
pad.addEventListener('input', () => {
  current.body = pad.value;
  save();
});

// Build 03: Save status indicator
const saveState = document.getElementById('saveState');
let saveTimer;
pad.addEventListener('input', () => {
  saveState.textContent = 'Saving...';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveState.textContent = 'Saved locally'; }, 400);
});

// Build 04: Word and character count
const count = document.getElementById('count');
function updateCount() {
  const t = pad.value.trim();
  const words = t ? t.split(/\s+/).length : 0;
  count.textContent = `${words} words, ${pad.value.length} chars`;
}
pad.addEventListener('input', updateCount);
pad.addEventListener('noteload', updateCount);
updateCount();

// Build 05: Sidebar with new notes
const list = document.getElementById('list');
function renderList() {
  list.innerHTML = '';
  const q = document.getElementById('search').value.toLowerCase();
  [...notes].sort((a, b) => !!b.pinned - !!a.pinned).filter(n => (n.title + n.body).toLowerCase().includes(q)).forEach(n => {
    const li = document.createElement('li');
    li.textContent = (n.pinned ? '\u2605 ' : '') + (n.title || 'Untitled');
    if (n === current) li.className = 'active';
    li.onclick = () => openNote(n);
    list.appendChild(li);
  });
}
function openNote(n) { current = n; pad.value = n.body; pad.dispatchEvent(new Event('noteload')); renderList(); }
document.getElementById('newNote').onclick = () => {
  const n = { id: Date.now(), title: 'Untitled', body: '' };
  notes.unshift(n); save(); openNote(n);
};
renderList();

// Build 06: Click a note to switch
// Build 07: Delete note
document.getElementById('delNote').onclick = () => {
  if (!confirm('Delete this note?')) return;
  notes = notes.filter(n => n !== current);
  if (!notes.length) notes.push({ id: Date.now(), title: 'Untitled', body: '' });
  save(); openNote(notes[0]);
};

// Build 08: Editable note title
const title = document.getElementById('title');
title.value = current.title;
title.addEventListener('input', () => { current.title = title.value; save(); renderList(); });
pad.addEventListener('noteload', () => { title.value = current.title; });

// Build 09: Dark and light theme toggle
const themeBtn = document.getElementById('theme');
themeBtn.onclick = () => {
  const dark = document.body.dataset.theme !== 'dark';
  document.body.dataset.theme = dark ? 'dark' : '';
  themeBtn.textContent = dark ? 'Light' : 'Dark';
  localStorage.setItem('localpad.theme', dark ? 'dark' : 'light');
};

// Build 10: Remember theme choice
if (localStorage.getItem('localpad.theme') === 'dark') themeBtn.click();

// Build 11: Search notes
document.getElementById('search').addEventListener('input', renderList);

// Build 12: Language selector per note
const lang = document.getElementById('lang');
lang.value = current.lang || 'text';
lang.onchange = () => { current.lang = lang.value; save(); };
pad.addEventListener('noteload', () => { lang.value = current.lang || 'text'; });

// Build 13: Tab key inserts spaces
pad.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  e.preventDefault();
  pad.setRangeText('  ', pad.selectionStart, pad.selectionEnd, 'end');
  pad.dispatchEvent(new Event('input'));
});

// Build 14: Copy to clipboard
const copyBtn = document.getElementById('copy');
copyBtn.onclick = async () => {
  await navigator.clipboard.writeText(pad.value);
  copyBtn.textContent = 'Copied!';
  setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1200);
};

// Build 15: Download note as file
const EXT = { text: 'txt', js: 'js', py: 'py', sql: 'sql', json: 'json', sh: 'sh', html: 'html' };
function downloadFile(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
document.getElementById('download').onclick = () =>
  downloadFile((current.title || 'note') + '.' + (EXT[current.lang] || 'txt'), pad.value, 'text/plain');

// Build 16: Export all notes as JSON
document.getElementById('exportAll').onclick = () =>
  downloadFile('localpad-backup.json', JSON.stringify(notes, null, 2), 'application/json');

// Build 17: Import notes from JSON
const importFile = document.getElementById('importFile');
document.getElementById('importBtn').onclick = () => importFile.click();
importFile.onchange = async () => {
  try {
    const data = JSON.parse(await importFile.files[0].text());
    if (!Array.isArray(data)) throw new Error('bad file');
    notes = data.concat(notes); save(); openNote(notes[0]);
  } catch { alert('This is not a valid LocalPad backup file.'); }
  importFile.value = '';
};

// Build 18: Keyboard shortcuts
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.altKey && k === 'n') { e.preventDefault(); document.getElementById('newNote').click(); }
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); document.getElementById('download').click(); }
});

// Build 19: Pin notes to the top
document.getElementById('pin').onclick = () => { current.pinned = !current.pinned; save(); renderList(); };

// Build 20: Font size controls
let fs = +localStorage.getItem('localpad.fs') || 14;
function setFont(d) {
  fs = Math.min(28, Math.max(10, fs + d));
  pad.style.fontSize = fs + 'px';
  localStorage.setItem('localpad.fs', fs);
}
document.getElementById('fontUp').onclick = () => setFont(2);
document.getElementById('fontDown').onclick = () => setFont(-2);
setFont(0);

// Build 21: Last edited time
const edited = document.getElementById('edited');
function showEdited() {
  edited.textContent = current.updated ? 'Edited ' + new Date(current.updated).toLocaleTimeString() : '';
}
pad.addEventListener('input', () => { current.updated = Date.now(); save(); showEdited(); });
pad.addEventListener('noteload', showEdited);
showEdited();

// Build 22: Online and offline badge
const net = document.getElementById('net');
function updateNet() {
  net.textContent = navigator.onLine ? 'Online (works offline too)' : 'Offline';
  net.className = navigator.onLine ? 'ok' : 'off';
}
addEventListener('online', updateNet);
addEventListener('offline', updateNet);
updateNet();

// Build 28: Toggle line comment (Ctrl+/)
const COMMENT_TOKEN = { js: '//', json: '//', py: '#', sh: '#', sql: '--' };
function toggleComment() {
  const start = pad.selectionStart, end = pad.selectionEnd;
  const lineStart = pad.value.lastIndexOf('\n', start - 1) + 1;
  let lineEnd = pad.value.indexOf('\n', end);
  if (lineEnd < 0) lineEnd = pad.value.length;
  const lines = pad.value.slice(lineStart, lineEnd).split('\n');
  const html = current.lang === 'html';
  const token = COMMENT_TOKEN[current.lang] || '//';
  const commented = lines.every(l => !l.trim() || (html ? /^\s*<!--.*-->\s*$/.test(l) : l.trimStart().startsWith(token)));
  const out = lines.map(l => {
    if (!l.trim()) return l;
    if (html) return commented
      ? l.replace(/^(\s*)<!--\s?/, '$1').replace(/\s?-->\s*$/, '')
      : l.replace(/^(\s*)/, '$1<!-- ') + ' -->';
    if (commented) {
      const i = l.indexOf(token);
      return l.slice(0, i) + l.slice(i + token.length).replace(/^ /, '');
    }
    return l.replace(/^(\s*)/, `$1${token} `);
  }).join('\n');
  pad.setRangeText(out, lineStart, lineEnd, 'select');
  pad.dispatchEvent(new Event('input'));
}
pad.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === '/') { e.preventDefault(); toggleComment(); }
});
