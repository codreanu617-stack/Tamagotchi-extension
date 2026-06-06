// content/petMenu.js
// Adauga un meniu la click-dreapta pe pet

(function () {
  let menu = null;

  function removeMenu() {
    if (menu) { menu.remove(); menu = null; }
  }

  function createMenu(px, py) {
    removeMenu();

    menu = document.createElement('div');
    menu.id = 'tama-menu';
    menu.style.left = px + 'px';
    menu.style.top  = py + 'px';

    const actions = [
      { label: '🍖 Hrănește',  type: 'FEED'  },
      { label: '🤗 Mângâie',   type: 'PET'   },
      { label: '💤 Somn',      type: 'SLEEP' },
      { label: '↺ Reset',      type: 'RESET' }
    ];

    for (const a of actions) {
      const btn = document.createElement('button');
      btn.textContent = a.label;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        chrome.runtime.sendMessage({ type: a.type });
        removeMenu();
      });
      menu.appendChild(btn);
    }

    document.documentElement.appendChild(menu);

    // Inchide la click in afara
    setTimeout(() => {
      document.addEventListener('click', removeMenu, { once: true });
    }, 0);
  }

  // Asteapta pana cand petul e creat
  function attachMenu() {
    const pet = document.getElementById('tama-pet');
    if (!pet) { setTimeout(attachMenu, 500); return; }

    pet.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      createMenu(e.clientX, e.clientY);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachMenu);
  } else {
    attachMenu();
  }
})();