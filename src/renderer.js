// 2.5D First-Person Projected Diorama Engine & Live Split-Level Architectural Cross-Section Minimap
// Uses Sutherland-Hodgman near-plane clipping, zone-portal visibility culling, illustrated surface shaders,
// 3D-projected dark-ride iron rails, dynamic flashlight lighting, and depth-sorted 2.5D illustrated sprites.

window.SplitLevelRide = window.SplitLevelRide || {};

(function (NS) {
  const NEAR_Z = 0.14;
  const MAX_DIST = 21.5;

  function parseHex(hex) {
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Sutherland-Hodgman clip against view-space plane vz >= NEAR_Z
  function clipNearPlane(pts) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const cIn = curr[2] >= NEAR_Z;
      const nIn = next[2] >= NEAR_Z;
      if (cIn) {
        out.push(curr);
        if (!nIn) {
          const t = (NEAR_Z - curr[2]) / (next[2] - curr[2]);
          out.push([
            curr[0] + (next[0] - curr[0]) * t,
            curr[1] + (next[1] - curr[1]) * t,
            NEAR_Z
          ]);
        }
      } else if (nIn) {
        const t = (NEAR_Z - curr[2]) / (next[2] - curr[2]);
        out.push([
          curr[0] + (next[0] - curr[0]) * t,
          curr[1] + (next[1] - curr[1]) * t,
          NEAR_Z
        ]);
      }
    }
    return out;
  }

  class DioramaRenderer {
    constructor(canvas, minimapCanvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.minimapCanvas = minimapCanvas;
      this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

      // Pre-cache parsed base RGB colors on quads
      this.rgbCache = new Map();
    }

    _getRGB(hex) {
      let c = this.rgbCache.get(hex);
      if (!c) {
        c = parseHex(hex);
        this.rgbCache.set(hex, c);
      }
      return c;
    }

    buildCamera(camPos, yaw, pitch, w, h) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);

      const fwd = [sy * cp, sp, cy * cp];
      // right = normalize(cross([0, 1, 0], fwd)) = normalize([fwd.z, 0, -fwd.x])
      let rx = fwd[2], rz = -fwd[0];
      const rLen = Math.hypot(rx, rz) || 1;
      const right = [rx / rLen, 0, rz / rLen];
      // up = cross(fwd, right)
      const up = [
        fwd[1] * right[2] - fwd[2] * right[1],
        fwd[2] * right[0] - fwd[0] * right[2],
        fwd[0] * right[1] - fwd[1] * right[0]
      ];

      const isPortrait = h > w * 1.05;
      const focal = isPortrait ? (w * 0.94) : (Math.min(w, h) * 0.84);
      return {
        pos: camPos,
        fwd, right, up,
        focal,
        cx: w * 0.5,
        cy: isPortrait ? h * 0.47 : h * 0.52
      };
    }

    worldToView(cam, p) {
      const dx = p[0] - cam.pos[0];
      const dy = p[1] - cam.pos[1];
      const dz = p[2] - cam.pos[2];
      return [
        dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2],
        dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2],
        dx * cam.fwd[0] + dy * cam.fwd[1] + dz * cam.fwd[2]
      ];
    }

    projectView(cam, v) {
      return [
        cam.cx + (v[0] / v[2]) * cam.focal,
        cam.cy - (v[1] / v[2]) * cam.focal
      ];
    }

    // Zone visibility check: show current zone, immediate neighbors, plus split-level sightline Foyer<->Living!
    isZoneVisible(zItem, curZone) {
      if (Math.abs(zItem - curZone) <= 1) return true;
      if ((curZone === 1 && zItem === 3) || (curZone === 3 && zItem === 1)) return true;
      return false;
    }

    render(world, state, time) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const curZone = state.zoneId;
      const zoneDef = NS.ZONES[curZone] || NS.ZONES[0];

      // 1. Atmospheric background (Twilight sky on Porch/Patio Exit, dark moody interior elsewhere)
      this._drawBackdrop(ctx, w, h, curZone, zoneDef, time);

      // Build camera with subtle cart sway + cough-impact shake
      const shakeX = (Math.random() - 0.5) * state.shake * 0.08;
      const shakeY = (Math.random() - 0.5) * state.shake * 0.08;
      const camPos = [
        state.camPos[0] + shakeX,
        state.camPos[1] + shakeY,
        state.camPos[2]
      ];
      const cam = this.buildCamera(camPos, state.camYaw, state.camPitch, w, h);

      // Dynamic zone flicker (fluorescent hum in Den, emergency flash in Plunge, warm porch flicker)
      let flicker = 1.0;
      if (curZone === 6) {
        flicker = 0.72 + 0.35 * (Math.sin(time * 14) > 0 ? 1 : 0.25);
      } else if (curZone === 7) {
        flicker = 0.88 + 0.14 * Math.sin(time * 31) * Math.sin(time * 7);
      } else if (curZone === 8) {
        flicker = 0.86 + 0.12 * Math.sin(time * 5.2);
      } else {
        flicker = 0.94 + 0.06 * Math.sin(time * 8.1);
      }

      // 2. Transform, cull, and sort architectural quads (walls, floors, ceilings, stairs, railings)
      const visibleQuads = [];
      const quads = world.quads;
      for (let i = 0; i < quads.length; i++) {
        const q = quads[i];
        if (!this.isZoneVisible(q.zone, curZone)) continue;

        const vPts = [
          this.worldToView(cam, q.pts[0]),
          this.worldToView(cam, q.pts[1]),
          this.worldToView(cam, q.pts[2]),
          this.worldToView(cam, q.pts[3])
        ];

        // Quick behind-camera or far-plane reject
        let maxZ = -1e9, minZ = 1e9;
        for (let k = 0; k < 4; k++) {
          if (vPts[k][2] > maxZ) maxZ = vPts[k][2];
          if (vPts[k][2] < minZ) minZ = vPts[k][2];
        }
        if (maxZ < NEAR_Z || minZ > MAX_DIST) continue;

        const clipped = clipNearPlane(vPts);
        if (clipped.length < 3) continue;

        let sumZ = 0, sumX = 0, sumY = 0;
        const screenPts = new Array(clipped.length);
        for (let k = 0; k < clipped.length; k++) {
          sumZ += clipped[k][2];
          const sp = this.projectView(cam, clipped[k]);
          screenPts[k] = sp;
          sumX += sp[0];
          sumY += sp[1];
        }
        const avgZ = sumZ / clipped.length;
        const avgSX = sumX / clipped.length;
        const avgSY = sumY / clipped.length;

        // Coarse screen frustum cull
        let outL = true, outR = true, outT = true, outB = true;
        for (let k = 0; k < screenPts.length; k++) {
          if (screenPts[k][0] >= -120) outL = false;
          if (screenPts[k][0] <= w + 120) outR = false;
          if (screenPts[k][1] >= -120) outT = false;
          if (screenPts[k][1] <= h + 120) outB = false;
        }
        if (outL || outR || outT || outB) continue;

        visibleQuads.push({ q, screenPts, avgZ, avgSX, avgSY });
      }

      // Painter's sort: layer first (0=room shell, 1=stairs/trim/railings, 2=lamps/signs), then far-to-near!
      // Wait: keep stairs & railings depth-interleaved cleanly with distant room shells by sorting primarily by depth
      // with a small layer bias so trim/lamps on a wall never z-fight behind the wall!
      visibleQuads.sort((a, b) => {
        const da = a.avgZ - a.q.layer * 0.35;
        const db = b.avgZ - b.q.layer * 0.35;
        return db - da;
      });

      // Render architectural polygons
      for (let i = 0; i < visibleQuads.length; i++) {
        this._drawArchitecturalQuad(ctx, visibleQuads[i], zoneDef, state, flicker, time, w, h);
      }

      // 3. Render 3D-Projected Iron Dark-Ride Track Rails & Wooden Ties bolted to carpets & stairs!
      this._drawRideRails(ctx, cam, world.spline, state, zoneDef, w, h);

      // 4. Collect & Depth-Sort all 2.5D Sprites: Props, Coughing Kids, and Volumetric 3D Germ Mist Particles!
      const drawables = [];

      // Props (strictly adjacent zones so distant rooms never overdraw foreground pony walls)
      for (let i = 0; i < world.props.length; i++) {
        const p = world.props[i];
        if (Math.abs(p.zone - curZone) > 1) continue;
        const v = this.worldToView(cam, p.pos);
        if (v[2] < 0.35 || v[2] > MAX_DIST) continue;
        const sp = this.projectView(cam, v);
        if (sp[0] < -320 || sp[0] > w + 320) continue;
        drawables.push({ kind: 'prop', obj: p, vz: v[2], sx: sp[0], sy: sp[1], scale: cam.focal / v[2] });
      }

      // Coughing Kids
      for (let i = 0; i < world.kids.length; i++) {
        const k = world.kids[i];
        k.screenRect = null;
        if (Math.abs(k.zone - curZone) > 1) continue;
        const v = this.worldToView(cam, k.curPos);
        if (v[2] < 0.32 || v[2] > MAX_DIST) continue;
        const sp = this.projectView(cam, v);
        if (sp[0] < -300 || sp[0] > w + 300) continue;
        drawables.push({ kind: 'kid', obj: k, vz: v[2], sx: sp[0], sy: sp[1], scale: cam.focal / v[2] });
      }

      // 3D Volumetric Germ Mist & Disinfectant Sparkle Particles
      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i];
        const v = this.worldToView(cam, [pt.x, pt.y, pt.z]);
        if (v[2] < 0.16 || v[2] > 16) continue;
        const sp = this.projectView(cam, v);
        if (sp[0] < -160 || sp[0] > w + 160 || sp[1] < -160 || sp[1] > h + 160) continue;
        drawables.push({ kind: 'particle', obj: pt, vz: v[2], sx: sp[0], sy: sp[1], scale: cam.focal / v[2] });
      }

      // Sort back-to-front by view depth!
      drawables.sort((a, b) => b.vz - a.vz);

      // Track if player's flashlight/aim is hovering over a coughing kid!
      let hoveredKid = null;

      for (let i = 0; i < drawables.length; i++) {
        const d = drawables[i];
        const fogFactor = clamp((d.vz - 2.2) / 14.5, 0, 0.78);
        // Flashlight spotlight boost near cursor!
        const aimDist = Math.hypot(d.sx - state.aimX, (d.sy - (d.kind === 'kid' ? d.scale * 0.55 : 0)) - state.aimY);
        const flashBoost = clamp(1 - aimDist / (Math.min(w, h) * 0.38), 0, 1) * clamp(1 - d.vz / 13, 0.1, 1);

        const light = {
          bright: clamp((0.68 * flicker + flashBoost * 0.56) * (1 - fogFactor * 0.55), 0.24, 1.24),
          tint: zoneDef.fog,
          tintAmt: fogFactor * 0.65
        };

        if (d.kind === 'prop') {
          NS.drawIllustratedProp(ctx, d.obj, d.sx, d.sy, d.scale, light, time);
        } else if (d.kind === 'kid') {
          const rect = NS.drawIllustratedKid(ctx, d.obj, d.sx, d.sy, d.scale, light, time);
          d.obj.screenRect = rect;
          if (rect && !d.obj.spritzed &&
              state.aimX >= rect.x - 24 && state.aimX <= rect.x + rect.w + 24 &&
              state.aimY >= rect.y - 24 && state.aimY <= rect.y + rect.h + 24 &&
              d.vz < 9.5) {
            hoveredKid = d.obj;
          }
        } else if (d.kind === 'particle') {
          this._drawParticle(ctx, d.obj, d.sx, d.sy, d.scale);
        }
      }

      state.hoveredKid = hoveredKid;

      // 5. Dynamic Warm Brass Flashlight Beam & Atmospheric Film-Noir Suburban Vignette
      this._drawFlashlightAndAtmosphere(ctx, w, h, state, zoneDef, time);

      // 6. Exposure Haze / Biohazard Screen Tint (when breathing mist or compromised!)
      if (state.hitFlash > 0.01 || state.compromised) {
        const hazeAlpha = Math.min(0.45, state.hitFlash * 0.42 + (state.compromised ? 0.14 + 0.04 * Math.sin(time * 4) : 0));
        const haze = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        haze.addColorStop(0, `rgba(135, 212, 68, ${hazeAlpha * 0.25})`);
        haze.addColorStop(1, `rgba(92, 168, 42, ${hazeAlpha})`);
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, w, h);
      }

      // 7. Foreground Dark-Ride Cart, Turtleneck Breath Shield, Aerosol Can & Visor Droplets!
      NS.drawForegroundCart(ctx, w, h, state, time);

      // 8. Aim Reticle (Brass Flashlight Ring + Pine-Shield Target Indicator!)
      if (state.mode === 'riding') {
        this._drawReticle(ctx, state, hoveredKid, time);
      }

      // 9. Photo-Booth Flash at very end of ride!
      if (state.cameraFlash > 0.01) {
        ctx.fillStyle = `rgba(255, 250, 232, ${Math.min(1, state.cameraFlash)})`;
        ctx.fillRect(0, 0, w, h);
      }

      // 10. Update Live Split-Level Architectural Cross-Section Minimap!
      if (this.minimapCtx) {
        this.drawSplitLevelMinimap(world, state, time);
      }
    }

    _drawBackdrop(ctx, w, h, curZone, zoneDef, time) {
      if (curZone === 0 || curZone === 8) {
        // Misty moonlit 1974 suburban autumn twilight sky!
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#090d1c');
        sky.addColorStop(0.45, '#192238');
        sky.addColorStop(0.65, '#2b3242');
        sky.addColorStop(1, '#121714');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Pale harvest moon & faint stars
        ctx.fillStyle = 'rgba(245, 238, 206, 0.82)';
        ctx.beginPath();
        ctx.arc(w * 0.74, h * 0.18, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(245, 238, 206, 0.14)';
        ctx.beginPath();
        ctx.arc(w * 0.74, h * 0.18, 64, 0, Math.PI * 2);
        ctx.fill();

        // Twinkling stars
        ctx.fillStyle = 'rgba(232, 238, 255, 0.55)';
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 197 + 41) % 997) / 997 * w;
          const sy = ((i * 131 + 19) % 419) / 419 * h * 0.42;
          const r = 1 + (i % 2) * 0.7 * (0.6 + 0.4 * Math.sin(time * 3 + i));
          ctx.fillRect(sx, sy, r, r);
        }
      } else {
        const [fr, fg, fb] = zoneDef.fog;
        ctx.fillStyle = `rgb(${fr}, ${fg}, ${fb})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    _drawArchitecturalQuad(ctx, item, zoneDef, state, flicker, time, w, h) {
      const { q, screenPts, avgZ, avgSX, avgSY } = item;
      const baseRgb = this._getRGB(q.color);

      // Distance fog & dynamic flashlight boost
      const fogT = q.emissive ? clamp((avgZ - 5) / 22, 0, 0.4) : clamp((avgZ - 1.2) / 14.5, 0, 0.82);
      const aimDist = Math.hypot(avgSX - state.aimX, avgSY - state.aimY);
      const flash = q.emissive ? 0 : clamp(1 - aimDist / (Math.min(w, h) * 0.44), 0, 1) * clamp(1 - avgZ / 13.5, 0.08, 1);

      const lit = q.emissive
        ? (0.95 + 0.08 * flicker)
        : ((q.zone === 0 ? 0.78 : 0.64) * flicker + flash * 0.54);
      const [fr, fg, fb] = zoneDef.fog;

      let r = baseRgb[0] * lit * (1 - fogT) + fr * fogT;
      let g = baseRgb[1] * lit * (1 - fogT) + fg * fogT;
      let b = baseRgb[2] * lit * (1 - fogT) + fb * fogT;

      // Warm brass flashlight warmth on lit surfaces!
      if (flash > 0.05 && !q.emissive) {
        r += flash * 28;
        g += flash * 22;
        b += flash * 9;
      }

      ctx.beginPath();
      ctx.moveTo(screenPts[0][0], screenPts[0][1]);
      for (let k = 1; k < screenPts.length; k++) {
        ctx.lineTo(screenPts[k][0], screenPts[k][1]);
      }
      ctx.closePath();

      if (q.style === 'window_glow') {
        ctx.fillStyle = `rgba(${clamp(r | 0, 0, 255)},${clamp(g | 0, 0, 255)},${clamp(b | 0, 0, 255)}, 0.36)`;
        ctx.fill();
        return;
      }

      ctx.fillStyle = `rgb(${clamp(r | 0, 0, 255)},${clamp(g | 0, 0, 255)},${clamp(b | 0, 0, 255)})`;
      ctx.fill();

      // Surface style procedural details (wood planks, Venetian blinds, tiles, star ceiling!)
      if (screenPts.length === 4 && avgZ < 13.5) {
        this._drawQuadSurfaceDetail(ctx, q, screenPts, time, 1 - fogT);
      }

      // Hand-inked dark outline for crisp illustrated 2.5D graphic-novel look!
      if (!q.noOutline) {
        ctx.strokeStyle = `rgba(18, 12, 14, ${0.44 * (1 - fogT * 0.7)})`;
        ctx.lineWidth = avgZ < 5 ? 1.5 : 1.0;
        ctx.stroke();
      }
    }

    _drawQuadSurfaceDetail(ctx, q, pts, time, vis) {
      if (vis < 0.18) return;
      const [p0, p1, p2, p3] = pts;
      const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

      ctx.save();
      if (q.style === 'wood_panel') {
        // Classic 1970s faux-walnut vertical grooves!
        ctx.strokeStyle = `rgba(18, 10, 6, ${0.48 * vis})`;
        ctx.lineWidth = 1.1;
        for (let k = 1; k <= 3; k++) {
          const t = k / 4;
          const a = lerpP(p0, p1, t);
          const b = lerpP(p3, p2, t);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
      } else if (q.style === 'wallpaper_gold' || q.style === 'wallpaper_kids') {
        // Retro 1970s vertical pinstripe + faint diamond accent
        ctx.strokeStyle = `rgba(255, 232, 165, ${0.14 * vis})`;
        ctx.lineWidth = 1;
        for (let k = 1; k <= 3; k++) {
          const t = k / 4;
          const a = lerpP(p0, p1, t);
          const b = lerpP(p3, p2, t);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
      } else if (q.style === 'blinds_window') {
        // Horizontal Venetian blinds slats!
        ctx.strokeStyle = `rgba(185, 206, 224, ${0.42 * vis})`;
        ctx.lineWidth = 1.2;
        for (let k = 1; k <= 6; k++) {
          const t = k / 7;
          const a = lerpP(p0, p3, t);
          const b = lerpP(p1, p2, t);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
      } else if (q.style === 'pink_tile' || q.style === 'cinderblock' || q.style === 'faux_brick' || q.style === 'siding') {
        ctx.strokeStyle = `rgba(28, 18, 22, ${0.32 * vis})`;
        ctx.lineWidth = 1;
        const rows = q.style === 'siding' ? 5 : 4;
        for (let k = 1; k < rows; k++) {
          const t = k / rows;
          const a = lerpP(p0, p3, t);
          const b = lerpP(p1, p2, t);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
        if (q.style === 'pink_tile' || q.style === 'cinderblock') {
          for (let k = 1; k <= 3; k++) {
            const t = k / 4;
            const a = lerpP(p0, p1, t);
            const b = lerpP(p3, p2, t);
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          }
        }
      } else if (q.style === 'acoustic_ceiling') {
        // 1970s drop-ceiling aluminum T-grid
        ctx.strokeStyle = `rgba(45, 42, 36, ${0.52 * vis})`;
        ctx.lineWidth = 1.4;
        const mTop = lerpP(p0, p1, 0.5), mBot = lerpP(p3, p2, 0.5);
        const mL = lerpP(p0, p3, 0.5), mR = lerpP(p1, p2, 0.5);
        ctx.beginPath();
        ctx.moveTo(mTop[0], mTop[1]); ctx.lineTo(mBot[0], mBot[1]);
        ctx.moveTo(mL[0], mL[1]); ctx.lineTo(mR[0], mR[1]);
        ctx.stroke();
      } else if (q.style === 'star_ceiling') {
        // Phosphorescent green glow-in-the-dark bedroom ceiling stars!
        const cx = (p0[0] + p1[0] + p2[0] + p3[0]) * 0.25;
        const cy = (p0[1] + p1[1] + p2[1] + p3[1]) * 0.25;
        const glow = 0.65 + 0.35 * Math.sin(time * 2.5 + q.cx);
        ctx.fillStyle = `rgba(155, 255, 148, ${0.75 * glow * vis})`;
        ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 16, cy - 9, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // =========================================================================
    // 3D-PROJECTED IRON DARK-RIDE RAILS & WOODEN TIES ON CARPETS & STAIRS!
    // =========================================================================
    _drawRideRails(ctx, cam, spline, state, zoneDef, w, h) {
      const startS = Math.max(0, state.s - 0.5);
      const endS = Math.min(spline.totalLength, state.s + 13.0);
      const step = 0.50;
      const halfGauge = 0.36;

      const leftPts = [];
      const rightPts = [];
      const sampleZones = [];

      for (let s = startS; s <= endS; s += step) {
        const sm = spline.sampleAtS(s);
        if (sm.zone > state.zoneId + 1) break;
        // Horizontal perpendicular right vector along track
        let rx = sm.tz, rz = -sm.tx;
        const rl = Math.hypot(rx, rz) || 1;
        rx /= rl; rz /= rl;

        const yRail = sm.y + 0.045;
        const lp = [sm.x - rx * halfGauge, yRail, sm.z - rz * halfGauge];
        const rp = [sm.x + rx * halfGauge, yRail, sm.z + rz * halfGauge];

        const lv = this.worldToView(cam, lp);
        const rv = this.worldToView(cam, rp);
        leftPts.push(lv);
        rightPts.push(rv);
        sampleZones.push(sm.zone);
      }

      // Draw wooden cross-ties first (far to near)
      for (let i = leftPts.length - 1; i >= 0; i--) {
        const lv = leftPts[i];
        const rv = rightPts[i];
        if (lv[2] < NEAR_Z || rv[2] < NEAR_Z) continue;
        const l2 = this.projectView(cam, lv);
        const r2 = this.projectView(cam, rv);
        const avgZ = (lv[2] + rv[2]) * 0.5;
        const fog = clamp(1 - avgZ / 15, 0.15, 1);
        const tieW = clamp(18 / avgZ, 1.5, 9);

        ctx.strokeStyle = `rgba(54, 34, 22, ${0.88 * fog})`;
        ctx.lineWidth = tieW;
        ctx.beginPath();
        ctx.moveTo(l2[0] - (r2[0] - l2[0]) * 0.14, l2[1]);
        ctx.lineTo(r2[0] + (r2[0] - l2[0]) * 0.14, r2[1]);
        ctx.stroke();

        // Center chain-lift teeth on climbing stair zones!
        const zHere = sampleZones[i];
        if (zHere === 2 || zHere === 4) {
          const mx = (l2[0] + r2[0]) * 0.5;
          const my = (l2[1] + r2[1]) * 0.5;
          ctx.fillStyle = `rgba(182, 162, 118, ${0.75 * fog})`;
          ctx.fillRect(mx - tieW * 0.4, my - tieW * 0.3, tieW * 0.8, tieW * 0.6);
        }
      }

      // Draw both steel rails as continuous perspective-clipped strokes!
      [leftPts, rightPts].forEach((rail) => {
        for (let i = rail.length - 2; i >= 0; i--) {
          let a = rail[i];
          let b = rail[i + 1];
          if (a[2] < NEAR_Z && b[2] < NEAR_Z) continue;
          if (a[2] < NEAR_Z) {
            const t = (NEAR_Z - a[2]) / (b[2] - a[2]);
            a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR_Z];
          } else if (b[2] < NEAR_Z) {
            const t = (NEAR_Z - b[2]) / (a[2] - b[2]);
            b = [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, NEAR_Z];
          }
          const pa = this.projectView(cam, a);
          const pb = this.projectView(cam, b);
          const avgZ = (a[2] + b[2]) * 0.5;
          const fog = clamp(1 - avgZ / 16.5, 0.15, 1);
          const rw = clamp(14 / avgZ, 1.4, 7.5);

          // Dark steel base
          ctx.strokeStyle = `rgba(26, 24, 28, ${0.95 * fog})`;
          ctx.lineWidth = rw + 2;
          ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();

          // Gleaming brushed-iron rail top highlight
          ctx.strokeStyle = `rgba(195, 202, 208, ${0.72 * fog})`;
          ctx.lineWidth = Math.max(1, rw * 0.45);
          ctx.beginPath(); ctx.moveTo(pa[0], pa[1] - 0.8); ctx.lineTo(pb[0], pb[1] - 0.8); ctx.stroke();
        }
      });
    }

    _drawParticle(ctx, pt, sx, sy, scale) {
      const r = Math.max(2, pt.radius * scale);
      const alpha = clamp(pt.life / pt.maxLife, 0, 1) * pt.baseAlpha;
      if (alpha <= 0.01) return;

      ctx.save();
      if (pt.kind === 'germ_mist') {
        const grad = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r);
        grad.addColorStop(0, `rgba(182, 242, 98, ${alpha * 0.88})`);
        grad.addColorStop(0.55, `rgba(128, 198, 62, ${alpha * 0.52})`);
        grad.addColorStop(1, 'rgba(84, 140, 38, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Subtle spooky microscopic cartoon germ ring inside larger cough clouds!
        if (r > 18 && pt.hasRing) {
          ctx.strokeStyle = `rgba(220, 255, 148, ${alpha * 0.55})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx + r * 0.12, sy - r * 0.08, r * 0.24, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (pt.kind === 'droplet') {
        ctx.fillStyle = `rgba(202, 255, 128, ${alpha})`;
        ctx.strokeStyle = `rgba(38, 66, 18, ${alpha * 0.7})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.8, r * 0.45), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (pt.kind === 'lysol_sparkle') {
        ctx.fillStyle = `rgba(165, 255, 240, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, r * 0.65), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFlashlightAndAtmosphere(ctx, w, h, state, zoneDef, time) {
      // Soft atmospheric flashlight beam halo following cursor
      ctx.save();
      const fx = state.aimX;
      const fy = state.aimY;
      const radius = Math.min(w, h) * 0.34;
      const beam = ctx.createRadialGradient(fx, fy, 12, fx, fy, radius);
      beam.addColorStop(0, 'rgba(255, 238, 185, 0.14)');
      beam.addColorStop(0.5, 'rgba(255, 224, 148, 0.05)');
      beam.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);

      // Subtle floating dust / spore motes caught inside the flashlight cone!
      ctx.fillStyle = 'rgba(255, 244, 200, 0.32)';
      for (let i = 0; i < 14; i++) {
        const mx = (Math.sin(time * 0.45 + i * 2.1) * 0.5 + 0.5) * w;
        const my = (Math.cos(time * 0.35 + i * 1.7) * 0.5 + 0.5) * h;
        const d = Math.hypot(mx - fx, my - fy);
        if (d < radius * 0.9) {
          ctx.beginPath();
          ctx.arc(mx, my, 1.5 + (i % 3) * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Moody retro dark-ride peripheral vignette
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(8, 5, 8, 0.64)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Ultra-subtle vintage scanline / paper texture lines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1);
      }
      ctx.restore();
    }

    _drawReticle(ctx, state, hoveredKid, time) {
      const x = state.aimX;
      const y = state.aimY;
      ctx.save();
      const locked = !!hoveredKid && state.spritzCharges >= 1;
      const r = locked ? 22 + Math.sin(time * 14) * 2.5 : 15;

      ctx.strokeStyle = locked ? 'rgba(130, 255, 232, 0.92)' : 'rgba(242, 224, 168, 0.55)';
      ctx.lineWidth = locked ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Center brass pip
      ctx.fillStyle = locked ? '#9cffed' : 'rgba(255, 236, 175, 0.75)';
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (locked) {
        const label = state.isTouch ? 'TAP KID TO SPRITZ!' : 'CLICK / E: SPRITZ!';
        ctx.font = 'bold 10px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(14, 38, 36, 0.85)';
        ctx.fillRect(x - 64, y + r + 5, 128, 16);
        ctx.fillStyle = '#a8fff0';
        ctx.fillText(label, x, y + r + 16);
      }
      ctx.restore();
    }

    // =========================================================================
    // LIVE SPLIT-LEVEL ARCHITECTURAL CROSS-SECTION MINIMAP!
    // =========================================================================
    drawSplitLevelMinimap(world, state, time) {
      const ctx = this.minimapCtx;
      const w = this.minimapCanvas.width;
      const h = this.minimapCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Blueprint dark teal-slate background
      ctx.fillStyle = 'rgba(14, 21, 28, 0.90)';
      ctx.fillRect(0, 0, w, h);

      // Faint architectural grid
      ctx.strokeStyle = 'rgba(130, 185, 210, 0.11)';
      ctx.lineWidth = 1;
      for (let gx = 10; gx < w; gx += 16) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 10; gy < h; gy += 16) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Draw staggered 1974 split-level roofline silhouette!
      ctx.strokeStyle = 'rgba(232, 206, 146, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, 54); ctx.lineTo(30, 44); ctx.lineTo(68, 44); // Porch + Foyer lower gable
      ctx.lineTo(76, 30); ctx.lineTo(126, 30); // Main Upper Living gable
      ctx.lineTo(138, 8); ctx.lineTo(190, 8); ctx.lineTo(194, 54); // Top Bedroom high split gable!
      ctx.stroke();

      // Draw each split-level room box from ZONES metadata
      for (let i = 0; i < NS.ZONES.length; i++) {
        const z = NS.ZONES[i];
        const r = z.minimapRect;
        const active = (i === state.zoneId);
        ctx.fillStyle = active ? 'rgba(222, 174, 78, 0.34)' : 'rgba(65, 92, 112, 0.25)';
        ctx.strokeStyle = active ? '#ffd87a' : 'rgba(162, 198, 216, 0.48)';
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }

      // Draw diagonal split-level stair marks inside stair zones!
      ctx.strokeStyle = 'rgba(240, 215, 160, 0.55)';
      ctx.lineWidth = 1.2;
      // Shag stairs up 1 (Zone 2)
      ctx.beginPath(); ctx.moveTo(58, 68); ctx.lineTo(76, 44); ctx.stroke();
      // Upper runner stairs up 2 (Zone 4)
      ctx.beginPath(); ctx.moveTo(122, 48); ctx.lineTo(138, 24); ctx.stroke();
      // Steep Express Plunge down (Zone 6)
      ctx.strokeStyle = 'rgba(255, 110, 92, 0.72)';
      ctx.beginPath(); ctx.moveTo(171, 34); ctx.lineTo(171, 86); ctx.stroke();
      // Utility exit steps up (Zone 8)
      ctx.strokeStyle = 'rgba(175, 224, 175, 0.65)';
      ctx.beginPath(); ctx.moveTo(96, 86); ctx.lineTo(58, 72); ctx.stroke();

      // Floor elevation label tags
      ctx.fillStyle = 'rgba(202, 224, 236, 0.78)';
      ctx.font = 'bold 7.5px "Courier New", monospace';
      ctx.fillText('+2 TOP', 142, 24);
      ctx.fillText('+1 MAIN', 80, 46);
      ctx.fillText('0 FOYER', 32, 66);
      ctx.fillText('-1 DEN', 112, 87);

      // Compute cart's current animated position along the cross-section diagram!
      const curZ = NS.ZONES[state.zoneId] || NS.ZONES[0];
      // Estimate progress within current zone
      const prog = state.zoneProgress || 0;
      const r = curZ.minimapRect;
      let dotX = r.x + r.w * lerp(0.15, 0.85, prog);
      let dotY = r.y + r.h * 0.65;
      if (state.zoneId === 2 || state.zoneId === 4) {
        dotY = r.y + r.h * lerp(0.88, 0.18, prog);
      } else if (state.zoneId === 6) {
        dotX = r.x + r.w * 0.5;
        dotY = r.y + r.h * lerp(0.1, 0.9, prog);
      } else if (state.zoneId === 7 || state.zoneId === 8) {
        dotX = r.x + r.w * lerp(0.88, 0.12, prog);
        if (state.zoneId === 8) dotY = r.y + r.h * lerp(0.82, 0.28, prog);
      }

      // Pulsing amber ride-cart locator dot!
      const pulse = 3.5 + Math.sin(time * 9) * 1.4;
      ctx.fillStyle = 'rgba(255, 206, 92, 0.35)';
      ctx.beginPath(); ctx.arc(dotX, dotY, pulse + 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe07d';
      ctx.beginPath(); ctx.arc(dotX, dotY, 3.4, 0, Math.PI * 2); ctx.fill();

      // Tiny glowing green dots if any kids are actively coughing in current zone!
      const anyCough = world.kids.some(k => k.zone === state.zoneId && k.state === 'cough');
      if (anyCough) {
        ctx.fillStyle = `rgba(155, 245, 78, ${0.65 + 0.35 * Math.sin(time * 18)})`;
        ctx.beginPath(); ctx.arc(dotX + 8, dotY - 5, 3, 0, Math.PI * 2); ctx.fill();
      }

      // Bottom title bar on minimap
      ctx.fillStyle = 'rgba(235, 214, 158, 0.92)';
      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.fillText(`SPLIT-LEVEL SECTION • ${curZ.elevationLabel}`, 6, h - 5);
    }
  }

  NS.DioramaRenderer = DioramaRenderer;
})(window.SplitLevelRide);
