// state/petLogic.js

window.__petLogic = window.__petLogic || {

  applyDecay(state) {
    const now = Date.now();
    const mins = (now - state.lastSeen) / 60000;
    if (mins >= 1) {
      const steps = Math.floor(mins / 10);
      if (steps > 0) {
        state.hunger    = Math.min(100, state.hunger    + steps * 5);
        state.happiness = Math.max(0,   state.happiness - steps * 3);
        state.energy    = Math.max(0,   state.energy    - steps * 2);
      }
      state.age     = Math.floor((now - state.born) / 86400000);
      state.lastSeen = now;
    }
    return state;
  },

  getMood(state) {
    if (state.hunger    >  80) return 'starving';
    if (state.energy    <  20) return 'tired';
    if (state.happiness <  25) return 'sad';
    if (state.happiness >  70 && state.hunger < 40) return 'happy';
    return 'neutral';
  },

  feed(state) {
    state.hunger    = Math.max(0,   state.hunger    - 30);
    state.happiness = Math.min(100, state.happiness + 10);
    return state;
  },

  pet(state) {
    state.happiness = Math.min(100, state.happiness + 15);
    return state;
  },

  sleep(state) {
    state.energy    = Math.min(100, state.energy    + 40);
    state.happiness = Math.min(100, state.happiness + 5);
    return state;
  }

};