// background.js

const KEY = 'petState';
const DEFAULTS = {
  hunger: 20, happiness: 80, energy: 100,
  age: 0, born: Date.now(), lastSeen: Date.now(),
  xp: 0, level: 1
};

function xpForLevel(level) {
  return level * 100;
}

function addXP(s, amount) {
  if (amount <= 0) return s;
  s.xp = (s.xp || 0) + amount;
  while (s.xp >= xpForLevel(s.level || 1)) {
    s.xp -= xpForLevel(s.level || 1);
    s.level = (s.level || 1) + 1;
  }
  return s;
}

async function load() {
  return new Promise(r => chrome.storage.local.get([KEY], res => r(res[KEY] || { ...DEFAULTS })));
}

async function save(s) {
  return new Promise(r => chrome.storage.local.set({ [KEY]: s }, r));
}

function decay(state) {
  const now = Date.now();
  const mins = (now - state.lastSeen) / 60000;
  const steps = Math.floor(mins / 10);
  if (steps > 0) {
    state.hunger    = Math.min(100, state.hunger    + steps * 5);
    state.happiness = Math.max(0,   state.happiness - steps * 3);
    state.energy    = Math.max(0,   state.energy    - steps * 2);
    state.age       = Math.floor((now - (state.born || now)) / 86400000);
  }
  state.lastSeen = now;
  if (!state.xp)    state.xp    = 0;
  if (!state.level) state.level = 1;
  return state;
}

function getMood(s) {
  if (s.hunger > 80)  return 'starving';
  if (s.energy < 20)  return 'tired';
  if (s.happiness < 25) return 'sad';
  if (s.happiness > 70 && s.hunger < 40) return 'happy';
  return 'neutral';
}

function updateBadge(s) {
  const map = {
    starving: ['!',  '#ef4444'],
    tired:    ['z',  '#6366f1'],
    sad:      [':(', '#f59e0b'],
    happy:    [':)', '#10b981'],
    neutral:  ['',   '#374151']
  };
  const [text, color] = map[getMood(s)];
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
}

async function broadcast(state, levelUp) {
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { type: 'STATE_UPDATED', state, mood: getMood(state) }).catch(() => {});
      if (levelUp) chrome.tabs.sendMessage(tab.id, { type: 'LEVEL_UP' }).catch(() => {});
    }
  } catch(_) {}
}

chrome.runtime.onInstalled.addListener(async () => {
  const s = decay(await load());
  await save(s);
  updateBadge(s);
  chrome.alarms.create('tick', { periodInMinutes: 10 });
});

chrome.runtime.onStartup.addListener(async () => {
  const s = decay(await load());
  await save(s);
  updateBadge(s);
});

chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name !== 'tick') return;
  const s = decay(await load());
  await save(s);
  updateBadge(s);
  broadcast(s);
});

chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
  (async () => {
    let s = decay(await load());
    const prevLevel = s.level;

    if (msg.type === 'FEED') {
      const gained = s.hunger > 0 ? 15 : 0;
      s.hunger    = Math.max(0,   s.hunger    - 30);
      s.happiness = Math.min(100, s.happiness + 10);
      addXP(s, gained);
    } else if (msg.type === 'PET') {
      const gained = s.happiness < 100 ? 10 : 0;
      s.happiness = Math.min(100, s.happiness + 15);
      addXP(s, gained);
    } else if (msg.type === 'SLEEP') {
      const gained = s.energy < 100 ? 5 : 0;
      s.energy    = Math.min(100, s.energy    + 40);
      s.happiness = Math.min(100, s.happiness + 5);
      addXP(s, gained);
    } else if (msg.type === 'GAME_XP') {
      addXP(s, Math.min(msg.amount || 0, 200));
    } else if (msg.type === 'RESET') {
      s = { ...DEFAULTS, born: Date.now(), lastSeen: Date.now() };
    }

    await save(s);
    updateBadge(s);
    broadcast(s, s.level > prevLevel);;
    respond({ state: s, mood: getMood(s), levelUp: s.level > prevLevel });
  })();
  return true;
});