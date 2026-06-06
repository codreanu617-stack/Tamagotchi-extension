// popup/popup.js

const MOODS = {
  happy:    'I am very happy! 😄',
  sad:      'I am a bit sad... 😢',
  starving: 'I am STARVING!!! 😭',
  tired:    'I am so tired... 😴',
  neutral:  'I feel okay. 🙂'
};

function xpForLevel(level) { return level * 100; }

function renderXP(state) {
  const level = state.level || 1;
  const xp    = state.xp    || 0;
  const need  = xpForLevel(level);
  document.getElementById('level-num').textContent = level;
  document.getElementById('xp-cur').textContent    = xp;
  document.getElementById('xp-next').textContent   = need;
  document.getElementById('xp-fill').style.width   = Math.min(100, (xp / need) * 100) + '%';
}

function showLevelUp() {
  const toast = document.getElementById('levelup-toast');
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

function render({ state, mood, levelUp }) {
  if (!state) return;
  document.getElementById('age').textContent       = 'Day ' + (state.age || 0);
  document.getElementById('v-hunger').textContent  = state.hunger;
  document.getElementById('v-happy').textContent   = state.happiness;
  document.getElementById('v-energy').textContent  = state.energy ?? 100;
  document.getElementById('b-hunger').style.width  = state.hunger + '%';
  document.getElementById('b-happy').style.width   = state.happiness + '%';
  document.getElementById('b-energy').style.width  = (state.energy ?? 100) + '%';
  document.getElementById('mood-text').textContent = MOODS[mood] || MOODS.neutral;
  renderXP(state);
  if (levelUp) showLevelUp();
}

function send(type) {
  chrome.runtime.sendMessage({ type }, render);
}

document.getElementById('btn-feed').onclick  = () => send('FEED');
document.getElementById('btn-pet').onclick   = () => send('PET');
document.getElementById('btn-sleep').onclick = () => send('SLEEP');

document.getElementById('btn-play').onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.sendMessage(tabs[0].id, { type: 'OPEN_GAME' });
    window.close();
  });
};

document.getElementById('btn-reset').onclick = () => {
  if (confirm('Reset your pet? All progress will be lost.')) send('RESET');
};

chrome.runtime.sendMessage({ type: 'GET_STATE' }, render);

chrome.runtime.onMessage.addListener(msg => {
  if (msg.type === 'STATE_UPDATED') render(msg);
});

// ── Nume pet ──────────────────────────────────
const nameEl    = document.getElementById('name');
const nameInput = document.getElementById('name-input');
const editBtn   = document.getElementById('edit-name');

chrome.storage.local.get(['petName'], r => {
  nameEl.textContent = r.petName || 'Tamagotchi';
});

editBtn.addEventListener('click', () => {
  nameInput.value = nameEl.textContent;
  nameEl.style.display      = 'none';
  editBtn.style.display     = 'none';
  nameInput.style.display   = 'block';
  nameInput.focus();
});

nameInput.addEventListener('blur', saveName);
nameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter')  saveName();
  if (e.key === 'Escape') cancelEdit();
});

function saveName() {
  const val = nameInput.value.trim() || 'Tamagotchi';
  nameEl.textContent = val;
  chrome.storage.local.set({ petName: val });
  cancelEdit();
}

function cancelEdit() {
  nameInput.style.display = 'none';
  nameEl.style.display    = 'inline';
  editBtn.style.display   = 'inline';
}

// ── Hide pe site curent ───────────────────────
const cb    = document.getElementById('site-hide-cb');
const track = document.getElementById('toggle-track');

chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
  try {
    const host = new URL(tabs[0].url).hostname;
    chrome.storage.local.get(['hiddenSites'], r => {
      const sites = r.hiddenSites || [];
      const isHidden = sites.includes(host);
      cb.checked = isHidden;
      if (isHidden) track.classList.add('on');
    });

    cb.addEventListener('change', () => {
      track.classList.toggle('on', cb.checked);
      chrome.storage.local.get(['hiddenSites'], r => {
        let sites = r.hiddenSites || [];
        if (cb.checked) {
          if (!sites.includes(host)) sites.push(host);
        } else {
          sites = sites.filter(s => s !== host);
        }
        chrome.storage.local.set({ hiddenSites: sites });
        chrome.tabs.sendMessage(tabs[0].id, {
          type: cb.checked ? 'HIDE_PET' : 'SHOW_PET'
        });
      });
    });
  } catch(_) {}
});

// ── Sound toggle ──────────────────────────────
const soundCb    = document.getElementById('sound-cb');
const soundTrack = document.getElementById('sound-track');

chrome.storage.local.get(['soundOn'], r => {
  const on = r.soundOn !== false;
  soundCb.checked = on;
  if (!on) soundTrack.classList.add('off');
});

soundCb.addEventListener('change', () => {
  const on = soundCb.checked;
  soundTrack.classList.toggle('off', !on);
  chrome.storage.local.set({ soundOn: on });
});

// ── Teme fundal ──────────────────────────────
const THEMES = {
  dark:   { bg: '#0d1117', surface: '#161b22', border: '#21262d' },
  black:  { bg: '#000000', surface: '#0d0d0d', border: '#1a1a1a' },
  navy:   { bg: '#0a0f1e', surface: '#111827', border: '#1e2a3a' },
  purple: { bg: '#0f0a1e', surface: '#1a1030', border: '#2a1a40' },
  forest: { bg: '#0a1a0f', surface: '#0f2a18', border: '#1a3a25' },
  wine:   { bg: '#1a0a0f', surface: '#2a1018', border: '#3a1a22' }
};

function applyTheme(key) {
  const t = THEMES[key] || THEMES.dark;
  const r = document.documentElement.style;
  r.setProperty('--bg',      t.bg);
  r.setProperty('--surface', t.surface);
  r.setProperty('--border',  t.border);
  document.querySelectorAll('.dot').forEach(d => {
    d.classList.toggle('active', d.dataset.theme === key);
  });
}

document.querySelectorAll('.dot').forEach(dot => {
  dot.addEventListener('click', () => {
    applyTheme(dot.dataset.theme);
    chrome.storage.local.set({ bgTheme: dot.dataset.theme });
  });
});

chrome.storage.local.get(['bgTheme'], r => {
  applyTheme(r.bgTheme || 'dark');
});