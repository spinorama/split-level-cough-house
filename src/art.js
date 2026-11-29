// Hand-Inked Stylized Illustrated 2.5D Sprite & Foreground Renderer
// Renders the 19 uncanny open-mouth coughing kids, authentic 1970s split-level furnishings,
// foreground dark-ride cart, turtleneck breath shield, Pine-Shield aerosol can, and souvenir Polaroid!

window.SplitLevelRide = window.SplitLevelRide || {};

(function (NS) {
  const INK = '#161114';

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // Helper: parse hex color and blend with lighting / distance fog
  function tintColor(hex, bright = 1.0, tintRgb = null, tintAmt = 0) {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r *= bright;
    g *= bright;
    b *= bright;
    if (tintRgb && tintAmt > 0) {
      r = r * (1 - tintAmt) + tintRgb[0] * tintAmt;
      g = g * (1 - tintAmt) + tintRgb[1] * tintAmt;
      b = b * (1 - tintAmt) + tintRgb[2] * tintAmt;
    }
    return `rgb(${Math.max(0, Math.min(255, r | 0))},${Math.max(0, Math.min(255, g | 0))},${Math.max(0, Math.min(255, b | 0))})`;
  }

  // =========================================================================
  // 1. THE STAR ATTRACTION: ILLUSTRATED OPEN-MOUTH COUGHING KID
  // =========================================================================
  function drawIllustratedKid(ctx, kid, sx, sy, scale, light, time) {
    // scale = pixels per 1.0 meter at this depth
    const hPx = kid.height * scale;
    if (hPx < 14 || hPx > 2600) return null;

    const st = kid.style;
    const isCoughing = kid.state === 'cough';
    const isInhale = kid.state === 'inhale';
    const isSpritzed = kid.state === 'spritzed';
    const mOpen = kid.mouthOpen; // 0..1
    const pulse = kid.coughPulse; // 0..1 burst punch
    const upsideDown = !!st.upsideDown;

    // Illumination multiplier (flashlight boosts brightness dramatically!)
    const bright = Math.max(0.28, Math.min(1.22, light.bright));
    const tint = light.tint;
    const tintAmt = light.tintAmt;
    const col = (hex) => tintColor(hex, bright, tint, tintAmt);

    ctx.save();
    // Anchor at feet (or ceiling anchor if upside down)
    ctx.translate(sx, sy);

    // Subtle uncanny idle sway + sudden forward lurch during open-mouth cough!
    const idleSway = Math.sin(time * 2.1 + kid.closestS) * 0.025;
    const lurchScale = 1.0 + pulse * 0.14;
    if (upsideDown) {
      ctx.scale(lurchScale, -lurchScale);
    } else {
      ctx.scale(lurchScale, lurchScale);
    }
    ctx.rotate(idleSway + (isSpritzed ? Math.sin(time * 28) * 0.08 : 0));

    // Normalized unit `u` based on height (~100 units tall!)
    const u = hPx / 100;
    const inkW = Math.max(1.2, u * 1.9);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Ground contact shadow (not for upside-down bunk kid)
    if (!upsideDown) {
      ctx.fillStyle = 'rgba(8, 6, 10, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, u * 24, u * 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- LEGS & SHOES ----
    const legTop = -u * 35;
    ctx.fillStyle = col(st.pants);
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    // Left & right legs
    roundRect(ctx, -u * 13, legTop, u * 10, u * 30, u * 3);
    ctx.fill(); ctx.stroke();
    roundRect(ctx, u * 3, legTop, u * 10, u * 30, u * 3);
    ctx.fill(); ctx.stroke();

    // Retro sneakers / rain boots
    ctx.fillStyle = col(st.accent);
    ctx.beginPath();
    ctx.ellipse(-u * 8.5, -u * 3.5, u * 8, u * 4.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(u * 8.5, -u * 3.5, u * 8, u * 4.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // ---- TORSO (Hunches slightly during inhale / cough!) ----
    const shoulderLift = (isInhale ? -u * 3.2 : 0) + (isCoughing ? u * 2.4 : 0);
    const torsoY = -u * 66 + shoulderLift;
    ctx.fillStyle = col(st.shirt);
    ctx.beginPath();
    ctx.moveTo(-u * 17, torsoY + u * 5);
    ctx.quadraticCurveTo(0, torsoY - u * 4, u * 17, torsoY + u * 5);
    ctx.lineTo(u * 15, legTop + u * 4);
    ctx.lineTo(-u * 15, legTop + u * 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 1970s retro ringer stripes across chest!
    ctx.fillStyle = col(st.accent);
    ctx.fillRect(-u * 15.2, torsoY + u * 12, u * 30.4, u * 4.8);
    ctx.fillRect(-u * 14.8, torsoY + u * 20, u * 29.6, u * 3.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW * 0.7;
    ctx.strokeRect(-u * 15.2, torsoY + u * 12, u * 30.4, u * 4.8);

    // ---- LIMPLY DANGLING ARMS (ZERO ATTEMPT TO COVER MOUTH!) ----
    // Left arm hangs straight down holding sticky prop
    const armSwing = Math.sin(time * 3.0 + kid.closestS) * u * 1.4;
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.fillStyle = col(st.shirt);
    // Left sleeve + arm
    ctx.beginPath();
    ctx.moveTo(-u * 16, torsoY + u * 7);
    ctx.lineTo(-u * 24, torsoY + u * 26 + armSwing);
    ctx.lineTo(-u * 18, torsoY + u * 28 + armSwing);
    ctx.lineTo(-u * 12, torsoY + u * 12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Right arm dangles uselessly out to the side (or holds hand slightly out — NEVER near mouth!)
    ctx.beginPath();
    ctx.moveTo(u * 16, torsoY + u * 7);
    ctx.lineTo(u * 25, torsoY + u * 25 - armSwing);
    ctx.lineTo(u * 19, torsoY + u * 27 - armSwing);
    ctx.lineTo(u * 12, torsoY + u * 12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Little hands
    ctx.fillStyle = col(st.skin);
    ctx.beginPath();
    ctx.arc(-u * 21.5, torsoY + u * 28 + armSwing, u * 4.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(u * 22.5, torsoY + u * 27 - armSwing, u * 4.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Sticky kid prop held uselessly in left hand!
    drawKidProp(ctx, st.prop, -u * 23, torsoY + u * 27 + armSwing, u, bright, tint, tintAmt);

    // ---- HEAD & EXPRESSIVE OPEN-MOUTH COUGH ANIMATION ----
    ctx.save();
    const headBaseY = torsoY - u * 13;
    const headBob = isCoughing ? (Math.sin(time * 42) * u * 2.2 + u * 3.8) : (isInhale ? -u * 3.5 : 0);
    ctx.translate(0, headBaseY + headBob);
    const tilt = isInhale ? -0.14 : (isCoughing ? 0.12 * Math.sin(time * 28) : 0);
    ctx.rotate(tilt);

    // Parka hood back layer if applicable
    if (st.hair === 'parka_hood') {
      ctx.fillStyle = col(st.shirt);
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      ctx.beginPath();
      ctx.ellipse(0, -u * 2, u * 23, u * 24, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Fuzzy parka fur trim
      ctx.strokeStyle = col('#d9c9a8');
      ctx.lineWidth = u * 3.2;
      ctx.beginPath();
      ctx.ellipse(0, -u * 1, u * 18.5, u * 19.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Back pigtails / bob hair behind ears
    if (st.hair === 'pigtails') {
      ctx.fillStyle = col(st.hairColor);
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      ctx.beginPath();
      ctx.ellipse(-u * 21, -u * 4, u * 7, u * 11, 0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(u * 21, -u * 4, u * 7, u * 11, -0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (st.hair === 'bob') {
      ctx.fillStyle = col(st.hairColor);
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      roundRect(ctx, -u * 20, -u * 16, u * 40, u * 28, u * 12);
      ctx.fill(); ctx.stroke();
    }

    // Ears
    ctx.fillStyle = col(st.skin);
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.arc(-u * 16.5, 0, u * 4.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(u * 16.5, 0, u * 4.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Head shape — jaw stretches downward slightly as mouth hinges wide open!
    const jawDrop = mOpen * u * 6.5;
    ctx.fillStyle = col(st.skin);
    ctx.beginPath();
    ctx.moveTo(-u * 16.5, -u * 4);
    ctx.bezierCurveTo(-u * 17, -u * 22, u * 17, -u * 22, u * 16.5, -u * 4);
    ctx.bezierCurveTo(u * 16.5, u * 13 + jawDrop, u * 9, u * 18 + jawDrop, 0, u * 18.5 + jawDrop);
    ctx.bezierCurveTo(-u * 9, u * 18 + jawDrop, -u * 16.5, u * 13 + jawDrop, -u * 16.5, -u * 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Feverish rosy cheeks & creepy under-eye dark circles!
    ctx.fillStyle = `rgba(218, 76, 78, ${0.26 + mOpen * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(-u * 10.5, u * 2.5, u * 4.5, u * 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(u * 10.5, u * 2.5, u * 4.5, u * 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark tired under-eye shadows
    ctx.strokeStyle = 'rgba(58, 34, 48, 0.55)';
    ctx.lineWidth = Math.max(1, u * 1.4);
    ctx.beginPath();
    ctx.arc(-u * 6.8, -u * 3.0, u * 4.4, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(u * 6.8, -u * 3.0, u * 4.4, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // ---- EYES ----
    const squintCough = isCoughing && (Math.sin(time * 16 + kid.closestS) > 0.15);
    if (isSpritzed) {
      // Disgusted "><" squeezed eyes from Pine-Shield mist!
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW * 1.1;
      ctx.beginPath();
      ctx.moveTo(-u * 10, -u * 7); ctx.lineTo(-u * 4, -u * 4.5); ctx.lineTo(-u * 10, -u * 2);
      ctx.moveTo(u * 10, -u * 7); ctx.lineTo(u * 4, -u * 4.5); ctx.lineTo(u * 10, -u * 2);
      ctx.stroke();
    } else if (squintCough) {
      // Squeezed tightly shut during forceful wet hack!
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW * 1.2;
      ctx.beginPath();
      ctx.moveTo(-u * 10.5, -u * 5.2); ctx.quadraticCurveTo(-u * 6.8, -u * 2.2, -u * 3.2, -u * 5.2);
      ctx.moveTo(u * 3.2, -u * 5.2); ctx.quadraticCurveTo(u * 6.8, -u * 2.2, u * 10.5, -u * 5.2);
      ctx.stroke();
    } else {
      // Uncanny wide unblinking glassy stare locked right on the player!
      ctx.fillStyle = tintColor('#f7f6ee', Math.min(1.15, bright + 0.18));
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW * 0.9;
      const eyeR = isInhale ? u * 4.4 : u * 3.9;
      ctx.beginPath();
      ctx.ellipse(-u * 6.8, -u * 4.8, eyeR, eyeR * 1.08, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(u * 6.8, -u * 4.8, eyeR, eyeR * 1.08, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Tiny eerie dilated pupils staring dead ahead
      ctx.fillStyle = '#120e14';
      const pR = isInhale ? u * 1.45 : u * 1.85;
      ctx.beginPath();
      ctx.arc(-u * 6.6, -u * 4.6, pR, 0, Math.PI * 2);
      ctx.arc(u * 6.6, -u * 4.6, pR, 0, Math.PI * 2);
      ctx.fill();
      // Glassy specular gleam
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-u * 7.6, -u * 5.8, u * 0.85, 0, Math.PI * 2);
      ctx.arc(u * 5.6, -u * 5.8, u * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows (raised high on inhale, furrowed on cough)
    ctx.strokeStyle = col(st.hairColor || '#382216');
    ctx.lineWidth = inkW * 1.1;
    const browY = isInhale ? -u * 11.2 : -u * 9.5;
    ctx.beginPath();
    ctx.moveTo(-u * 10.8, browY + (isCoughing ? u * 1.2 : 0));
    ctx.lineTo(-u * 3.4, browY - (isCoughing ? u * 1.2 : 0));
    ctx.moveTo(u * 3.4, browY - (isCoughing ? u * 1.2 : 0));
    ctx.lineTo(u * 10.8, browY + (isCoughing ? u * 1.2 : 0));
    ctx.stroke();

    // Crooked 1970s round glasses if applicable!
    if (st.glasses) {
      ctx.save();
      ctx.rotate(0.05);
      ctx.strokeStyle = col('#2b2019');
      ctx.lineWidth = inkW * 0.9;
      ctx.fillStyle = 'rgba(210, 235, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(-u * 6.8, -u * 4.8, u * 5.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(u * 6.8, -u * 4.8, u * 5.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-u * 1.2, -u * 4.8);
      ctx.lineTo(u * 1.2, -u * 4.8);
      ctx.stroke();
      ctx.restore();
    }

    // Little upturned nose + shiny glistening runny-nose trail!
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW * 0.75;
    ctx.beginPath();
    ctx.arc(0, -u * 0.2, u * 1.8, 0.2, Math.PI - 0.2);
    ctx.stroke();
    if (st.runnyNose) {
      ctx.fillStyle = 'rgba(205, 238, 172, 0.85)';
      ctx.beginPath();
      ctx.ellipse(u * 1.2, u * 1.8, u * 1.1, u * 2.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- THE ICONIC WIDE-OPEN COUGHING MOUTH ----
    if (isSpritzed) {
      // Scrunched disgusted grimace
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW * 1.1;
      ctx.beginPath();
      ctx.moveTo(-u * 6, u * 8);
      ctx.quadraticCurveTo(-u * 3, u * 5.5, 0, u * 8);
      ctx.quadraticCurveTo(u * 3, u * 10.5, u * 6, u * 8);
      ctx.stroke();
    } else if (mOpen > 0.08) {
      const mw = u * (6.2 + mOpen * 6.8);
      const mh = u * (3.2 + mOpen * 10.5);
      const my = u * (5.2 + mOpen * 4.6);

      // Deep dark crimson throat cavity
      ctx.fillStyle = '#2d060e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW * 1.1;
      ctx.beginPath();
      ctx.ellipse(0, my, mw, mh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clip interior throat details neatly inside open mouth!
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, my, mw - inkW * 0.4, mh - inkW * 0.4, 0, 0, Math.PI * 2);
      ctx.clip();

      // Inner pharynx glow gradient
      ctx.fillStyle = '#5e1120';
      ctx.beginPath();
      ctx.ellipse(0, my + mh * 0.25, mw * 0.78, mh * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vibrating dangling UVULA!
      const uvulaWag = Math.sin(time * 58) * u * 1.6 * (isCoughing ? 1 : 0.3);
      ctx.fillStyle = '#c43b4d';
      ctx.strokeStyle = '#3b0912';
      ctx.lineWidth = Math.max(0.8, u * 0.7);
      ctx.beginPath();
      ctx.moveTo(-u * 2.2, my - mh * 0.9);
      ctx.quadraticCurveTo(uvulaWag, my - mh * 0.1, uvulaWag * 1.1, my - mh * 0.05);
      ctx.quadraticCurveTo(u * 2.2, my - mh * 0.3, u * 2.2, my - mh * 0.9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Upper crooked gapped baby teeth!
      ctx.fillStyle = '#f2eed8';
      ctx.strokeStyle = '#4a3d33';
      ctx.lineWidth = Math.max(0.7, u * 0.55);
      const tTop = my - mh * 0.96;
      const tH = u * 2.6;
      [-7.5, -4.2, 1.2, 4.5].forEach(tx => {
        ctx.fillRect(tx * u, tTop, u * 3.0, tH);
        ctx.strokeRect(tx * u, tTop, u * 3.0, tH);
      });

      // Lower teeth
      const tBot = my + mh * 0.74;
      [-5.5, -2.2, 1.1, 4.0].forEach(tx => {
        ctx.fillRect(tx * u, tBot, u * 2.6, tH * 0.85);
      });

      // Stuck-out wet pink tongue curling forward mid-cough!!
      const tongueOut = isCoughing ? u * 4.5 : u * 1.5;
      ctx.fillStyle = '#d95b6e';
      ctx.strokeStyle = '#5c1824';
      ctx.lineWidth = inkW * 0.7;
      ctx.beginPath();
      ctx.ellipse(0, my + mh * 0.55 + tongueOut * 0.25, mw * 0.66, mh * 0.45 + tongueOut * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Center tongue crease
      ctx.beginPath();
      ctx.moveTo(0, my + mh * 0.28);
      ctx.lineTo(0, my + mh * 0.85);
      ctx.stroke();

      ctx.restore();

      // Tongue protruding PAST lower lip during peak wet cough!!
      if (isCoughing && mOpen > 0.65) {
        ctx.fillStyle = '#e0677a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = inkW * 0.8;
        ctx.beginPath();
        ctx.ellipse(0, my + mh * 0.88, mw * 0.44, u * 3.8, 0, 0, Math.PI);
        ctx.fill();
        ctx.stroke();

        // Biohazard spray lines shooting straight out of the mouth!
        ctx.strokeStyle = 'rgba(184, 240, 108, 0.82)';
        ctx.lineWidth = Math.max(1.2, u * 1.2);
        for (let k = -2; k <= 2; k++) {
          const ang = k * 0.36 + Math.sin(time * 35 + k) * 0.1;
          const r0 = mw * 0.7;
          const r1 = mw * 1.85 + pulse * u * 10;
          ctx.beginPath();
          ctx.moveTo(Math.sin(ang) * r0, my + Math.cos(ang) * r0 * 0.35);
          ctx.lineTo(Math.sin(ang) * r1, my + Math.cos(ang) * r1 * 0.45);
          ctx.stroke();
        }
      }
    } else {
      // Eerie slightly parted mouth breathing silently
      ctx.fillStyle = '#3d141c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW * 0.85;
      ctx.beginPath();
      ctx.ellipse(0, u * 7.2, u * 4.2, u * 2.0, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // ---- HAIR TOP LAYER ----
    if (st.hair !== 'parka_hood') {
      ctx.fillStyle = col(st.hairColor || '#472a18');
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      if (st.hair === 'bowl') {
        ctx.beginPath();
        ctx.arc(0, -u * 8.5, u * 17.8, Math.PI * 0.97, Math.PI * 2.03);
        ctx.lineTo(u * 17.5, -u * 7.8);
        ctx.lineTo(-u * 17.5, -u * 7.8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (st.hair === 'messy' || st.hair === 'shaggy') {
        ctx.beginPath();
        ctx.moveTo(-u * 17.5, -u * 6);
        ctx.quadraticCurveTo(-u * 18, -u * 24, 0, -u * 23);
        ctx.quadraticCurveTo(u * 18, -u * 24, u * 17.5, -u * 6);
        ctx.lineTo(u * 12, -u * 11);
        ctx.lineTo(u * 6, -u * 6.5);
        ctx.lineTo(0, -u * 12.5);
        ctx.lineTo(-u * 6.5, -u * 6.5);
        ctx.lineTo(-u * 12, -u * 11);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else {
        // Bob / Pigtails bangs
        ctx.beginPath();
        ctx.arc(0, -u * 8.2, u * 17.2, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(u * 7, -u * 10, 0, -u * 7.5);
        ctx.quadraticCurveTo(-u * 7, -u * 10, -u * 17.2, -u * 8.2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }

    // Sparkling Pine-Shield citrus bubbles when freshly spritzed!
    if (kid.spritzFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, kid.spritzFlash);
      for (let b = 0; b < 7; b++) {
        const bx = Math.cos(time * 4 + b * 1.1) * u * 22;
        const by = Math.sin(time * 5 + b * 1.4) * u * 18 - u * 5;
        ctx.fillStyle = b % 2 === 0 ? '#a8ffef' : '#e8ff9c';
        ctx.strokeStyle = '#2d8f82';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, u * (2.5 + (b % 3)), 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore(); // end head

    // ---- RETRO COMIC HORROR SPEECH CAPTION WHEN COUGHING OR SPRITZED ----
    const capText = isSpritzed ? kid.recoilCaption : kid.caption;
    if (capText && (isCoughing || kid.spritzFlash > 0.15) && hPx > 42) {
      ctx.save();
      // Draw in unrotated upright screen coordinates so captions clamp cleanly inside mobile screens!
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const text = capText;
      const canvasW = ctx.canvas.width;
      const canvasH = ctx.canvas.height;
      const isNarrow = canvasW < 760;
      const rawCapY = upsideDown ? (sy + u * 108 * lurchScale) : (sy - u * 112 * lurchScale);
      const capY = Math.max(92, Math.min(canvasH - 135, rawCapY));
      const fontSize = Math.max(isNarrow ? 11 : 12, Math.min(isNarrow ? 15 : 18, Math.round(u * 9.5)));
      ctx.font = `700 ${fontSize}px "Courier New", monospace`;
      const tw = ctx.measureText(text).width;
      const padX = isNarrow ? 8 : 10;
      const padY = 6;
      const boxW = Math.min(canvasW - 20, tw + padX * 2);
      const boxH = fontSize + padY * 2;
      const capX = Math.max(boxW * 0.5 + 10, Math.min(canvasW - boxW * 0.5 - 10, sx));

      ctx.fillStyle = isSpritzed ? 'rgba(215, 255, 245, 0.94)' : 'rgba(244, 236, 206, 0.94)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRect(ctx, capX - boxW * 0.5, capY - boxH * 0.5, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSpritzed ? '#13544b' : '#2b1313';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, capX, capY + 0.5, boxW - padX * 1.4);
      ctx.restore();
    }

    ctx.restore();

    // Return screen-space hit-box for mouse-aimed Pine-Shield Lysol targeting!
    const topY = upsideDown ? sy : sy - hPx;
    return {
      x: sx - hPx * 0.34,
      y: topY,
      w: hPx * 0.68,
      h: hPx,
      mouthX: sx,
      mouthY: upsideDown ? sy + hPx * 0.72 : sy - hPx * 0.74
    };
  }

  function drawKidProp(ctx, prop, x, y, u, bright, tint, tintAmt) {
    const col = (hex) => tintColor(hex, bright, tint, tintAmt);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, u * 1.4);

    switch (prop) {
      case 'popsicle':
        ctx.fillStyle = col('#d9b078');
        ctx.fillRect(-u * 1, 0, u * 2, u * 8);
        ctx.fillStyle = col('#e84a5f');
        roundRect(ctx, -u * 3.5, -u * 10, u * 7, u * 11, u * 3);
        ctx.fill(); ctx.stroke();
        break;
      case 'milk':
        ctx.fillStyle = col('#ecece4');
        ctx.fillRect(-u * 5, -u * 9, u * 10, u * 13);
        ctx.strokeRect(-u * 5, -u * 9, u * 10, u * 13);
        ctx.fillStyle = col('#4c74a8');
        ctx.fillRect(-u * 5, -u * 3, u * 10, u * 4);
        break;
      case 'toothbrush':
        ctx.fillStyle = col('#54b8d9');
        ctx.fillRect(-u * 1.2, -u * 12, u * 2.4, u * 16);
        ctx.strokeRect(-u * 1.2, -u * 12, u * 2.4, u * 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(u * 1.0, -u * 12, u * 3.5, u * 4.5);
        break;
      case 'juice':
        ctx.fillStyle = col('#b8c4cc');
        roundRect(ctx, -u * 4.5, -u * 7, u * 9, u * 12, u * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col('#e88e2e');
        ctx.beginPath(); ctx.arc(0, -u * 1, u * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffeb55';
        ctx.beginPath(); ctx.moveTo(0, -u * 7); ctx.lineTo(u * 3, -u * 12); ctx.stroke();
        break;
      case 'dino':
        ctx.fillStyle = col('#529944');
        ctx.beginPath();
        ctx.ellipse(0, 0, u * 6.5, u * 4.5, -0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(-u * 5, -u * 5, u * 3.8, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        break;
      case 'phone':
        ctx.fillStyle = col('#d9a838');
        ctx.beginPath();
        ctx.arc(0, -u * 6, u * 4, 0, Math.PI * 2);
        ctx.arc(u * 2, u * 6, u * 4, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillRect(-u * 1.8, -u * 6, u * 4.5, u * 12);
        break;
      case 'bear':
        ctx.fillStyle = col('#8f5e38');
        ctx.beginPath(); ctx.arc(0, u * 2, u * 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -u * 5, u * 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      case 'cracker':
        ctx.fillStyle = col('#c99452');
        ctx.fillRect(-u * 4.5, -u * 4.5, u * 9, u * 9);
        ctx.strokeRect(-u * 4.5, -u * 4.5, u * 9, u * 9);
        break;
      case 'crayon':
        ctx.fillStyle = col('#459c5b');
        ctx.fillRect(-u * 2, -u * 8, u * 4, u * 13);
        ctx.strokeRect(-u * 2, -u * 8, u * 4, u * 13);
        break;
    }
    ctx.restore();
  }

  // =========================================================================
  // 2. ILLUSTRATED 1970s SPLIT-LEVEL FURNISHINGS & PROPS
  // =========================================================================
  function drawIllustratedProp(ctx, prop, sx, sy, scale, light, time) {
    const hPx = prop.scale * scale;
    if (hPx < 10 || hPx > 2400) return;

    const u = hPx / 100;
    const bright = Math.max(0.26, Math.min(1.2, light.bright));
    const col = (hex) => tintColor(hex, bright, light.tint, light.tintAmt);
    const inkW = Math.max(1.1, u * 1.8);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.lineJoin = 'round';

    switch (prop.type) {
      case 'pine_tree': {
        ctx.fillStyle = col('#131d19');
        ctx.beginPath();
        ctx.moveTo(0, -u * 105);
        ctx.lineTo(-u * 36, -u * 15);
        ctx.lineTo(u * 36, -u * 15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = col('#241a15');
        ctx.fillRect(-u * 6, -u * 16, u * 12, u * 16);
        break;
      }

      case 'bug_zapper': {
        const zap = Math.sin(time * 24) > 0.7 ? 1 : 0.65;
        ctx.fillStyle = `rgba(128, 175, 255, ${0.28 * zap})`;
        ctx.beginPath(); ctx.arc(0, -u * 35, u * 48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#25262b';
        roundRect(ctx, -u * 16, -u * 60, u * 32, u * 50, u * 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(150, 215, 255, ${zap})`;
        ctx.fillRect(-u * 9, -u * 52, u * 18, u * 34);
        break;
      }

      case 'porch_sign': {
        ctx.fillStyle = col('#dfd3b0');
        roundRect(ctx, -u * 42, -u * 35, u * 84, u * 34, u * 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3b2416';
        ctx.font = `700 ${Math.max(7, Math.round(u * 11))}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('422 SYCAMORE', 0, -u * 21);
        ctx.font = `700 ${Math.max(6, Math.round(u * 8))}px monospace`;
        ctx.fillText('COVER YOUR MOUTH', 0, -u * 9);
        break;
      }

      case 'coat_rack': {
        ctx.fillStyle = col('#4c2e1c');
        ctx.fillRect(-u * 3.5, -u * 96, u * 7, u * 96);
        ctx.strokeRect(-u * 3.5, -u * 96, u * 7, u * 96);
        // Hanging mustard raincoat
        ctx.fillStyle = col('#c49831');
        ctx.beginPath();
        ctx.moveTo(-u * 4, -u * 86);
        ctx.lineTo(-u * 24, -u * 34);
        ctx.lineTo(u * 8, -u * 34);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'potted_fern': {
        ctx.fillStyle = col('#9c5234');
        ctx.beginPath();
        ctx.moveTo(-u * 18, -u * 32); ctx.lineTo(u * 18, -u * 32);
        ctx.lineTo(u * 13, 0); ctx.lineTo(-u * 13, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col('#386132');
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.ellipse(i * u * 11, -u * 48 + Math.abs(i) * u * 5, u * 8, u * 22, i * 0.32, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        break;
      }

      case 'cough_portrait': {
        ctx.rotate(prop.tilt || -0.08);
        // Antique gold ornate frame
        ctx.fillStyle = col('#967338');
        roundRect(ctx, -u * 32, -u * 44, u * 64, u * 84, u * 4);
        ctx.fill(); ctx.stroke();
        // Sepia portrait canvas
        ctx.fillStyle = col('#cbb891');
        ctx.fillRect(-u * 24, -u * 36, u * 48, u * 68);
        ctx.strokeRect(-u * 24, -u * 36, u * 48, u * 68);
        // Sepia kid portrait mid open-mouth cough!
        ctx.fillStyle = col('#6e553b');
        ctx.beginPath(); ctx.arc(0, -u * 6, u * 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#291a10';
        ctx.beginPath(); ctx.ellipse(0, u * 1, u * 7, u * 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-u * 5, -u * 10, u * 2, 0, Math.PI * 2); ctx.arc(u * 5, -u * 10, u * 2, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'avocado_fridge': {
        // Iconic 1974 Avocado-Green Fridge with swinging open door glowing icy white!
        ctx.fillStyle = col('#5d703b');
        roundRect(ctx, -u * 34, -u * 102, u * 54, u * 102, u * 7);
        ctx.fill(); ctx.stroke();
        // Open glowing cold interior
        ctx.fillStyle = '#e3f7ff';
        ctx.fillRect(-u * 28, -u * 94, u * 42, u * 84);
        ctx.strokeRect(-u * 28, -u * 94, u * 42, u * 84);
        // Wire shelves + milk jug + Jell-O mold
        ctx.strokeStyle = '#9bb8c7';
        ctx.beginPath();
        ctx.moveTo(-u * 28, -u * 68); ctx.lineTo(u * 14, -u * 68);
        ctx.moveTo(-u * 28, -u * 42); ctx.lineTo(u * 14, -u * 42);
        ctx.stroke();
        ctx.fillStyle = '#6ec94b';
        ctx.beginPath(); ctx.arc(-u * 12, -u * 42, u * 9, Math.PI, 0); ctx.fill();
        // Swung-open avocado door on left
        ctx.fillStyle = col('#697f43');
        ctx.strokeStyle = INK;
        ctx.beginPath();
        ctx.moveTo(-u * 34, -u * 102); ctx.lineTo(-u * 60, -u * 92);
        ctx.lineTo(-u * 60, u * 4); ctx.lineTo(-u * 34, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'floral_sofa': {
        // Harvest-gold floral sofa wrapped in shiny crinkly clear plastic slipcover!
        ctx.fillStyle = col('#9c7b38');
        roundRect(ctx, -u * 62, -u * 56, u * 124, u * 46, u * 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col('#b38f42');
        roundRect(ctx, -u * 58, -u * 34, u * 116, u * 26, u * 7);
        ctx.fill(); ctx.stroke();
        // Armrests
        roundRect(ctx, -u * 66, -u * 44, u * 16, u * 36, u * 7);
        ctx.fill(); ctx.stroke();
        roundRect(ctx, u * 50, -u * 44, u * 16, u * 36, u * 7);
        ctx.fill(); ctx.stroke();
        // Crinkly plastic slipcover specular glare!
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = Math.max(1.2, u * 2.2);
        ctx.beginPath();
        ctx.moveTo(-u * 45, -u * 50); ctx.lineTo(-u * 20, -u * 36);
        ctx.moveTo(u * 8, -u * 52); ctx.lineTo(u * 38, -u * 32);
        ctx.moveTo(-u * 36, -u * 26); ctx.lineTo(u * 12, -u * 14);
        ctx.stroke();
        break;
      }

      case 'brass_lamp': {
        ctx.fillStyle = col('#b89242');
        ctx.fillRect(-u * 2.5, -u * 85, u * 5, u * 85);
        ctx.beginPath(); ctx.ellipse(0, -u * 2, u * 16, u * 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Warm fringed lampshade
        const fl = 0.88 + Math.sin(time * 9.3) * 0.1;
        ctx.fillStyle = `rgba(255, 218, 132, ${0.24 * fl})`;
        ctx.beginPath(); ctx.arc(0, -u * 90, u * 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col('#ebd18d');
        ctx.beginPath();
        ctx.moveTo(-u * 16, -u * 108); ctx.lineTo(u * 16, -u * 108);
        ctx.lineTo(u * 26, -u * 78); ctx.lineTo(-u * 26, -u * 78); ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'rotary_phone': {
        ctx.fillStyle = col('#c99c36');
        roundRect(ctx, -u * 20, -u * 36, u * 40, u * 44, u * 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ede7cf';
        ctx.beginPath(); ctx.arc(0, -u * 14, u * 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Dangling coiled cord
        ctx.strokeStyle = col('#a88028');
        ctx.lineWidth = Math.max(1.5, u * 2.5);
        ctx.beginPath();
        ctx.moveTo(-u * 14, u * 4);
        ctx.bezierCurveTo(-u * 24, u * 28, u * 6, u * 38, -u * 8, u * 62);
        ctx.stroke();
        break;
      }

      case 'ceiling_fan': {
        const ang = time * 2.4;
        ctx.fillStyle = col('#52341e');
        for (let b = 0; b < 4; b++) {
          const a = ang + b * Math.PI * 0.5;
          const bx = Math.cos(a) * u * 58;
          const by = Math.sin(a) * u * 14;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(bx - by * 0.25, by + bx * 0.08);
          ctx.lineTo(bx + by * 0.25, by - bx * 0.08);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#ffe59c';
        ctx.beginPath(); ctx.arc(0, u * 5, u * 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'bath_vanity': {
        ctx.fillStyle = col('#e0b3c2');
        ctx.fillRect(-u * 36, -u * 48, u * 72, u * 48);
        ctx.strokeRect(-u * 36, -u * 48, u * 72, u * 48);
        // Foggy bathroom mirror
        ctx.fillStyle = '#c4dce8';
        roundRect(ctx, -u * 26, -u * 102, u * 52, u * 46, u * 6);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'bunk_bed': {
        ctx.fillStyle = col('#6e4427');
        // Vertical wooden bedposts
        ctx.fillRect(-u * 52, -u * 108, u * 8, u * 108); ctx.strokeRect(-u * 52, -u * 108, u * 8, u * 108);
        ctx.fillRect(u * 44, -u * 108, u * 8, u * 108); ctx.strokeRect(u * 44, -u * 108, u * 8, u * 108);
        // Lower bunk mattress + plaid quilt
        ctx.fillStyle = col('#3f6278');
        ctx.fillRect(-u * 44, -u * 36, u * 88, u * 20); ctx.strokeRect(-u * 44, -u * 36, u * 88, u * 20);
        // Upper bunk frame + mattress
        ctx.fillStyle = col('#a84a3e');
        ctx.fillRect(-u * 44, -u * 88, u * 88, u * 20); ctx.strokeRect(-u * 44, -u * 88, u * 88, u * 20);
        // Ladder rungs
        ctx.fillStyle = col('#7d4f2e');
        for (let r = 0; r < 4; r++) {
          ctx.fillRect(u * 20, -u * (22 + r * 18), u * 22, u * 4);
        }
        break;
      }

      case 'humidifier': {
        // Sputtering vintage turquoise cool-mist humidifier puffing animated vapor!
        ctx.fillStyle = col('#5ca8a6');
        roundRect(ctx, -u * 22, -u * 42, u * 44, u * 42, u * 12);
        ctx.fill(); ctx.stroke();
        // Glowing green power dot
        ctx.fillStyle = '#7dff8e';
        ctx.beginPath(); ctx.arc(0, -u * 16, u * 3.5, 0, Math.PI * 2); ctx.fill();
        // Animated vapor puffs!
        for (let p = 0; p < 3; p++) {
          const ph = (time * 1.4 + p * 0.33) % 1;
          ctx.fillStyle = `rgba(182, 232, 168, ${(1 - ph) * 0.5})`;
          ctx.beginPath();
          ctx.arc(Math.sin(time * 3 + p) * u * 8, -u * 46 - ph * u * 48, u * (8 + ph * 18), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'hamper': {
        ctx.fillStyle = col('#b89b6e');
        roundRect(ctx, -u * 28, -u * 54, u * 56, u * 54, u * 6);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = col('#826a45');
        for (let i = -44; i <= -8; i += 10) {
          ctx.beginPath(); ctx.moveTo(-u * 26, u * i); ctx.lineTo(u * 26, u * i); ctx.stroke();
        }
        break;
      }

      case 'console_tv': {
        // THE HERO 1974 WOOD-GRAIN FLOOR CONSOLE CRT TV!
        const flicker = 0.85 + Math.sin(time * 37) * 0.15;
        // Cyan spill halo
        ctx.fillStyle = `rgba(115, 218, 255, ${0.24 * flicker})`;
        ctx.beginPath(); ctx.arc(0, -u * 48, u * 78, 0, Math.PI * 2); ctx.fill();

        // Bunny-ear antennas
        ctx.strokeStyle = '#9ea6ab';
        ctx.lineWidth = Math.max(1.2, u * 2.0);
        ctx.beginPath();
        ctx.moveTo(-u * 5, -u * 84); ctx.lineTo(-u * 34, -u * 118);
        ctx.moveTo(u * 5, -u * 84); ctx.lineTo(u * 30, -u * 116);
        ctx.stroke();

        // Heavy walnut cabinet
        ctx.fillStyle = col('#4c2c1b');
        ctx.strokeStyle = INK;
        ctx.lineWidth = inkW;
        roundRect(ctx, -u * 54, -u * 84, u * 108, u * 82, u * 5);
        ctx.fill(); ctx.stroke();

        // Glowing curved CRT glass screen
        ctx.fillStyle = `rgb(${Math.round(135 * flicker)}, ${Math.round(220 * flicker)}, ${Math.round(248 * flicker)})`;
        roundRect(ctx, -u * 44, -u * 74, u * 66, u * 56, u * 11);
        ctx.fill(); ctx.stroke();

        // Static scanlines + spooky flickering cartoon smile on screen!
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        const barY = -u * 72 + ((time * 42) % 52) * u;
        ctx.fillRect(-u * 42, barY, u * 62, u * 5);
        ctx.fillStyle = 'rgba(20, 40, 56, 0.55)';
        ctx.beginPath(); ctx.arc(-u * 20, -u * 52, u * 4, 0, Math.PI * 2); ctx.arc(-u * 2, -u * 52, u * 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-u * 11, -u * 36, u * 10, u * 11, 0, 0, Math.PI * 2); ctx.fill();

        // Brass VHF/UHF rotary dials on right panel
        ctx.fillStyle = col('#2b1a12');
        ctx.fillRect(u * 28, -u * 74, u * 18, u * 56);
        ctx.fillStyle = col('#d9b76c');
        ctx.beginPath(); ctx.arc(u * 37, -u * 60, u * 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(u * 37, -u * 44, u * 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'corduroy_couch': {
        ctx.fillStyle = col('#525e33');
        roundRect(ctx, -u * 60, -u * 52, u * 120, u * 48, u * 9);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col('#62703d');
        roundRect(ctx, -u * 55, -u * 30, u * 110, u * 24, u * 6);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'tissue_pile': {
        // Kleenex box surrounded by crumpled used tissues
        ctx.fillStyle = col('#5aa3b8');
        ctx.fillRect(-u * 22, -u * 22, u * 44, u * 22);
        ctx.strokeRect(-u * 22, -u * 22, u * 44, u * 22);
        ctx.fillStyle = col('#f0eee4');
        ctx.beginPath();
        ctx.moveTo(-u * 8, -u * 22); ctx.lineTo(-u * 14, -u * 40); ctx.lineTo(u * 12, -u * 36); ctx.lineTo(u * 6, -u * 22);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Scattered crumpled tissues around base
        [[-32, -4], [28, -6], [14, -2], [-20, -2]].forEach(([tx, ty]) => {
          ctx.beginPath(); ctx.arc(tx * u, ty * u, u * 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        break;
      }

      case 'water_heater': {
        ctx.fillStyle = col('#9c9586');
        roundRect(ctx, -u * 26, -u * 98, u * 52, u * 98, u * 12);
        ctx.fill(); ctx.stroke();
        // Rust streak
        ctx.fillStyle = col('#783f26');
        ctx.fillRect(-u * 18, -u * 30, u * 36, u * 16);
        // Top copper vent pipe
        ctx.fillStyle = col('#7c8587');
        ctx.fillRect(-u * 8, -u * 125, u * 16, u * 28);
        ctx.strokeRect(-u * 8, -u * 125, u * 16, u * 28);
        break;
      }

      case 'washing_machine': {
        const shake = Math.sin(time * 42) * u * 1.5;
        ctx.translate(shake, 0);
        ctx.fillStyle = col('#c9a042'); // Harvest gold appliance!
        ctx.fillRect(-u * 36, -u * 66, u * 72, u * 66);
        ctx.strokeRect(-u * 36, -u * 66, u * 72, u * 66);
        ctx.fillStyle = col('#42382b');
        ctx.fillRect(-u * 36, -u * 78, u * 72, u * 12);
        ctx.strokeRect(-u * 36, -u * 78, u * 72, u * 12);
        break;
      }

      case 'bare_bulb': {
        const swing = Math.sin(time * 2.2) * 0.22;
        ctx.rotate(swing);
        ctx.strokeStyle = '#1f1c1a';
        ctx.lineWidth = Math.max(1.2, u * 2);
        ctx.beginPath(); ctx.moveTo(0, -u * 80); ctx.lineTo(0, 0); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 224, 140, 0.28)';
        ctx.beginPath(); ctx.arc(0, u * 8, u * 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff1b5';
        ctx.beginPath(); ctx.arc(0, u * 8, u * 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'photo_camera': {
        ctx.fillStyle = col('#2b2c33');
        ctx.fillRect(-u * 4, -u * 72, u * 8, u * 72);
        roundRect(ctx, -u * 22, -u * 92, u * 44, u * 30, u * 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4c6678';
        ctx.beginPath(); ctx.arc(0, -u * 77, u * 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe999';
        ctx.fillRect(-u * 14, -u * 104, u * 28, u * 12);
        ctx.strokeRect(-u * 14, -u * 104, u * 28, u * 12);
        break;
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // 3. FOREGROUND DARK-RIDE CART, TURTLENECK SHIELD, PINE-SHIELD CAN & DROPLETS
  // =========================================================================
  function drawForegroundCart(ctx, w, h, state, time) {
    const rattleY = Math.sin(time * 26) * (state.speedNorm * 2.2);
    const swayX = -state.lookYaw * 36;

    // 1. Glistening green cough droplets stuck to player's glasses/viewport!
    for (let i = 0; i < state.visorDroplets.length; i++) {
      const d = state.visorDroplets[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(0.82, d.alpha));
      const grad = ctx.createRadialGradient(d.x - d.r * 0.25, d.y - d.r * 0.25, d.r * 0.1, d.x, d.y, d.r);
      grad.addColorStop(0, 'rgba(220, 255, 160, 0.85)');
      grad.addColorStop(0.55, 'rgba(135, 212, 76, 0.52)');
      grad.addColorStop(1, 'rgba(72, 138, 36, 0.08)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r * 0.88, d.r * (1.15 + d.streak * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny highlight dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(d.x - d.r * 0.28, d.y - d.r * 0.3, d.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Active Pine-Shield Disinfectant Spritz Can & Sparkling Aerosol Cone!
    if (state.spritzAnim > 0.01) {
      const p = state.spritzAnim; // 1 -> 0
      const canX = w * 0.80 + (1 - p) * 45 + swayX * 0.5;
      const canY = h * 0.78 + (1 - Math.sin(p * Math.PI)) * 90;

      // Sparkling citrus mist beam shooting toward cursor!
      ctx.save();
      ctx.globalAlpha = p * 0.75;
      const beamGrad = ctx.createLinearGradient(canX - 18, canY - 82, state.aimX, state.aimY);
      beamGrad.addColorStop(0, 'rgba(215, 255, 245, 0.92)');
      beamGrad.addColorStop(0.5, 'rgba(130, 245, 224, 0.48)');
      beamGrad.addColorStop(1, 'rgba(180, 255, 200, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(canX - 18, canY - 82);
      ctx.lineTo(state.aimX - 55, state.aimY - 45);
      ctx.lineTo(state.aimX + 55, state.aimY + 45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Vintage 1974 Aerosol Can ("PINE-SHIELD '74")
      ctx.save();
      ctx.translate(canX, canY);
      ctx.rotate(-0.22);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      // Teal steel body
      ctx.fillStyle = '#2e8c82';
      roundRect(ctx, -32, -62, 64, 130, 12);
      ctx.fill(); ctx.stroke();
      // Cream label stripe
      ctx.fillStyle = '#f2e8c9';
      ctx.fillRect(-30, -34, 60, 56);
      ctx.strokeRect(-30, -34, 60, 56);
      ctx.fillStyle = '#1d544d';
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PINE-', 0, -14);
      ctx.fillText('SHIELD', 0, -1);
      ctx.font = 'bold 9px monospace';
      ctx.fillText("'74", 0, 12);
      // Chrome dome & nozzle
      ctx.fillStyle = '#cbd4d6';
      ctx.beginPath(); ctx.arc(0, -60, 28, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5f2e6';
      ctx.fillRect(-10, -92 + (p > 0.5 ? 5 : 0), 20, 14);
      ctx.strokeRect(-10, -92 + (p > 0.5 ? 5 : 0), 20, 14);
      ctx.restore();
    }

    // 3. Riveted 1970s Dark-Ride Cart Hood & Padded Lap Bar!
    ctx.save();
    ctx.translate(swayX, rattleY);

    const compactBottom = h < 540 || w < 620;
    const hoodTop = h - (compactBottom ? 62 : 78);
    // Maroon riveted fiberglass nose peeking at bottom corners
    ctx.fillStyle = '#471e22';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-60, h + 10);
    ctx.lineTo(w * 0.14, hoodTop + 16);
    ctx.quadraticCurveTo(w * 0.5, hoodTop - 6, w * 0.86, hoodTop + 16);
    ctx.lineTo(w + 60, h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Padded black vinyl lap bar across the cart
    const barH = compactBottom ? 18 : 24;
    const barGrad = ctx.createLinearGradient(0, hoodTop + 12, 0, hoodTop + 12 + barH + 6);
    barGrad.addColorStop(0, '#464147');
    barGrad.addColorStop(0.35, '#252126');
    barGrad.addColorStop(1, '#120f13');
    ctx.fillStyle = barGrad;
    roundRect(ctx, w * 0.08, hoodTop + 12, w * 0.84, barH, 10);
    ctx.fill();
    ctx.stroke();

    // Stamped brass attraction plaque on center of lap bar
    const plaqueW = Math.min(172, w * 0.42);
    const plaqueH = compactBottom ? 16 : 20;
    ctx.fillStyle = '#c49d4d';
    roundRect(ctx, w * 0.5 - plaqueW * 0.5, hoodTop + 14, plaqueW, plaqueH, 4);
    ctx.fill();
    ctx.strokeStyle = '#3b2b12';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#241808';
    ctx.font = `bold ${compactBottom ? 8.5 : 10}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('422 SYCAMORE • CAR #4', w * 0.5, hoodTop + 14 + plaqueH * 0.52);

    ctx.restore();

    // 4. RISING 1970s KNIT TURTLENECK COLLAR (WHEN HOLDING BREATH!)
    if (state.turtleneckLift > 0.01) {
      const lift = state.turtleneckLift; // 0..1
      const collarH = h * 0.42 * lift;
      const topY = h - collarH;

      ctx.save();
      // Muffled dark vignette around peripheral vision + heartbeat pulse!
      const hb = 0.5 + 0.5 * Math.sin(time * 9.2);
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.35, h * 0.15, w * 0.5, h * 0.42, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, `rgba(12, 8, 6, ${0.58 * lift + hb * 0.1 * lift})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Thick ribbed mustard-brown 1974 wool turtleneck pulled right up over nose & mouth!
      const knitGrad = ctx.createLinearGradient(0, topY, 0, h);
      knitGrad.addColorStop(0, '#85602d');
      knitGrad.addColorStop(0.25, '#664820');
      knitGrad.addColorStop(1, '#3b2711');
      ctx.fillStyle = knitGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-20, h + 10);
      ctx.lineTo(-20, topY + 28);
      ctx.quadraticCurveTo(w * 0.5, topY - 22, w + 20, topY + 28);
      ctx.lineTo(w + 20, h + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vertical wool knit rib lines
      ctx.strokeStyle = 'rgba(34, 21, 9, 0.45)';
      ctx.lineWidth = 3;
      for (let rx = 18; rx < w; rx += 22) {
        ctx.beginPath();
        ctx.moveTo(rx, topY + 4);
        ctx.lineTo(rx + (rx - w * 0.5) * 0.08, h + 5);
        ctx.stroke();
      }

      // Cozy warning text if breath is getting low!
      if (state.breath < 32) {
        ctx.fillStyle = `rgba(255, 195, 105, ${0.7 + 0.3 * Math.sin(time * 16)})`;
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('NEED AIR! RELEASE TO BREATHE!', w * 0.5, topY - 24);
      } else {
        ctx.fillStyle = 'rgba(242, 232, 198, 0.85)';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TURTLENECK SEAL ACTIVE — MIST BLOCKED', w * 0.5, topY + 26);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // 4. END-OF-RIDE SOUVENIR POLAROID PHOTO RENDERER!
  // =========================================================================
  function drawSouvenirPolaroid(canvas, stats) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Vintage dark flash-lit split-level background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.72);
    bg.addColorStop(0, '#594a36');
    bg.addColorStop(0.6, '#2b2019');
    bg.addColorStop(1, '#120c0a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Wood paneling background stripes
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 20; x < w; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }

    // 3 Looming Open-Mouth Coughing Kids photo-bombing in the flash!
    const photoKids = [
      { x: w * 0.20, y: h * 0.72, s: 135, hair: 'bowl', hc: '#472a18', shirt: '#c94c38', acc: '#f0cc62', glasses: true },
      { x: w * 0.80, y: h * 0.74, s: 138, hair: 'pigtails', hc: '#8f4d24', shirt: '#498752', acc: '#9ae063', glasses: false },
      { x: w * 0.50, y: h * 0.58, s: 112, hair: 'messy', hc: '#b37a3a', shirt: '#5e5682', acc: '#d6c878', glasses: false }
    ];
    photoKids.forEach((pk, idx) => {
      const dummyKid = {
        height: 1.0, closestS: idx * 2,
        state: 'cough', mouthOpen: 1.0, coughPulse: 0.4, spritzFlash: 0,
        caption: '', recoilCaption: '',
        style: { hair: pk.hair, hairColor: pk.hc, shirt: pk.shirt, accent: pk.acc, pants: '#2d333d', skin: '#f2d5c0', prop: 'juice', glasses: pk.glasses, runnyNose: true }
      };
      drawIllustratedKid(ctx, dummyKid, pk.x, pk.y, pk.s, { bright: 1.05, tint: [255, 240, 210], tintAmt: 0.14 }, 1.2 + idx);
    });

    // Swirling green biohazard cough mist across the photo (heavier if high exposure!)
    const mistPuffs = 8 + Math.round((stats.exposure / 100) * 18);
    for (let i = 0; i < mistPuffs; i++) {
      const mx = (i * 53 + 25) % w;
      const my = h * 0.25 + ((i * 37) % (h * 0.55));
      const mr = 24 + (i % 4) * 14;
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      g.addColorStop(0, 'rgba(176, 236, 98, 0.42)');
      g.addColorStop(1, 'rgba(130, 195, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    }

    // Terrified rider in Car #4 foreground gripping lap bar!
    const rx = w * 0.5;
    const ry = h * 0.92;
    ctx.fillStyle = '#471e22';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, rx - 105, ry - 48, 210, 62, 14);
    ctx.fill(); ctx.stroke();

    // Rider head (either tucked into mustard turtleneck or grimacing wildly!)
    ctx.fillStyle = '#f2cfb6';
    ctx.beginPath(); ctx.arc(rx, ry - 72, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Hair
    ctx.fillStyle = '#3b2618';
    ctx.beginPath(); ctx.arc(rx, ry - 80, 27, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Wide panicked eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(rx - 10, ry - 74, 7, 0, Math.PI * 2); ctx.arc(rx + 10, ry - 74, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(rx - 10, ry - 74, 2.5, 0, Math.PI * 2); ctx.arc(rx + 10, ry - 74, 2.5, 0, Math.PI * 2); ctx.fill();

    if (stats.exposure < 35) {
      // Heroically pulled turtleneck over mouth!
      ctx.fillStyle = '#785426';
      roundRect(ctx, rx - 26, ry - 64, 52, 26, 6);
      ctx.fill(); ctx.stroke();
    } else {
      // Horrified grimace!
      ctx.fillStyle = '#3b1116';
      ctx.beginPath(); ctx.ellipse(rx, ry - 58, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5f2e4';
      ctx.fillRect(rx - 8, ry - 63, 16, 4);
    }

    // Lap bar & tiny white-knuckle hands
    ctx.fillStyle = '#241f24';
    roundRect(ctx, rx - 96, ry - 36, 192, 16, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2cfb6';
    ctx.beginPath(); ctx.arc(rx - 44, ry - 28, 10, 0, Math.PI * 2); ctx.arc(rx + 44, ry - 28, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Warm 1974 Kodak flash glare & timestamp stamp in corner!
    ctx.fillStyle = 'rgba(255, 240, 195, 0.14)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff9d3b';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('11 29 \'74  CAR #4', w - 12, h - 10);
  }

  NS.drawIllustratedKid = drawIllustratedKid;
  NS.drawIllustratedProp = drawIllustratedProp;
  NS.drawForegroundCart = drawForegroundCart;
  NS.drawSouvenirPolaroid = drawSouvenirPolaroid;
})(window.SplitLevelRide);
