// content/content.js

(function () {
  if (document.getElementById('tama-pet')) return;

  const W_PET = 96;
  const H_PET = 96;
  const GRAVITY = 0.45;

  const LINES = {
    happy:    ['Yay! 🎉', 'Wheee~', 'Wof ♥', 'Ham'],
    sad:      ['Pet me', 'Woar', '*oftat*'],
    starving: ['Foame!!! 😭', 'Mâncare!', '*stomac*'],
    tired:    ['Zzz... 😴', '*căscă*', 'Obosit...'],
    neutral:  ['Hmm.', '...', 'Bau!', '*clipește*', 'Hei!']
  };

  let x = window.innerWidth / 2 - W_PET / 2;
  let y = window.innerHeight - H_PET - 10;
  let vx = 1.0;
  let vy = 0;
  let onGround = false;
  let facingRight = true;
  let isResting = false;
  let restTimer = 0;
  let mood = 'neutral';
  let bubbleTimeout = null;
  let chatTimeout = null;
  let isFlying = false;
  let scrollTimeout = null;
  let lastScrollY = window.scrollY;
  let cursorX = 0;
  let cursorY = 0;
  let isDragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let mouseVelX = 0;
  let mouseVelY = 0;
  let sleepTimer = null;
  let isSleeping = false;
  let windowX = window.screenX;
  let windowY = window.screenY;
  let currentSprite = '';

  // ── Scroll ───────────────────────────────────
  window.addEventListener('scroll', () => {
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    if (delta < 0) {
      if (!onGround) { isFlying = false; vy = 30; }
    } else if (delta > 0) {
      isFlying = true;
      vy = -Math.min(delta * 0.8, 20);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => { isFlying = false; }, 300);
    }
  });

  // ── Elemente DOM ─────────────────────────────
  const pet = document.createElement('div');
  pet.id = 'tama-pet';
  pet.style.left = x + 'px';
  pet.style.top  = y + 'px';

  const bub = document.createElement('div');
  bub.id = 'tama-bubble';

  document.documentElement.appendChild(pet);
  document.documentElement.appendChild(bub);

  // ── Sprite ───────────────────────────────────
  function setSprite(name) {
    if (currentSprite === name) return;
    currentSprite = name;
    const url = chrome.runtime.getURL('images/' + name);
    pet.style.backgroundImage = 'url("' + url + '")';
  }
  setSprite('idle.gif');

  chrome.storage.local.get(['hiddenSites'], r => {
    const host = window.location.hostname;
    const sites = r.hiddenSites || [];
    if (sites.includes(host)) {
      pet.style.display = 'none';
      bub.style.display = 'none';
    }
  });

  // ── Bubble ───────────────────────────────────
  function showBubble(text, ms) {
    ms = ms || 2000;
    clearTimeout(bubbleTimeout);
    bub.textContent = text;
    bub.classList.add('show');
    updateBubblePos();
    bubbleTimeout = setTimeout(() => bub.classList.remove('show'), ms);
  }

  function updateBubblePos() {
    const bx = Math.min(x + W_PET / 2 - 40, window.innerWidth - 130);
    const by = y - 5;
    bub.style.left = Math.max(4, bx) + 'px';
    bub.style.top  = Math.max(4, by) + 'px';
  }

  // ── Particule ────────────────────────────────
  function spawnParticles() {
    for (let i = 0; i < 6; i++) {
      const p = document.createElement('div');
      p.style.cssText = `
        position: fixed; width: 3px; height: 3px;
        border-radius: 50%; background: #9ca3af;
        pointer-events: none; z-index: 2147483645;
        left: ${x + W_PET / 2}px; top: ${y + H_PET - 30}px;
      `;
      document.documentElement.appendChild(p);
      const angle = (Math.PI / 5) * i;
      const speed = 2 + Math.random() * 3;
      let px = x + W_PET / 2;
      let py = y + H_PET - 30;
      let pvx = Math.cos(angle) * speed * (Math.random() < 0.5 ? 1 : -1);
      let pvy = -Math.abs(Math.sin(angle) * speed);
      let opacity = 0.5;
      function animateParticle() {
        pvx *= 0.92; pvy += 0.3; px += pvx; py += pvy; opacity -= 0.04;
        p.style.left = px + 'px'; p.style.top = py + 'px'; p.style.opacity = opacity;
        if (opacity > 0) requestAnimationFrame(animateParticle); else p.remove();
      }
      requestAnimationFrame(animateParticle);
    }
  }

  // ── Confetti ─────────────────────────────────
  function spawnConfetti() {
    const colors = ['#3fb950', '#58a6ff', '#bc8cff', '#f0883e', '#f85149', '#ffd700'];
    for (let i = 0; i < 80; i++) {
      const c = document.createElement('div');
      const color = colors[Math.floor(Math.random() * colors.length)];
      const size  = 6 + Math.random() * 8;
      c.style.cssText = `
        position: fixed !important;
        width: ${size}px !important; height: ${size * 0.5}px !important;
        background: ${color} !important; border-radius: 2px !important;
        pointer-events: none !important; z-index: 2147483645 !important;
        left: ${Math.random() * window.innerWidth}px !important; top: -10px !important;
      `;
      document.documentElement.appendChild(c);
      let cx = parseFloat(c.style.left);
      let cy = -10;
      let cvx = (Math.random() - 0.5) * 3;
      let cvy = 2 + Math.random() * 4;
      let rot = Math.random() * 360;
      let rspin = (Math.random() - 0.5) * 8;
      let life = 1;
      function fall() {
        cx += cvx; cy += cvy; cvy += 0.1; rot += rspin; life -= 0.008;
        c.style.left = cx + 'px'; c.style.top = cy + 'px';
        c.style.transform = `rotate(${rot}deg)`; c.style.opacity = life;
        if (life > 0 && cy < window.innerHeight + 20) requestAnimationFrame(fall);
        else c.remove();
      }
      setTimeout(() => requestAnimationFrame(fall), Math.random() * 1000);
    }
  }

  typeof __testConfetti

  // Expune pentru testare
  window.__testConfetti = spawnConfetti;

  // ── Chatter ──────────────────────────────────
  function scheduleChat() {
    clearTimeout(chatTimeout);
    chatTimeout = setTimeout(() => {
      if (Math.random() < 0.6) {
        const pool = LINES[mood] || LINES.neutral;
        showBubble(pool[Math.floor(Math.random() * pool.length)]);
      }
      scheduleChat();
    }, 8000 + Math.random() * 12000);
  }
  scheduleChat();

  sleepTimer = setTimeout(() => {
    isSleeping = true;
    showBubble('💤', 99999999);
  }, 30000);

  // ── Mouse ────────────────────────────────────
  document.addEventListener('mousemove', e => {
    mouseVelX = e.clientX - lastMouseX;
    mouseVelY = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    cursorX = e.clientX;
    cursorY = e.clientY;

    if (isDragging) {
      x = e.clientX - dragOffsetX;
      y = e.clientY - dragOffsetY;
      pet.style.left = Math.round(x) + 'px';
      pet.style.top  = Math.round(y) + 'px';
      vx = 0; vy = 0;
    }
  });

  setInterval(() => {
    const dx = window.screenX - windowX;
    const dy = window.screenY - windowY;
    windowX = window.screenX;
    windowY = window.screenY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      vx += -dx * 0.3; vy += -dy * 0.3;
      vx = Math.max(-15, Math.min(15, vx));
      vy = Math.max(-15, Math.min(15, vy));
      if (onGround && Math.abs(dy) > 3) { vy = -Math.abs(dy) * 0.4; onGround = false; }
    }
  }, 16);

  // ── Mood ────────────────────────────────────
  function applyMood(state) {
    const hunger    = state.hunger    ?? 20;
    const happiness = state.happiness ?? 80;
    const energy    = state.energy    ?? 100;
    if      (hunger    >  80)             { mood = 'starving'; }
    else if (energy    <  20)             { mood = 'tired';    }
    else if (happiness <  25)             { mood = 'sad';      }
    else if (happiness > 70 && hunger<40) { mood = 'happy';    }
    else                                  { mood = 'neutral';  }
    setSprite('idle.gif');
  }

  function doBounce() {
    pet.classList.remove('bounce');
    void pet.offsetWidth;
    pet.classList.add('bounce');
    pet.addEventListener('animationend', () => pet.classList.remove('bounce'), { once: true });
  }

  // ── Click & Drag ─────────────────────────────
  pet.addEventListener('click', e => {
    e.stopPropagation();
    doBounce();
    showBubble('♥', 1200);
    chrome.runtime.sendMessage({ type: 'PET' }, resp => {
      if (resp && resp.state) applyMood(resp.state);
    });
  });

  pet.addEventListener('mousedown', e => {
    e.stopPropagation();
    isDragging = true;
    onGround = false;
    dragOffsetX = e.clientX - x;
    dragOffsetY = e.clientY - y;
    pet.style.cursor = 'grabbing';
    showBubble('😮', 800);
  });

  document.addEventListener('mouseup', e => {
    if (isDragging) {
      isDragging = false;
      pet.style.cursor = 'pointer';
      vx = mouseVelX * 0.4;
      vy = mouseVelY * 0.4;
      facingRight = vx >= 0;
      pet.style.transform = facingRight ? 'scaleX(1)' : 'scaleX(-1)';
      showBubble('Wee! 😵', 1000);
    }
    if (isSleeping) { isSleeping = false; bub.classList.remove('show'); }
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => { isSleeping = true; showBubble('💤', 99999999); }, 30000);
  });

  // ── Mesaje ───────────────────────────────────
  chrome.runtime.onMessage.addListener(msg => {
    if (msg.type === 'STATE_UPDATED' && msg.state) applyMood(msg.state);
    if (msg.type === 'LEVEL_UP') spawnConfetti();
    if (msg.type === 'HIDE_PET') { pet.style.display = 'none'; bub.style.display = 'none'; }
    if (msg.type === 'SHOW_PET') { pet.style.display = 'block'; bub.style.display = 'block'; }
  });

  chrome.runtime.sendMessage({ type: 'GET_STATE' }, resp => {
    if (resp && resp.state) applyMood(resp.state);
  });

  // ── Tick ─────────────────────────────────────
  function tick() {
    const VW = window.innerWidth;
    const VH = window.innerHeight;

    if (isDragging) { requestAnimationFrame(tick); return; }
    if (isSleeping && onGround) { vx = 0; requestAnimationFrame(tick); return; }

    if (isFlying) {
      vy = -4;
    } else {
      if (!onGround) vy += GRAVITY;
    }
    if (vy > 18) vy = 18;

    if (!isFlying) x += vx;
    y += vy;

    if (!onGround && !isDragging && !isFlying) vx *= 0.98;

    // Podea
    if (y + H_PET >= VH) {
      y = VH - H_PET;
      if (vy > 2) {
        spawnParticles();
        vy = -(vy * 0.5);
        pet.style.transition = 'transform 0.08s ease';
        pet.style.transform = facingRight ? 'scaleX(1.3) scaleY(0.7)' : 'scaleX(-1.3) scaleY(0.7)';
        setTimeout(() => {
          pet.style.transition = 'transform 0.12s ease';
          pet.style.transform = facingRight ? 'scaleX(1) scaleY(1)' : 'scaleX(-1) scaleY(1)';
        }, 80);
      } else {
        vy = 0;
        onGround = true;
      }
    } else {
      onGround = false;
    }

    // Tavan
    if (y < 0) { y = 0; vy = Math.abs(vy); }

    // Pereti
    if (!isFlying) {
      if (x <= 0) { x = 0; vx = Math.abs(vx); facingRight = true; pet.style.transform = 'scaleX(1)'; }
      if (x + W_PET >= VW) { x = VW - W_PET; vx = -Math.abs(vx); facingRight = false; pet.style.transform = 'scaleX(-1)'; }
    }

    // Comportament pe podea
    if (onGround && !isFlying) {
      if (isResting) {
        setSprite('Sit.png');
        vx = 0;
        restTimer--;
        if (restTimer <= 0) {
          isResting = false;
          setSprite('idle.gif');
          vx = (facingRight ? 1 : -1) * (1.0 + Math.random() * 0.5);
        }
      } else {
        setSprite('idle.gif');
        if (Math.random() < 0.008) { isResting = true; restTimer = 60 + Math.floor(Math.random() * 120); }
        if (Math.random() < 0.004) { vy = -(9 + Math.random() * 4); onGround = false; }
        if (Math.random() < 0.003) { vx = -vx; facingRight = vx > 0; pet.style.transform = facingRight ? 'scaleX(1)' : 'scaleX(-1)'; }
        const spd = 1.0 + Math.random() * 0.5;
        vx = (vx >= 0 ? 1 : -1) * spd;
      }
    }

    pet.style.left = Math.round(x) + 'px';
    pet.style.top  = Math.round(y) + 'px';
    if (bub.classList.contains('show')) updateBubblePos();

    requestAnimationFrame(tick);
  }

  window.addEventListener('load', () => {
    x = window.innerWidth / 2 - W_PET / 2;
    y = window.innerHeight - H_PET - 10;
    pet.style.left = Math.round(x) + 'px';
    pet.style.top  = Math.round(y) + 'px';
  });

  requestAnimationFrame(tick);

})();