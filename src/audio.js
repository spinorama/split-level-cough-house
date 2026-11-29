// Procedural Web Audio Engine for 422 Sycamore Split-Level
// Zero external assets — synthesizes wet open-mouth kid coughs, dark-ride rails,
// chain-lift clacking, breath-hold muffling, Lysol spritz, and haunted suburban ambience.

window.SplitLevelRide = window.SplitLevelRide || {};

(function (NS) {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muffleFilter = null;
      this.compressor = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.volume = 0.8;
      this.isHoldingBreath = false;
      this.ambienceNodes = null;
      this.musicTimer = null;
      this.heartbeatTimer = null;
      this.musicNoteIdx = 0;
      this.climaxDetune = 0;
      this.running = false;
      this.coughBuffers = {};
      this.samplesLoading = false;
      this.samplesReady = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      // iOS Safari mobile Web Audio unlock via 1-sample silent buffer
      try {
        const silent = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch (_) {}
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.18;

      this.muffleFilter = this.ctx.createBiquadFilter();
      this.muffleFilter.type = 'lowpass';
      this.muffleFilter.frequency.value = 18000;
      this.muffleFilter.Q.value = 0.8;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;

      this.muffleFilter.connect(this.compressor);
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);

      // Shared white-noise buffer (2 seconds) for rails, spritzes, breath, hums
      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Decode real recorded kid-cough MP3 clips immediately into Web Audio buffers
      this._decodeCoughBank();
    }

    _decodeCoughBank() {
      if (this.samplesLoading || !this.ctx || !NS.COUGH_BANK_MP3_B64) return;
      this.samplesLoading = true;
      const bank = NS.COUGH_BANK_MP3_B64;
      const keys = Object.keys(bank);
      let decoded = 0;

      keys.forEach((key) => {
        try {
          const bin = atob(bank[key]);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          // Callback form ensures maximum compatibility with older iOS Safari builds
          this.ctx.decodeAudioData(
            bytes.buffer.slice(0),
            (audioBuf) => {
              this.coughBuffers[key] = audioBuf;
              decoded++;
              if (decoded >= 1) this.samplesReady = true;
            },
            () => {}
          );
        } catch (_) {}
      });
    }

    _playSampleClip(key, startTime, opts = {}) {
      const buf = this.coughBuffers[key];
      if (!buf || !this.ctx) return false;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const jitter = 0.96 + Math.random() * 0.09;
      src.playbackRate.value = (opts.rate || 1.0) * jitter;

      const g = this.ctx.createGain();
      g.gain.value = opts.vol != null ? opts.vol : 0.9;
      src.connect(g);
      this._connectSpatial(g, opts.pan || 0, 1.0, !!opts.echo);
      src.start(startTime);
      return true;
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
      }
    }

    startAmbience() {
      this.init();
      if (!this.ctx || this.running) return;
      this.running = true;

      const now = this.ctx.currentTime;

      // 1. Suburban basement / CRT low hum (60Hz + 120Hz)
      const humOsc1 = this.ctx.createOscillator();
      const humOsc2 = this.ctx.createOscillator();
      const humGain = this.ctx.createGain();
      const humFilter = this.ctx.createBiquadFilter();
      humOsc1.type = 'sine';
      humOsc1.frequency.value = 60;
      humOsc2.type = 'triangle';
      humOsc2.frequency.value = 119.5;
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 180;
      humGain.gain.value = 0.032;

      humOsc1.connect(humFilter);
      humOsc2.connect(humFilter);
      humFilter.connect(humGain);
      humGain.connect(this.muffleFilter);
      humOsc1.start(now);
      humOsc2.start(now);

      // 2. Soft dark-house air/vinyl room tone
      const roomNoise = this.ctx.createBufferSource();
      roomNoise.buffer = this.noiseBuffer;
      roomNoise.loop = true;
      const roomFilter = this.ctx.createBiquadFilter();
      roomFilter.type = 'bandpass';
      roomFilter.frequency.value = 340;
      roomFilter.Q.value = 0.7;
      const roomGain = this.ctx.createGain();
      roomGain.gain.value = 0.018;
      roomNoise.connect(roomFilter);
      roomFilter.connect(roomGain);
      roomGain.connect(this.muffleFilter);
      roomNoise.start(now);

      this.ambienceNodes = { humOsc1, humOsc2, humGain, roomNoise, roomGain };

      // 3. Eerie detuned 1970s Fisher-Price music-box lullaby loop
      const melody = [
        523.25, 0, 622.25, 0, 587.33, 523.25, 493.88, 0,
        392.00, 0, 493.88, 0, 523.25, 0, 0, 0,
        622.25, 0, 698.46, 0, 622.25, 587.33, 523.25, 0,
        466.16, 415.30, 392.00, 0, 349.23, 0, 0, 0
      ];

      this.musicNoteIdx = 0;
      this.musicTimer = setInterval(() => {
        if (!this.running || !this.ctx || this.muted || this.ctx.state !== 'running') return;
        const freq = melody[this.musicNoteIdx % melody.length];
        this.musicNoteIdx++;
        if (freq > 0) {
          this._playMusicBoxNote(freq);
        }
      }, 640);
    }

    stopAmbience() {
      this.running = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.ambienceNodes) {
        try {
          this.ambienceNodes.humOsc1.stop();
          this.ambienceNodes.humOsc2.stop();
          this.ambienceNodes.roomNoise.stop();
        } catch (_) {}
        this.ambienceNodes = null;
      }
    }

    setZoneMood(zoneIdx) {
      if (!this.ambienceNodes || !this.ctx) return;
      const now = this.ctx.currentTime;
      // Deeper furnace/CRT buzz in Sunken Den (zone 7) and Utility (zone 8)
      const humLevel = (zoneIdx === 7 || zoneIdx === 8) ? 0.065 : (zoneIdx === 6 ? 0.048 : 0.028);
      this.ambienceNodes.humGain.gain.setTargetAtTime(humLevel, now, 0.4);
      // Slight creepy music box detuning deeper inside the house
      this.climaxDetune = zoneIdx >= 6 ? -24 : (zoneIdx >= 4 ? -10 : -4);
    }

    _playMusicBoxNote(freq) {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      // Subtle toy pitch-warble
      const wobble = (Math.random() - 0.5) * 14 + this.climaxDetune;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(wobble, now);
      osc.detune.linearRampToValueAtTime(wobble - 8, now + 0.9);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.98, now);
      const ovGain = ctx.createGain();
      ovGain.gain.setValueAtTime(0.08, now);
      ovGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(gain);
      overtone.connect(ovGain);
      ovGain.connect(gain);

      if (pan) {
        pan.pan.value = Math.sin(this.musicNoteIdx * 0.7) * 0.35;
        gain.connect(pan);
        pan.connect(this.muffleFilter);
      } else {
        gain.connect(this.muffleFilter);
      }

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.2);
      overtone.stop(now + 0.3);
    }

    // Muffle entire mix + rhythmic heartbeat when player tucks into turtleneck
    setBreathHold(active) {
      if (this.isHoldingBreath === active) return;
      this.isHoldingBreath = active;
      if (!this.ctx || !this.muffleFilter) return;

      const now = this.ctx.currentTime;
      if (active) {
        this._playFabricRustle(0.18);
        this.muffleFilter.frequency.cancelScheduledValues(now);
        this.muffleFilter.frequency.setTargetAtTime(420, now, 0.08);
        this._playHeartbeat();
        this.heartbeatTimer = setInterval(() => {
          if (this.isHoldingBreath && this.ctx && this.ctx.state === 'running') {
            this._playHeartbeat();
          }
        }, 680);
      } else {
        if (this.heartbeatTimer) {
          clearInterval(this.heartbeatTimer);
          this.heartbeatTimer = null;
        }
        this.muffleFilter.frequency.cancelScheduledValues(now);
        this.muffleFilter.frequency.setTargetAtTime(18000, now, 0.09);
        this._playExhale();
      }
    }

    _playHeartbeat() {
      const ctx = this.ctx;
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      [0, 0.18].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 64 : 52, now + offset);
        osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.24 : 0.16, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.18);
      });
    }

    _playFabricRustle(vol = 0.12) {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(900, now);
      flt.frequency.linearRampToValueAtTime(450, now + 0.16);
      flt.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.2);
    }

    _playExhale() {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1100, now);
      flt.frequency.exponentialRampToValueAtTime(480, now + 0.28);
      flt.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.32);
    }

    playGasp() {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(600, now);
      flt.frequency.exponentialRampToValueAtTime(2200, now + 0.24);
      flt.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.28, now + 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.38);
    }

    // Crisp aerosol Lysol / Pine-Shield disinfectant spritz!
    playSpritz() {
      this.init();
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3400, now);
      const bp = ctx.createBiquadFilter();
      bp.type = 'peaking';
      bp.frequency.setValueAtTime(6200, now);
      bp.gain.value = 6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.02);
      g.gain.setValueAtTime(0.26, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      src.connect(hp);
      hp.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.36);

      const clickOsc = ctx.createOscillator();
      const clickG = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(1400, now);
      clickOsc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
      clickG.gain.setValueAtTime(0.14, now);
      clickG.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      clickOsc.connect(clickG);
      clickG.connect(this.master);
      clickOsc.start(now);
      clickOsc.stop(now + 0.035);
    }

    // Wet splat when cough mist lands directly on player's visor/glasses
    playSplat() {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(130, now + 0.09);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.12);

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1900;
      flt.Q.value = 2.0;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      src.connect(flt);
      flt.connect(ng);
      ng.connect(this.master);
      src.start(now);
      src.stop(now + 0.11);
    }

    // Metallic dark-ride cart rail seam clack-clack
    playRailClack(speedFactor = 1.0) {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer || this.muted) return;
      const now = ctx.currentTime;
      const vol = Math.min(0.15, 0.065 * speedFactor);

      [0, 0.095 / Math.max(0.5, speedFactor)].forEach((delay, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 220 : 195, now + delay);
        osc.frequency.exponentialRampToValueAtTime(62, now + delay + 0.055);
        g.gain.setValueAtTime(vol, now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.065);
        osc.connect(g);
        g.connect(this.muffleFilter);
        osc.start(now + delay);
        osc.stop(now + delay + 0.07);
      });
    }

    // Classic theme-park chain-lift anti-rollback ratchet going up split-level stairs!
    playChainLiftTick() {
      const ctx = this.ctx;
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520 + Math.random() * 50, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.032);
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1100;
      flt.Q.value = 2.5;
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.muffleFilter);
      osc.start(now);
      osc.stop(now + 0.042);
    }

    playCameraFlash() {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.09);

      const whine = ctx.createOscillator();
      const wg = ctx.createGain();
      whine.type = 'sine';
      whine.frequency.setValueAtTime(1800, now + 0.06);
      whine.frequency.exponentialRampToValueAtTime(5200, now + 0.75);
      wg.gain.setValueAtTime(0.001, now + 0.06);
      wg.gain.linearRampToValueAtTime(0.055, now + 0.18);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      whine.connect(wg);
      wg.connect(this.master);
      whine.start(now + 0.06);
      whine.stop(now + 0.82);
    }

    playKidSpritzRecoil(pan = 0) {
      const ctx = this.ctx;
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.22);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      this._connectSpatial(g, pan, 0.85, false);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    // =========================================================================
    // THE SIGNATURE ENGINE: REAL RECORDED OPEN-MOUTH KID COUGH PLAYBACK
    // (With stereo panning, room echo, turtleneck muffle & synth fallback)
    // =========================================================================
    playKidCough(variant = 'wet_bark', pan = 0, proximity = 1.0) {
      this.init();
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;

      const gainScale = Math.max(0.22, Math.min(1.25, proximity));
      const now = ctx.currentTime;

      // Use real recorded child-shifted cough MP3 buffers whenever decoded!
      if (this.samplesReady && Object.keys(this.coughBuffers).length > 0) {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const v = 0.92 * gainScale;

        switch (variant) {
          case 'toddler_rapid': {
            const clip = Math.random() < 0.55 ? 'kid_triple' : 'kid_rapid_fit';
            if (this._playSampleClip(clip, now + 0.02, { rate: 1.06, vol: v, pan })) return;
            break;
          }
          case 'twin_stereo': {
            const okA = this._playSampleClip('kid_triple', now + 0.02, { rate: 1.03, vol: v * 0.85, pan: -0.45 });
            const okB = this._playSampleClip('kid_sharp_hack', now + 0.09, { rate: 1.09, vol: v * 0.88, pan: 0.45 });
            this._playSampleClip('kid_raspy_open', now + 0.52, { rate: 1.05, vol: v * 0.85, pan: 0.42 });
            if (okA || okB) return;
            break;
          }
          case 'echo_hollow': {
            const c1 = pick(['kid_chesty_open', 'kid_wet_rattle']);
            const c2 = pick(['kid_wet_bark', 'kid_raspy_open']);
            const ok = this._playSampleClip(c1, now + 0.02, { rate: 0.98, vol: v * 1.02, pan, echo: true });
            this._playSampleClip(c2, now + 0.48, { rate: 1.02, vol: v * 0.92, pan, echo: true });
            if (ok) return;
            break;
          }
          case 'wheeze_giggle': {
            this._coughInhale(now, 0.22, 1850, 0.14 * gainScale, pan);
            const ok = this._playSampleClip('kid_raspy_open', now + 0.21, { rate: 1.05, vol: v, pan });
            this._playSampleClip('kid_wet_bark', now + 0.62, { rate: 1.01, vol: v * 0.95, pan });
            if (ok) return;
            break;
          }
          case 'sleepover_choir': {
            // Sunken Den Climax: 4 overlapping real recorded kids coughing in stereo surround!
            const ok1 = this._playSampleClip('kid_triple', now + 0.02, { rate: 1.04, vol: v * 0.86, pan: -0.75, echo: true });
            this._playSampleClip('kid_wet_rattle', now + 0.16, { rate: 0.99, vol: v * 0.95, pan: 0.68, echo: true });
            this._playSampleClip('kid_rapid_fit', now + 0.34, { rate: 1.08, vol: v * 0.82, pan: -0.22, echo: true });
            this._playSampleClip('kid_chesty_open', now + 0.54, { rate: 1.01, vol: v * 0.92, pan: 0.28, echo: true });
            if (ok1) return;
            break;
          }
          case 'tiny_parting': {
            if (this._playSampleClip('kid_toddler_hck', now + 0.03, { rate: 1.12, vol: v * 0.85, pan })) return;
            break;
          }
          case 'wet_bark':
          default: {
            const first = pick(['kid_wet_rattle', 'kid_chesty_open', 'kid_wet_bark']);
            const second = pick(['kid_sharp_hack', 'kid_raspy_open', 'kid_wet_bark']);
            const ok = this._playSampleClip(first, now + 0.02, { rate: 1.0, vol: v, pan });
            this._playSampleClip(second, now + 0.44, { rate: 1.04, vol: v * 0.92, pan });
            if (ok) return;
            break;
          }
        }
      }

      // Procedural fallback if buffers are still decoding on frame 1
      switch (variant) {
        case 'toddler_rapid':
          this._coughInhale(now, 0.16, 1750, 0.14 * gainScale, pan);
          this._singleHack(now + 0.17, { pitch: 440, dur: 0.11, f1: 820, f2: 2650, wet: 38, vol: 0.44 * gainScale, pan });
          this._singleHack(now + 0.33, { pitch: 470, dur: 0.11, f1: 860, f2: 2800, wet: 42, vol: 0.48 * gainScale, pan });
          this._singleHack(now + 0.50, { pitch: 410, dur: 0.16, f1: 740, f2: 2400, wet: 34, vol: 0.52 * gainScale, pan });
          break;

        case 'twin_stereo':
          this._coughInhale(now, 0.22, 1500, 0.13 * gainScale, -0.35);
          this._coughInhale(now + 0.04, 0.22, 1580, 0.13 * gainScale, 0.35);
          this._singleHack(now + 0.24, { pitch: 380, dur: 0.17, f1: 680, f2: 2350, wet: 33, vol: 0.42 * gainScale, pan: -0.4 });
          this._singleHack(now + 0.28, { pitch: 415, dur: 0.18, f1: 720, f2: 2500, wet: 36, vol: 0.42 * gainScale, pan: 0.4 });
          this._singleHack(now + 0.52, { pitch: 350, dur: 0.21, f1: 620, f2: 2150, wet: 29, vol: 0.46 * gainScale, pan: -0.35 });
          this._singleHack(now + 0.56, { pitch: 390, dur: 0.21, f1: 660, f2: 2300, wet: 31, vol: 0.46 * gainScale, pan: 0.35 });
          break;

        case 'echo_hollow':
          this._coughInhale(now, 0.24, 1300, 0.16 * gainScale, pan);
          this._singleHack(now + 0.26, { pitch: 320, dur: 0.22, f1: 580, f2: 2100, wet: 28, vol: 0.52 * gainScale, pan, echo: true });
          this._singleHack(now + 0.56, { pitch: 290, dur: 0.26, f1: 520, f2: 1950, wet: 26, vol: 0.56 * gainScale, pan, echo: true });
          break;

        case 'wheeze_giggle':
          this._coughInhale(now, 0.28, 2100, 0.18 * gainScale, pan);
          this._singleHack(now + 0.30, { pitch: 495, dur: 0.14, f1: 900, f2: 2950, wet: 44, vol: 0.50 * gainScale, pan });
          this._singleHack(now + 0.49, { pitch: 360, dur: 0.26, f1: 650, f2: 2350, wet: 30, vol: 0.58 * gainScale, pan });
          break;

        case 'sleepover_choir':
          this._coughInhale(now, 0.24, 1600, 0.15 * gainScale, -0.7);
          this._coughInhale(now + 0.12, 0.22, 1800, 0.15 * gainScale, 0.65);
          this._singleHack(now + 0.25, { pitch: 390, dur: 0.19, f1: 720, f2: 2450, wet: 34, vol: 0.45 * gainScale, pan: -0.75, echo: true });
          this._singleHack(now + 0.37, { pitch: 460, dur: 0.15, f1: 840, f2: 2700, wet: 40, vol: 0.44 * gainScale, pan: 0.7, echo: true });
          this._singleHack(now + 0.52, { pitch: 310, dur: 0.24, f1: 560, f2: 2050, wet: 27, vol: 0.52 * gainScale, pan: -0.2, echo: true });
          this._singleHack(now + 0.68, { pitch: 430, dur: 0.22, f1: 780, f2: 2600, wet: 36, vol: 0.48 * gainScale, pan: 0.25, echo: true });
          break;

        case 'tiny_parting':
          this._singleHack(now + 0.05, { pitch: 540, dur: 0.09, f1: 980, f2: 3100, wet: 46, vol: 0.36 * gainScale, pan });
          break;

        case 'wet_bark':
        default:
          this._coughInhale(now, 0.23, 1450, 0.16 * gainScale, pan);
          this._singleHack(now + 0.25, { pitch: 345, dur: 0.20, f1: 640, f2: 2250, wet: 31, vol: 0.52 * gainScale, pan });
          this._singleHack(now + 0.52, { pitch: 315, dur: 0.25, f1: 580, f2: 2100, wet: 28, vol: 0.58 * gainScale, pan });
          break;
      }
    }

    _coughInhale(startTime, dur, centerFreq, vol, pan) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(centerFreq * 0.65, startTime);
      bp.frequency.exponentialRampToValueAtTime(centerFreq * 1.25, startTime + dur);
      bp.Q.value = 3.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

      src.connect(bp);
      bp.connect(g);
      this._connectSpatial(g, pan, 1.0, false);

      src.start(startTime);
      src.stop(startTime + dur + 0.03);
    }

    _singleHack(startTime, opts) {
      const ctx = this.ctx;
      const { pitch, dur, f1, f2, wet, vol, pan, echo } = opts;

      const burstOut = ctx.createGain();
      burstOut.gain.value = 1.0;

      // 1. Explosive open-mouth turbulent noise (two parallel formants: throat + wide-open mouth)
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const formant1 = ctx.createBiquadFilter();
      formant1.type = 'bandpass';
      formant1.frequency.setValueAtTime(f1 * 1.15, startTime);
      formant1.frequency.exponentialRampToValueAtTime(f1 * 0.72, startTime + dur);
      formant1.Q.value = 2.6;

      const formant2 = ctx.createBiquadFilter();
      formant2.type = 'bandpass';
      formant2.frequency.setValueAtTime(f2, startTime);
      formant2.frequency.exponentialRampToValueAtTime(f2 * 0.75, startTime + dur);
      formant2.Q.value = 2.0;

      // Wet phlegmy AM flutter LFO (26-46Hz gives unmistakable wet rattling texture!)
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(wet, startTime);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = vol * 0.38;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, startTime);
      nGain.gain.linearRampToValueAtTime(vol, startTime + 0.014);
      nGain.gain.exponentialRampToValueAtTime(vol * 0.38, startTime + dur * 0.55);
      nGain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

      lfo.connect(lfoDepth);
      lfoDepth.connect(nGain.gain);

      noise.connect(formant1);
      noise.connect(formant2);
      formant1.connect(nGain);
      formant2.connect(nGain);
      nGain.connect(burstOut);

      // 2. Glottal pediatric vocal-cord bark
      const voice = ctx.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(pitch * 1.12, startTime);
      voice.frequency.exponentialRampToValueAtTime(pitch * 0.62, startTime + dur * 0.85);

      const vFilter = ctx.createBiquadFilter();
      vFilter.type = 'bandpass';
      vFilter.frequency.setValueAtTime(f1 * 1.1, startTime);
      vFilter.Q.value = 2.2;

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(0.001, startTime);
      vGain.gain.linearRampToValueAtTime(vol * 0.34, startTime + 0.012);
      vGain.gain.exponentialRampToValueAtTime(0.001, startTime + dur * 0.82);

      voice.connect(vFilter);
      vFilter.connect(vGain);
      vGain.connect(burstOut);

      this._connectSpatial(burstOut, pan, 1.0, !!echo);

      noise.start(startTime);
      voice.start(startTime);
      lfo.start(startTime);
      noise.stop(startTime + dur + 0.05);
      voice.stop(startTime + dur + 0.05);
      lfo.stop(startTime + dur + 0.05);
    }

    _connectSpatial(node, pan, gainMul, withEcho) {
      const ctx = this.ctx;
      const clampedPan = Math.max(-0.92, Math.min(0.92, pan));
      let dest = this.muffleFilter;

      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = clampedPan;
        panner.connect(this.muffleFilter);
        dest = panner;
      }

      if (gainMul !== 1.0) {
        const g = ctx.createGain();
        g.gain.value = gainMul;
        node.connect(g);
        g.connect(dest);
      } else {
        node.connect(dest);
      }

      if (withEcho) {
        const d1 = ctx.createDelay(0.4);
        d1.delayTime.value = 0.095;
        const g1 = ctx.createGain();
        g1.gain.value = 0.32;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;

        node.connect(d1);
        d1.connect(lp);
        lp.connect(g1);
        g1.connect(dest);
      }
    }
  }

  NS.SoundEngine = SoundEngine;
})(window.SplitLevelRide);
