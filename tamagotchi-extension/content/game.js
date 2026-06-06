// content/game.js

(function () {

  let ballEl = null;
  let ballActive = false;
  let animId = null;

  let bx, by, bvx, bvy;
  const R        = 16;
  const GRAVITY  = 0.45;
  const BOUNCE   = 0.55;
  const FRICTION = 0.99;

  let angle    = 0;
  let squashY  = 1;
  let squashX  = 1;
  let wasInAir = false;

  let dragging = false;
  let dragOX = 0, dragOY = 0;
  let lastMX = 0, lastMY = 0;
  let velMX  = 0, velMY  = 0;

  let petWaitTimer = 0;
  let petTargeting = false;

  // AudioContext reutilizat
  let audioCtx = null;

  function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function getPet() { return document.getElementById('tama-pet'); }

  // ── Sunet ────────────────────────────────────
  function playPop() {
    chrome.storage.local.get(['soundOn'], r => {
      if (r.soundOn === false) return;
      try {
        const ctx  = getAudioCtx();
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
      } catch(_) {}
    });
  }

  // ── Creare minge ─────────────────────────────
  function createBall() {
    if (document.getElementById('tama-ball')) return;

    const FLOOR = window.innerHeight - 28;
    const pet   = getPet();

    bx  = pet ? parseFloat(pet.style.left) + 48 + 60 : window.innerWidth / 2;
    by  = FLOOR - R;
    bvx = 2;
    bvy = -5;

    ballEl = document.createElement('div');
    ballEl.id = 'tama-ball';
    ballEl.style.cssText = `
      position: fixed !important;
      width: ${R * 2}px !important;
      height: ${R * 2}px !important;
      border-radius: 50% !important;
      background-image: url("${chrome.runtime.getURL('images/ball.png')}") !important;
      background-size: contain !important;
      background-repeat: no-repeat !important;
      background-position: center !important;
      z-index: 2147483644 !important;
      cursor: grab !important;
      user-select: none !important;
      transform-origin: center center !important;
    `;
    document.documentElement.appendChild(ballEl);
    ballActive = true;

    ballEl.addEventListener('mousedown', e => {
      e.stopPropagation();
      dragging = true;
      dragOX = e.clientX - bx;
      dragOY = e.clientY - by;
      lastMX = e.clientX;
      lastMY = e.clientY;
      velMX = velMY = 0;
      bvx = bvy = 0;
      ballEl.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup',   onMouseUp);

    animId = requestAnimationFrame(loop);
  }

  function onMouseMove(e) {
    if (!dragging) return;
    velMX = e.clientX - lastMX;
    velMY = e.clientY - lastMY;
    lastMX = e.clientX;
    lastMY = e.clientY;
    bx = e.clientX - dragOX;
    by = e.clientY - dragOY;
    ballEl.style.left = Math.round(bx - R) + 'px';
    ballEl.style.top  = Math.round(by - R) + 'px';
  }

  function onMouseUp() {
    if (!dragging) return;
    dragging = false;
    ballEl.style.cursor = 'grab';
    bvx = velMX * 0.6;
    bvy = velMY * 0.6;
  }

  function removeBall() {
    ballActive = false;
    cancelAnimationFrame(animId);
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup',   onMouseUp);
    if (ballEl) { ballEl.remove(); ballEl = null; }
  }

  // ── Fizica ────────────────────────────────────
  function loop() {
    if (!ballActive) return;

    const VW    = window.innerWidth;
    const VH    = window.innerHeight;
    const FLOOR = VH - 28;

    if (!dragging) {
      bvy += GRAVITY;
      bvx *= FRICTION;
      bx  += bvx;
      by  += bvy;

      angle += bvx * 2;

      const onGround = by + R >= FLOOR;
      if (onGround && wasInAir && Math.abs(bvy) > 3) {
        squashY = 0.6;
        squashX = 1.4;
      }
      wasInAir = !onGround;

      squashY += (1 - squashY) * 0.25;
      squashX += (1 - squashX) * 0.25;

      if (by + R >= FLOOR) { by = FLOOR - R; bvy = -Math.abs(bvy) * BOUNCE; bvx *= 0.88; if (Math.abs(bvy) < 0.8) bvy = 0; else playPop(); }
      if (by - R <= 0)     { by = R;         bvy =  Math.abs(bvy) * BOUNCE; playPop(); }
      if (bx - R <= 0)     { bx = R;         bvx =  Math.abs(bvx) * BOUNCE; playPop(); }
      if (bx + R >= VW)    { bx = VW - R;    bvx = -Math.abs(bvx) * BOUNCE; playPop(); }

      ballEl.style.left      = Math.round(bx - R) + 'px';
      ballEl.style.top       = Math.round(by - R) + 'px';
      ballEl.style.transform = `rotate(${angle.toFixed(1)}deg) scaleX(${squashX.toFixed(3)}) scaleY(${squashY.toFixed(3)})`;
    }

    petChase();
    animId = requestAnimationFrame(loop);
  }

  // ── Pet alearga ───────────────────────────────
  function petChase() {
    const pet = getPet();
    if (!pet || dragging) return;

    const FLOOR = window.innerHeight - 28;
    const petX  = parseFloat(pet.style.left) || 0;
    const petCX = petX + 48;
    const petCY = FLOOR - 48;

    const dx   = bx - petCX;
    const dy   = by - petCY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < R + 44) {
      playPop();
      const nx  = dx / (dist || 1);
      const spd = 5 + Math.random() * 4;
      bvx = nx * spd;
      bvy = -(3 + Math.random() * 3);

      const flipped = pet.style.transform === 'scaleX(-1)';
      pet.style.transition = 'transform 0.07s ease';
      pet.style.transform  = flipped ? 'scaleX(-1.3) scaleY(0.75)' : 'scaleX(1.3) scaleY(0.75)';
      setTimeout(() => {
        pet.style.transition = 'transform 0.1s ease';
        pet.style.transform  = flipped ? 'scaleX(-1) scaleY(1)' : 'scaleX(1) scaleY(1)';
      }, 70);

      petTargeting = false;
      petWaitTimer = 40 + Math.floor(Math.random() * 80);
      return;
    }

    if (petWaitTimer > 0) { petWaitTimer--; return; }

    petTargeting = true;

    const speed = 2.2;
    const newX  = petX + (dx > 0 ? speed : -speed);
    pet.style.left      = Math.round(Math.max(0, Math.min(window.innerWidth - 96, newX))) + 'px';
    pet.style.transform = dx > 0 ? 'scaleX(1)' : 'scaleX(-1)';

    if (dist < 70) {
      petTargeting = false;
      pet.style.transform = '';
    }
  }

  // ── Mesaje ───────────────────────────────────
  chrome.runtime.onMessage.addListener(msg => {
    if (msg.type === 'OPEN_GAME') {
      if (ballActive) removeBall();
      else createBall();
    }
  });

})();