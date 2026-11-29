// Main Simulation Loop, On-Rails Physics, Coughing Kid AI, Breath/Spritz Gameplay & Polaroid Finale
// 422 Sycamore Split-Level — An On-Rails Suburban Biohazard Dark Ride

window.SplitLevelRide = window.SplitLevelRide || {};

(function (NS) {
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerpAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  class SplitLevelGame {
    constructor() {
      this.canvas = document.getElementById('ride-canvas');
      this.minimapCanvas = document.getElementById('minimap-canvas');
      this.polaroidCanvas = document.getElementById('polaroid-canvas');

      this.sound = new NS.SoundEngine();
      this.renderer = new NS.DioramaRenderer(this.canvas, this.minimapCanvas);

      this.world = this._createWorld();
      this.state = this._createInitialState();

      this.lastTime = 0;
      this.elapsed = 0;
      this.rafId = null;

      // Zone arc-length spans for accurate minimap progress
      this.zoneSpans = this._computeZoneSpans();

      this._bindUI();
      this._bindInputs();
      this._handleResize();
      window.addEventListener('resize', () => this._handleResize());
      window.addEventListener('orientationchange', () => setTimeout(() => this._handleResize(), 120));
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => this._handleResize());
      }

      // Start live render loop (renders atmospheric twilight front porch during title screen!)
      this.lastTime = performance.now();
      this._loop(this.lastTime);
    }

    _createWorld() {
      const spline = new NS.SplineTrack();
      const quads = NS.buildArchitecture();
      const props = NS.buildProps();
      const kids = NS.buildKids(spline);
      return { spline, quads, props, kids };
    }

    _computeZoneSpans() {
      const spans = {};
      const samples = this.world.spline.samples;
      for (let i = 0; i < samples.length; i++) {
        const sm = samples[i];
        if (!spans[sm.zone]) spans[sm.zone] = { minS: sm.s, maxS: sm.s };
        else {
          if (sm.s < spans[sm.zone].minS) spans[sm.zone].minS = sm.s;
          if (sm.s > spans[sm.zone].maxS) spans[sm.zone].maxS = sm.s;
        }
      }
      return spans;
    }

    _createInitialState() {
      const startSample = this.world.spline.sampleAtS(0);
      return {
        mode: 'title', // 'title' | 'riding' | 'paused' | 'finished'
        tourMode: false, // true = Pure Tour Mode (no compromise warning)
        speedSetting: 1.0, // 0.75 (Slow) | 1.0 (Classic) | 1.35 (Express)

        s: 0.2,
        zoneId: 0,
        zoneProgress: 0,
        speedNorm: 0,

        camPos: [startSample.x, startSample.y + 1.18, startSample.z],
        camYaw: Math.atan2(startSample.tx, startSample.tz),
        camPitch: 0,
        smoothBaseYaw: Math.atan2(startSample.tx, startSample.tz),
        smoothBasePitch: 0,

        // Player look & aim
        isTouch: ('ontouchstart' in window) || (navigator.maxTouchPoints > 0),
        normMouseX: 0,
        normMouseY: 0,
        lookYaw: 0,
        lookPitch: 0,
        aimX: 480,
        aimY: 300,
        hoveredKid: null,

        // Breath-hold turtleneck shield
        breathInputHeld: false,
        breath: 100,
        gaspCooldown: 0,
        turtleneckLift: 0,

        // Pine-Shield '74 Disinfectant Spritz
        spritzCharges: 3.0,
        maxSpritz: 3.0,
        spritzAnim: 0,

        // Exposure / Immune System
        exposure: 0, // 0..100%
        compromised: false,
        hygieneScore: 0,
        hitFlash: 0,
        hitThrottle: 0,
        shake: 0,
        cameraFlash: 0,
        photoSnapped: false,

        // Particles & visor droplets
        particles: [],
        visorDroplets: [],
        toastText: '',
        toastTimer: 0,

        // Audio cadence timers
        railClackDist: 0,
        chainTickDist: 0,

        // Stats for Souvenir Polaroid Report Card!
        stats: {
          coughsWitnessed: 0,
          kidsSpritzed: 0,
          preemptiveSpritzes: 0,
          cloudsBlocked: 0,
          dropletsTaken: 0,
          maxBreathHold: 0,
          curBreathHold: 0
        }
      };
    }

    _handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(320, Math.floor(rect.height * dpr));
      this.state.aimX = this.canvas.width * 0.5;
      this.state.aimY = this.canvas.height * 0.48;
    }

    _bindUI() {
      this.elTitle = document.getElementById('title-overlay');
      this.elHud = document.getElementById('ride-hud');
      this.elPause = document.getElementById('pause-overlay');
      this.elFinish = document.getElementById('finish-overlay');

      this.elZoneBanner = document.getElementById('zone-banner');
      this.elZoneCode = document.getElementById('zone-code');
      this.elZoneName = document.getElementById('zone-name');
      this.elZoneSub = document.getElementById('zone-sub');
      this.elToast = document.getElementById('action-toast');

      this.elExposureBar = document.getElementById('exposure-fill');
      this.elExposureVal = document.getElementById('exposure-val');
      this.elBreathBar = document.getElementById('breath-fill');
      this.elSpritzPips = document.getElementById('spritz-pips');
      this.elScoreVal = document.getElementById('score-val');
      this.elModeBadge = document.getElementById('mode-badge');
      this.elProgressFill = document.getElementById('ride-progress-fill');

      // Title mode launch buttons
      document.getElementById('btn-start-survival').addEventListener('click', () => this.startRide(false));
      document.getElementById('btn-start-tour').addEventListener('click', () => this.startRide(true));

      // Top HUD quick controls
      const btnSpeed = document.getElementById('btn-speed');
      btnSpeed.addEventListener('click', () => {
        const speeds = [0.75, 1.0, 1.35];
        const labels = ['SLOW', '1.0x', 'FAST'];
        const idx = (speeds.indexOf(this.state.speedSetting) + 1) % speeds.length;
        this.state.speedSetting = speeds[idx];
        btnSpeed.textContent = `RAIL: ${labels[idx]}`;
      });

      const btnMute = document.getElementById('btn-mute');
      btnMute.addEventListener('click', () => {
        this.sound.setMuted(!this.sound.muted);
        btnMute.textContent = this.sound.muted ? 'SFX: OFF' : 'SFX: ON';
      });

      document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-restart-pause').addEventListener('click', () => this.startRide(this.state.tourMode));
      document.getElementById('btn-title-pause').addEventListener('click', () => this.returnToTitle());

      // Touch / clickable action buttons on bottom console (supports simultaneous multi-touch!)
      this.elBtnBreath = document.getElementById('btn-breath-touch');
      const setBreathBtn = (held) => {
        this.state.breathInputHeld = held;
        this.elBtnBreath.classList.toggle('holding', held);
      };
      this.elBtnBreath.addEventListener('mousedown', (e) => { e.stopPropagation(); this.sound.init(); setBreathBtn(true); });
      this.elBtnBreath.addEventListener('mouseup', (e) => { e.stopPropagation(); setBreathBtn(false); });
      this.elBtnBreath.addEventListener('mouseleave', () => setBreathBtn(false));
      this.elBtnBreath.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.state.isTouch = true;
        this.sound.init();
        setBreathBtn(true);
      }, { passive: false });
      this.elBtnBreath.addEventListener('touchend', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setBreathBtn(false);
      }, { passive: false });
      this.elBtnBreath.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        setBreathBtn(false);
      }, { passive: false });

      const btnSpritz = document.getElementById('btn-spritz-touch');
      btnSpritz.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.state.isTouch = true;
        this.sound.init();
        this.triggerSpritz();
      }, { passive: false });
      btnSpritz.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.state.isTouch) return; // already handled on touchstart with zero delay
        this.triggerSpritz();
      });

      // Finish screen replay buttons
      document.getElementById('btn-ride-again').addEventListener('click', () => this.startRide(this.state.tourMode));
      document.getElementById('btn-ride-other-mode').addEventListener('click', () => this.startRide(!this.state.tourMode));
    }

    _bindInputs() {
      const updateAimFromClient = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / Math.max(1, rect.width);
        const scaleY = this.canvas.height / Math.max(1, rect.height);
        const mx = clamp((clientX - rect.left) * scaleX, 0, this.canvas.width);
        const my = clamp((clientY - rect.top) * scaleY, 0, this.canvas.height);
        this.state.aimX = mx;
        this.state.aimY = my;
        this.state.normMouseX = clamp((mx / this.canvas.width) * 2 - 1, -1, 1);
        this.state.normMouseY = clamp((my / this.canvas.height) * 2 - 1, -1, 1);
      };

      // Mouse movement for flashlight aim & subtle dark-ride head look
      this.canvas.addEventListener('mousemove', (e) => {
        updateAimFromClient(e.clientX, e.clientY);
      });

      // Full multi-touch canvas controls:
      // - Drag anywhere on canvas to steer brass flashlight & look around
      // - Tap directly on a coughing kid (or quick-tap screen) to spritz Pine-Shield '74 right there!
      let activeCanvasTouchId = null;
      let touchStartX = 0;
      let touchStartY = 0;
      let touchStartTime = 0;
      let touchMovedDist = 0;

      this.canvas.addEventListener('touchstart', (e) => {
        if (this.state.mode !== 'riding') return;
        e.preventDefault();
        this.state.isTouch = true;
        this.sound.init();
        if (activeCanvasTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          activeCanvasTouchId = t.identifier;
          touchStartX = t.clientX;
          touchStartY = t.clientY;
          touchStartTime = performance.now();
          touchMovedDist = 0;
          updateAimFromClient(t.clientX, t.clientY);
        }
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        if (this.state.mode !== 'riding' || activeCanvasTouchId === null) return;
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === activeCanvasTouchId) {
            touchMovedDist = Math.max(touchMovedDist, Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY));
            updateAimFromClient(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: false });

      const finishCanvasTouch = (e, allowTapSpritz) => {
        if (activeCanvasTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === activeCanvasTouchId) {
            const dur = performance.now() - touchStartTime;
            if (allowTapSpritz && this.state.mode === 'riding' && touchMovedDist < 26 && dur < 340) {
              updateAimFromClient(t.clientX, t.clientY);
              this.triggerSpritz();
            }
            activeCanvasTouchId = null;
            break;
          }
        }
      };

      this.canvas.addEventListener('touchend', (e) => {
        if (this.state.mode === 'riding') e.preventDefault();
        finishCanvasTouch(e, true);
      }, { passive: false });

      this.canvas.addEventListener('touchcancel', (e) => {
        finishCanvasTouch(e, false);
      }, { passive: false });

      // Prevent context menu so Right-Click can smoothly hold breath!
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Left-Click = Pine-Shield Disinfectant Spritz | Right-Click (Hold) = Hold Breath / Turtleneck
      this.canvas.addEventListener('mousedown', (e) => {
        if (this.state.mode !== 'riding') return;
        this.sound.init();
        if (e.button === 0) {
          this.triggerSpritz();
        } else if (e.button === 2) {
          this.state.breathInputHeld = true;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 2) {
          this.state.breathInputHeld = false;
        }
      });

      // Keyboard controls
      window.addEventListener('keydown', (e) => {
        if (this.state.mode === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          this.startRide(false);
          return;
        }
        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (this.state.mode === 'riding' || this.state.mode === 'paused') {
            this.togglePause();
          }
          return;
        }
        if (this.state.mode !== 'riding') return;

        if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') {
          e.preventDefault();
          this.state.breathInputHeld = true;
        } else if (e.code === 'KeyE' || e.code === 'KeyF') {
          e.preventDefault();
          this.triggerSpritz();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') {
          this.state.breathInputHeld = false;
        }
      });
    }

    startRide(tourMode = false) {
      this.sound.init();
      this.sound.startAmbience();

      this.world = this._createWorld();
      this.state = this._createInitialState();
      this.state.mode = 'riding';
      this.state.tourMode = tourMode;
      this.state.aimX = this.canvas.width * 0.5;
      this.state.aimY = this.canvas.height * 0.48;

      this.elTitle.classList.add('hidden');
      this.elPause.classList.add('hidden');
      this.elFinish.classList.add('hidden');
      this.elHud.classList.remove('hidden');

      this.elModeBadge.textContent = tourMode ? 'PURE TOUR MODE' : 'SURVIVAL RIDE';
      this.elModeBadge.className = tourMode ? 'mode-pill tour' : 'mode-pill survival';

      this._showZoneBanner(0);
      this.sound.setZoneMood(0);
      this._updateHudDOM();
    }

    togglePause() {
      if (this.state.mode === 'riding') {
        this.state.mode = 'paused';
        this.state.breathInputHeld = false;
        this.sound.setBreathHold(false);
        this.elPause.classList.remove('hidden');
      } else if (this.state.mode === 'paused') {
        this.state.mode = 'riding';
        this.elPause.classList.add('hidden');
        this.lastTime = performance.now();
      }
    }

    returnToTitle() {
      this.sound.setBreathHold(false);
      this.sound.stopAmbience();
      this.world = this._createWorld();
      this.state = this._createInitialState();
      this.state.mode = 'title';
      this.elPause.classList.add('hidden');
      this.elFinish.classList.add('hidden');
      this.elHud.classList.add('hidden');
      this.elTitle.classList.remove('hidden');
    }

    showToast(text, duration = 1.65) {
      this.state.toastText = text;
      this.state.toastTimer = duration;
      this.elToast.textContent = text;
      this.elToast.classList.add('visible');
    }

    _showZoneBanner(zoneId) {
      const z = NS.ZONES[zoneId];
      if (!z) return;
      this.elZoneCode.textContent = z.code;
      this.elZoneName.textContent = z.name;
      this.elZoneSub.textContent = z.subtitle;
      this.elZoneBanner.classList.remove('show');
      void this.elZoneBanner.offsetWidth; // trigger reflow for smooth fade animation
      this.elZoneBanner.classList.add('show');
    }

    // =========================================================================
    // PINE-SHIELD '74 DISINFECTANT SPRITZ ACTION
    // =========================================================================
    triggerSpritz() {
      const st = this.state;
      if (st.mode !== 'riding') return;
      if (st.spritzCharges < 1.0) {
        this.showToast('PINE-SHIELD RECHARGING...', 0.9);
        return;
      }

      st.spritzCharges = Math.max(0, st.spritzCharges - 1.0);
      st.spritzAnim = 1.0;
      this.sound.playSpritz();

      // 1. Disintegrate nearby green germ mist clouds right in front of the cart!
      let clearedClouds = 0;
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        if (pt.kind === 'germ_mist' || pt.kind === 'droplet') {
          const dist = Math.hypot(pt.x - st.camPos[0], pt.y - st.camPos[1], pt.z - st.camPos[2]);
          if (dist < 4.5) {
            pt.kind = 'lysol_sparkle';
            pt.vx *= -0.35;
            pt.vy += 0.5;
            pt.vz *= -0.35;
            pt.life = Math.min(pt.life, 0.45);
            pt.maxLife = 0.5;
            pt.radius *= 0.45;
            clearedClouds++;
          }
        }
      }

      // 2. Check if aiming at a coughing kid (hoveredKid or closest kid near cursor/tap)!
      let target = st.hoveredKid;
      if (!target) {
        // Generous aim assist (extra generous on mobile touchscreens!)
        let bestDist = st.isTouch ? 145 : 95;
        for (let i = 0; i < this.world.kids.length; i++) {
          const k = this.world.kids[i];
          if (k.spritzed || !k.screenRect) continue;
          const cx = k.screenRect.x + k.screenRect.w * 0.5;
          const cy = k.screenRect.y + k.screenRect.h * 0.4;
          const d = Math.hypot(cx - st.aimX, cy - st.aimY);
          const worldD = Math.hypot(k.curPos[0] - st.camPos[0], k.curPos[2] - st.camPos[2]);
          if (d < bestDist && worldD < 9.5) {
            bestDist = d;
            target = k;
          }
        }
      }

      if (target && !target.spritzed) {
        const preemptive = (target.state === 'inhale' || target.state === 'waiting');
        target.spritzed = true;
        target.state = 'spritzed';
        target.stateTime = 0;
        target.mouthOpen = 0;
        target.coughPulse = 0;
        target.spritzFlash = 2.2;

        const pan = clamp((st.aimX / this.canvas.width) * 2 - 1, -0.85, 0.85);
        this.sound.playKidSpritzRecoil(pan);

        st.stats.kidsSpritzed++;
        if (preemptive) {
          st.stats.preemptiveSpritzes++;
          st.hygieneScore += 250;
          this.showToast(`PRE-EMPTIVE SANITATION! +250 (${target.name})`, 1.7);
        } else {
          st.hygieneScore += 150;
          this.showToast(`COUGH DEFLECTED! +150 (${target.name})`, 1.5);
        }

        // Burst sparkling disinfectant bubbles around the spritzed kid!
        for (let b = 0; b < 14; b++) {
          st.particles.push({
            kind: 'lysol_sparkle',
            x: target.curPos[0] + (Math.random() - 0.5) * 0.55,
            y: target.curPos[1] + target.height * 0.72 + (Math.random() - 0.5) * 0.4,
            z: target.curPos[2] + (Math.random() - 0.5) * 0.55,
            vx: (Math.random() - 0.5) * 1.4,
            vy: 0.4 + Math.random() * 1.2,
            vz: (Math.random() - 0.5) * 1.4,
            radius: 0.08 + Math.random() * 0.08,
            life: 0.7 + Math.random() * 0.4,
            maxLife: 1.1,
            baseAlpha: 0.9
          });
        }
      } else if (clearedClouds >= 3) {
        st.hygieneScore += 60;
        this.showToast('MIST CLOUD SANITIZED! +60', 1.15);
      }
    }

    // =========================================================================
    // MAIN LOOP
    // =========================================================================
    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      if (this.state.mode === 'title') {
        this.elapsed += dt;
        this._updateTitlePreview(dt);
        this.renderer.render(this.world, this.state, this.elapsed);
      } else if (this.state.mode === 'riding') {
        this.elapsed += dt;
        this._updateRide(dt);
        this.renderer.render(this.world, this.state, this.elapsed);
        this._updateHudDOM();
      } else if (this.state.mode === 'paused' || this.state.mode === 'finished') {
        this.renderer.render(this.world, this.state, this.elapsed);
      }

      this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _updateTitlePreview(dt) {
      const st = this.state;
      const sample = this.world.spline.sampleAtS(1.2 + Math.sin(this.elapsed * 0.35) * 0.6);
      st.camPos = [sample.x, sample.y + 1.18 + Math.sin(this.elapsed * 1.1) * 0.02, sample.z];
      st.camYaw = Math.sin(this.elapsed * 0.28) * 0.14;
      st.camPitch = 0.03 + Math.sin(this.elapsed * 0.5) * 0.02;
      st.aimX = this.canvas.width * (0.5 + Math.sin(this.elapsed * 0.45) * 0.22);
      st.aimY = this.canvas.height * (0.48 + Math.cos(this.elapsed * 0.6) * 0.08);
      // Let Toby on the porch occasionally do a silent ambient inhale/cough preview!
      const toby = this.world.kids[0];
      if (toby) {
        const cycle = (this.elapsed % 4.6);
        if (cycle < 0.7) {
          toby.state = 'inhale';
          toby.mouthOpen = (cycle / 0.7) * 0.6;
          toby.coughPulse = 0;
        } else if (cycle < 1.6) {
          toby.state = 'cough';
          toby.mouthOpen = 1.0;
          toby.coughPulse = Math.max(0, Math.sin((cycle - 0.7) * 14));
        } else {
          toby.state = 'waiting';
          toby.mouthOpen = Math.max(0, toby.mouthOpen - dt * 3);
          toby.coughPulse = 0;
        }
      }
    }

    _updateRide(dt) {
      const st = this.state;
      const spline = this.world.spline;
      const prevZone = st.zoneId;

      // 1. Advance cart smoothly along the split-level track spline!
      const curZoneDef = NS.ZONES[st.zoneId] || NS.ZONES[0];
      const baseSpeed = 2.05; // m/s (~2.2 minutes full split-level dark ride!)
      const cartSpeed = baseSpeed * curZoneDef.speedMul * st.speedSetting;
      st.speedNorm = cartSpeed / baseSpeed;
      st.s = Math.min(spline.totalLength, st.s + cartSpeed * dt);

      const sm = spline.sampleAtS(st.s);
      st.zoneId = sm.zone;
      const span = this.zoneSpans[st.zoneId] || { minS: 0, maxS: 1 };
      st.zoneProgress = clamp((st.s - span.minS) / Math.max(0.1, span.maxS - span.minS), 0, 1);

      // Zone transition banner & mood shift!
      if (st.zoneId !== prevZone) {
        this._showZoneBanner(st.zoneId);
        this.sound.setZoneMood(st.zoneId);
      }

      // Rail joint clack-clack & uphill split-level stair chain-lift ticks!
      const distStep = cartSpeed * dt;
      st.railClackDist += distStep;
      if (st.railClackDist >= 2.2) {
        st.railClackDist = 0;
        this.sound.playRailClack(st.speedNorm);
      }
      if (curZoneDef.isChainLift) {
        st.chainTickDist += distStep;
        if (st.chainTickDist >= 0.42) {
          st.chainTickDist = 0;
          this.sound.playChainLiftTick();
        }
      }

      // Smooth camera tracking + player interactive head-look!
      const targetBaseYaw = Math.atan2(sm.tx, sm.tz);
      const targetBasePitch = Math.asin(clamp(sm.ty, -0.68, 0.68)) * 0.78;
      st.smoothBaseYaw = lerpAngle(st.smoothBaseYaw, targetBaseYaw, Math.min(1, dt * 3.4));
      st.smoothBasePitch += (targetBasePitch - st.smoothBasePitch) * Math.min(1, dt * 3.6);

      const targetLookYaw = st.normMouseX * 0.36;
      const targetLookPitch = -st.normMouseY * 0.22;
      st.lookYaw += (targetLookYaw - st.lookYaw) * Math.min(1, dt * 8.5);
      st.lookPitch += (targetLookPitch - st.lookPitch) * Math.min(1, dt * 8.5);

      const bobY = Math.sin(st.s * 3.6) * 0.018 * st.speedNorm;
      st.camPos = [sm.x, sm.y + 1.18 + bobY, sm.z];
      st.camYaw = st.smoothBaseYaw + st.lookYaw;
      st.camPitch = clamp(st.smoothBasePitch + st.lookPitch, -0.75, 0.72);

      // 2. Update Breath-Hold Turtleneck Shield!
      if (st.gaspCooldown > 0) st.gaspCooldown = Math.max(0, st.gaspCooldown - dt);
      const canHold = st.breathInputHeld && st.gaspCooldown <= 0 && st.breath > 0;

      if (canHold) {
        st.turtleneckLift = Math.min(1, st.turtleneckLift + dt * 6.5);
        st.breath = Math.max(0, st.breath - dt * 23.5);
        st.stats.curBreathHold += dt;
        if (st.stats.curBreathHold > st.stats.maxBreathHold) {
          st.stats.maxBreathHold = st.stats.curBreathHold;
        }
        this.sound.setBreathHold(true);

        if (st.breath <= 0) {
          // Out of air — forced desperate GASP!
          st.gaspCooldown = 1.45;
          st.stats.curBreathHold = 0;
          this.sound.setBreathHold(false);
          this.sound.playGasp();
          this.showToast('GASPED FOR AIR!!', 1.3);
        }
      } else {
        st.turtleneckLift = Math.max(0, st.turtleneckLift - dt * 5.8);
        st.breath = Math.min(100, st.breath + dt * 36.0);
        st.stats.curBreathHold = 0;
        this.sound.setBreathHold(false);
      }

      // 3. Recharge Pine-Shield Spritz charges & animate can
      if (st.spritzCharges < st.maxSpritz) {
        st.spritzCharges = Math.min(st.maxSpritz, st.spritzCharges + dt * 0.34);
      }
      if (st.spritzAnim > 0) st.spritzAnim = Math.max(0, st.spritzAnim - dt * 2.6);
      if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - dt * 1.4);
      if (st.hitThrottle > 0) st.hitThrottle = Math.max(0, st.hitThrottle - dt);
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 2.8);
      if (st.cameraFlash > 0) st.cameraFlash = Math.max(0, st.cameraFlash - dt * 1.4);

      if (st.toastTimer > 0) {
        st.toastTimer -= dt;
        if (st.toastTimer <= 0) {
          this.elToast.classList.remove('visible');
        }
      }

      // 4. Update all 19 Open-Mouth Coughing Kids!
      this._updateKids(dt);

      // 5. Update 3D Volumetric Germ Mist Particles & Exposure Collisions!
      this._updateParticles(dt);

      // 6. Update Visor Droplets sliding slowly down player's glasses!
      for (let i = st.visorDroplets.length - 1; i >= 0; i--) {
        const d = st.visorDroplets[i];
        d.y += d.vy * dt;
        d.streak = Math.min(2.2, d.streak + dt * 0.25);
        d.alpha -= dt * 0.085;
        if (d.alpha <= 0 || d.y > this.canvas.height + 40) {
          st.visorDroplets.splice(i, 1);
        }
      }

      // 7. End-of-Ride Photo Booth Flash & Polaroid Finale!
      if (!st.photoSnapped && st.s >= spline.totalLength - 1.35) {
        st.photoSnapped = true;
        st.cameraFlash = 1.15;
        this.sound.playCameraFlash();
        this.sound.setBreathHold(false);
        this.showToast('*KA-CHINK!* SOUVENIR PHOTO CAPTURED!', 2.0);
      }
      if (st.s >= spline.totalLength - 0.05) {
        this._finishRide();
      }
    }

    _updateKids(dt) {
      const st = this.state;
      const kids = this.world.kids;

      for (let i = 0; i < kids.length; i++) {
        const k = kids[i];
        if (k.spritzFlash > 0) k.spritzFlash = Math.max(0, k.spritzFlash - dt);

        // Compute horizontal distance & stereo pan relative to camera
        const dx = k.basePos[0] - st.camPos[0];
        const dy = k.basePos[1] - st.camPos[1];
        const dz = k.basePos[2] - st.camPos[2];
        const dist = Math.hypot(dx, dy, dz);

        // Smooth pop-out animation from closets, sofas, hampers!
        const triggered = st.s >= k.triggerS;
        if (triggered && k.popAmount < 1) {
          k.popAmount = Math.min(1, k.popAmount + dt * 3.4);
        }
        const popEase = 1 - Math.pow(1 - k.popAmount, 3);
        let ox = 0, oy = 0, oz = 0;
        if (k.popType === 'pop_left') ox = (popEase - 1) * 1.15;
        else if (k.popType === 'pop_right') ox = (1 - popEase) * 1.15;
        else if (k.popType === 'rise_up') oy = (popEase - 1) * 0.95;
        k.curPos[0] = k.basePos[0] + ox;
        k.curPos[1] = k.basePos[1] + oy;
        k.curPos[2] = k.basePos[2] + oz;

        if (k.state === 'spritzed') {
          k.mouthOpen = Math.max(0, k.mouthOpen - dt * 5);
          k.coughPulse = 0;
          continue;
        }

        if (k.state === 'waiting') {
          if (triggered && dist < 8.5) {
            k.state = 'inhale';
            k.stateTime = 0;
          }
        } else if (k.state === 'inhale') {
          k.stateTime += dt;
          k.mouthOpen = clamp(k.stateTime / 0.52, 0, 0.65);
          k.coughPulse = 0;
          if (k.stateTime >= 0.52) {
            // ERUPT INTO FULL WIDE-OPEN-MOUTH COUGH!
            k.state = 'cough';
            k.stateTime = 0;
            k.coughCyclesDone++;
            st.stats.coughsWitnessed++;

            // Calculate stereo pan from camera right vector
            const fwdX = Math.sin(st.camYaw), fwdZ = Math.cos(st.camYaw);
            const rightX = fwdZ, rightZ = -fwdX;
            const dotR = (dx * rightX + dz * rightZ) / (Math.hypot(dx, dz) || 1);
            const prox = clamp(1.35 - dist * 0.12, 0.25, 1.12);

            this.sound.playKidCough(k.voice, dotR, prox);
            this._spawnCoughPlume(k);
          }
        } else if (k.state === 'cough') {
          k.stateTime += dt;
          k.mouthOpen = 1.0;
          // Pulsing hack bursts synced with multi-cough cadence!
          k.coughPulse = Math.max(0, Math.sin(k.stateTime * 19));
          // Second mini mist puff halfway through the wet cough!
          if (k.stateTime > 0.34 && k.stateTime - dt <= 0.34) {
            this._spawnCoughPlume(k, 0.72);
          }
          if (k.stateTime >= 0.92) {
            k.state = 'aftermath';
            k.stateTime = 0;
          }
        } else if (k.state === 'aftermath') {
          k.stateTime += dt;
          k.mouthOpen = Math.max(0, 1.0 - k.stateTime * 2.5);
          k.coughPulse = 0;
          // If the cart is still nearby, take another deep breath and cough AGAIN!
          if (k.stateTime >= 1.15 && k.coughCyclesDone < k.maxCoughs && dist < 7.2 && st.s < k.closestS + 1.4) {
            k.state = 'inhale';
            k.stateTime = 0;
          }
        }
      }
    }

    _spawnCoughPlume(kid, intensity = 1.0) {
      const st = this.state;
      // Mouth world origin!
      const mouthY = kid.style.upsideDown
        ? (kid.curPos[1] - kid.height * 0.72)
        : (kid.curPos[1] + kid.height * 0.76);
      const mx = kid.curPos[0];
      const mz = kid.curPos[2];

      // Aim plume toward where the cart will be in ~0.45 seconds!
      const leadSm = this.world.spline.sampleAtS(Math.min(this.world.spline.totalLength, st.s + 0.95));
      let tx = leadSm.x - mx;
      let ty = (leadSm.y + 1.12) - mouthY;
      let tz = leadSm.z - mz;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;

      const count = Math.round(18 * intensity);
      for (let i = 0; i < count; i++) {
        const isDrop = i % 3 === 0;
        const spd = (isDrop ? 4.4 : 2.9) + Math.random() * 2.1;
        const spread = isDrop ? 0.28 : 0.42;
        st.particles.push({
          kind: isDrop ? 'droplet' : 'germ_mist',
          x: mx + (Math.random() - 0.5) * 0.14,
          y: mouthY + (Math.random() - 0.5) * 0.12,
          z: mz + (Math.random() - 0.5) * 0.14,
          vx: tx * spd + (Math.random() - 0.5) * spread * spd,
          vy: ty * spd + (Math.random() - 0.45) * spread * spd,
          vz: tz * spd + (Math.random() - 0.5) * spread * spd,
          radius: isDrop ? (0.04 + Math.random() * 0.035) : (0.14 + Math.random() * 0.18),
          growRate: isDrop ? 0.01 : 0.24,
          life: (isDrop ? 1.3 : 2.3) + Math.random() * 0.9,
          maxLife: isDrop ? 2.1 : 3.1,
          baseAlpha: isDrop ? 0.92 : 0.62,
          hasRing: i % 4 === 0,
          canInfect: true
        });
      }
    }

    _updateParticles(dt) {
      const st = this.state;
      const cx = st.camPos[0], cy = st.camPos[1], cz = st.camPos[2];

      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          st.particles.splice(i, 1);
          continue;
        }

        // Gentle aerodynamic drag + swirling mist drift
        const drag = p.kind === 'droplet' ? 0.96 : 0.92;
        p.vx *= Math.pow(drag, dt * 60 * 0.22);
        p.vy *= Math.pow(drag, dt * 60 * 0.22);
        p.vz *= Math.pow(drag, dt * 60 * 0.22);
        if (p.kind === 'droplet') p.vy -= 1.6 * dt;
        else if (p.kind === 'germ_mist') {
          p.vy += Math.sin(this.elapsed * 3 + i) * 0.18 * dt;
          p.radius += (p.growRate || 0.15) * dt;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        // Check collision with rider's face!
        if (p.canInfect && (p.kind === 'germ_mist' || p.kind === 'droplet')) {
          const dist = Math.hypot(p.x - cx, p.y - cy, p.z - cz);
          if (dist < 0.88) {
            p.canInfect = false;
            if (st.turtleneckLift > 0.52) {
              // BLOCKED BY TURTLENECK BREATH-HOLD!!
              st.stats.cloudsBlocked++;
              st.hygieneScore += 12;
              p.vx *= -0.4;
              p.vz *= -0.4;
              p.life = Math.min(p.life, 0.25);
            } else {
              // INHALED / SPLATTERED!!
              st.stats.dropletsTaken++;
              if (st.hitThrottle <= 0) {
                st.hitThrottle = 0.26;
                st.hitFlash = Math.min(1, st.hitFlash + 0.55);
                st.shake = Math.min(1, st.shake + 0.45);
                this.sound.playSplat();

                // Add glistening green cough droplet running down player's glasses!
                if (st.visorDroplets.length < 22) {
                  st.visorDroplets.push({
                    x: this.canvas.width * (0.15 + Math.random() * 0.7),
                    y: this.canvas.height * (0.14 + Math.random() * 0.52),
                    r: 8 + Math.random() * 14,
                    vy: 14 + Math.random() * 20,
                    streak: 0,
                    alpha: 0.78 + Math.random() * 0.18
                  });
                }

                // Increase biohazard exposure
                const deltaExp = p.kind === 'droplet' ? 4.5 : 3.2;
                st.exposure = Math.min(100, st.exposure + deltaExp);
                if (!st.tourMode && !st.compromised && st.exposure >= 100) {
                  st.compromised = true;
                  this.showToast('IMMUNE SYSTEM BREACHED! YOU NOW HAVE THE SPLIT-LEVEL CRUD!', 2.8);
                }
              }
              p.life = 0;
            }
          }
        }
      }
    }

    _updateHudDOM() {
      const st = this.state;
      const exp = Math.round(st.exposure);
      this.elExposureBar.style.width = `${exp}%`;
      this.elExposureBar.style.background = exp > 75
        ? 'linear-gradient(90deg, #9ce64b, #ff6347)'
        : (exp > 40 ? 'linear-gradient(90deg, #a8e65a, #e8c448)' : 'linear-gradient(90deg, #74db7e, #b8eb5e)');
      this.elExposureVal.textContent = st.compromised ? '100% (CRUD!)' : `${exp}%`;

      this.elBreathBar.style.width = `${Math.round(st.breath)}%`;
      this.elBreathBar.style.background = st.gaspCooldown > 0
        ? '#e85848'
        : (st.breath < 32 ? '#f0a642' : '#73d4e8');

      // Pine-Shield spritz charge pips
      let pipsHtml = '';
      for (let i = 0; i < st.maxSpritz; i++) {
        const filled = st.spritzCharges >= i + 1;
        const partial = !filled && st.spritzCharges > i;
        pipsHtml += `<span class="spritz-pip ${filled ? 'ready' : (partial ? 'charging' : '')}"></span>`;
      }
      this.elSpritzPips.innerHTML = pipsHtml;
      this.elScoreVal.textContent = `${st.hygieneScore}`;

      const pct = clamp((st.s / this.world.spline.totalLength) * 100, 0, 100);
      this.elProgressFill.style.width = `${pct.toFixed(1)}%`;
    }

    // =========================================================================
    // END-OF-RIDE SOUVENIR POLAROID REPORT CARD!
    // =========================================================================
    _finishRide() {
      const st = this.state;
      st.mode = 'finished';
      this.sound.setBreathHold(false);
      this.elHud.classList.add('hidden');
      this.elFinish.classList.remove('hidden');

      const exp = Math.round(st.exposure);
      let rank = 'S-RANK';
      let title = 'HAZMAT NEIGHBORHOOD LEGEND';
      let blurb = '"You brought your own disinfectant to a 1974 potluck and left completely dry."';

      if (exp >= 100) {
        rank = 'F-RANK';
        title = 'PATIENT ZERO OF SYCAMORE CUL-DE-SAC';
        blurb = '"You now have whatever the entire third grade had. Please cancel Friday plans."';
      } else if (exp >= 72) {
        rank = 'C-RANK';
        title = 'WALKING DAYCARE BIOHAZARD';
        blurb = '"Time to boil your mustard cardigan and drink four gallons of ginger ale."';
      } else if (exp >= 42) {
        rank = 'B-RANK';
        title = 'DEFINITELY CANCELLING FRIDAY PLANS';
        blurb = '"At least two kids coughed directly into your open eyes, yet you persevered."';
      } else if (exp >= 16) {
        rank = 'A-RANK';
        title = 'CAUTIOUS CARPOOL SURVIVOR';
        blurb = '"Just a faint scratchy tickle in your throat. Probably just allergies!"';
      }

      document.getElementById('finish-rank').textContent = rank;
      document.getElementById('finish-title').textContent = title;
      document.getElementById('finish-blurb').textContent = blurb;
      document.getElementById('stat-exposure').textContent = `${exp}%`;
      document.getElementById('stat-score').textContent = `${st.hygieneScore}`;
      document.getElementById('stat-spritzed').textContent = `${st.stats.kidsSpritzed} / ${this.world.kids.length}`;
      document.getElementById('stat-blocked').textContent = `${st.stats.cloudsBlocked}`;
      document.getElementById('stat-coughs').textContent = `${st.stats.coughsWitnessed}`;

      const otherBtn = document.getElementById('btn-ride-other-mode');
      otherBtn.textContent = st.tourMode ? 'TRY SURVIVAL RIDE' : 'REPLAY IN PURE TOUR MODE';

      // Render custom souvenir Polaroid photo with vintage darkroom fade-in!
      NS.drawSouvenirPolaroid(this.polaroidCanvas, { exposure: exp, score: st.hygieneScore });
      this.polaroidCanvas.classList.remove('developed');
      setTimeout(() => this.polaroidCanvas.classList.add('developed'), 120);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const game = new SplitLevelGame();
    window._splitLevelGame = game;

    // Optional URL preview parameters (?zone=0..8&cough=1 or ?finish=1)
    const params = new URLSearchParams(window.location.search);
    if (params.has('zone')) {
      const z = parseInt(params.get('zone'), 10);
      if (!isNaN(z) && game.zoneSpans[z]) {
        game.startRide(false);
        const span = game.zoneSpans[z];
        const frac = parseFloat(params.get('t') || '0.32');
        game.state.s = span.minS + (span.maxS - span.minS) * frac;
        const sm = game.world.spline.sampleAtS(game.state.s);
        game.state.zoneId = sm.zone;
        game.state.smoothBaseYaw = Math.atan2(sm.tx, sm.tz);
        game.state.smoothBasePitch = Math.asin(clamp(sm.ty, -0.68, 0.68)) * 0.78;
        game.state.camYaw = game.state.smoothBaseYaw;
        game.state.camPitch = game.state.smoothBasePitch;
        game.state.camPos = [sm.x, sm.y + 1.18, sm.z];
        game._showZoneBanner(z);
        if (params.get('cough') === '1') {
          game.world.kids.forEach(k => {
            if (k.zone === z || k.zone === z + 1) {
              k.popAmount = 1;
              k.state = 'cough';
              k.mouthOpen = 1.0;
              k.coughPulse = 0.85;
              game._spawnCoughPlume(k, 1.0);
            }
          });
        }
        if (params.get('breath') === '1') {
          game.state.breathInputHeld = true;
          game.state.turtleneckLift = 1.0;
        }
        if (params.get('freeze') === '1') {
          game.state.mode = 'paused';
          game.elPause.classList.add('hidden');
        }
      }
    } else if (params.get('finish') === '1') {
      game.startRide(false);
      game.state.exposure = 58;
      game.state.hygieneScore = 1420;
      game.state.stats = {
        coughsWitnessed: 24,
        kidsSpritzed: 11,
        preemptiveSpritzes: 4,
        cloudsBlocked: 67,
        dropletsTaken: 14,
        maxBreathHold: 3.4,
        curBreathHold: 0
      };
      game._finishRide();
    }
  });
})(window.SplitLevelRide);
