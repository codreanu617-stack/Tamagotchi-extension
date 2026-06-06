// state/petState.js
// Incarcata inaintea celorlalte content scripts.
// Expune getPetState() si savePetState() folosind chrome.storage.

window.__petState = window.__petState || {

  defaults: {
    hunger:    20,
    happiness: 80,
    energy:    100,
    age:       0,
    born:      Date.now(),
    lastSeen:  Date.now()
  },

  async load() {
    return new Promise(resolve => {
      chrome.storage.local.get(['petState'], r => {
        resolve(r.petState || { ...this.defaults, born: Date.now(), lastSeen: Date.now() });
      });
    });
  },

  async save(state) {
    return new Promise(resolve => {
      chrome.storage.local.set({ petState: state }, resolve);
    });
  }

};