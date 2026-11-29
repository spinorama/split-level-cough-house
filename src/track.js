// 422 Sycamore Split-Level — Architectural Blueprint, 3D Track Spline, Props & Coughing Kids Roster
// Authentic 4-tier 1970s American split-level home:
//   Level 0.0 : Front Porch & Mid-Level Foyer (+ Backyard Patio Exit)
//   Level +1.8: Upper Main Living Room & Avocado Kitchen (via 9-step shag half-flight)
//   Level +3.4: Top Bedroom Hallway, Pepto-Pink Bath & Bunk Room (via 8-step half-flight)
//   Level -1.4: Sunken Wood-Paneled Rec Room & Utility Crawlspace (via steep back-stair plunge)

window.SplitLevelRide = window.SplitLevelRide || {};

(function (NS) {
  const ZONES = [
    {
      id: 0,
      code: 'ENTRY • LEVEL 0',
      name: '422 Sycamore Front Porch',
      subtitle: 'Wipe your feet — we\'re all just getting over a little something.',
      ambient: [30, 34, 52],
      fog: [12, 15, 28],
      lampTint: [255, 205, 128],
      speedMul: 0.92,
      elevationLabel: 'GROUND',
      minimapRect: { x: 8, y: 54, w: 22, h: 16 }
    },
    {
      id: 1,
      code: 'MID-LEVEL • LEVEL 0',
      name: 'The Split-Level Foyer',
      subtitle: 'Coat closet ajar • Wrought-iron overlook',
      ambient: [46, 36, 30],
      fog: [18, 13, 12],
      lampTint: [255, 194, 118],
      speedMul: 0.85,
      elevationLabel: 'MID 0m',
      minimapRect: { x: 30, y: 54, w: 28, h: 20 }
    },
    {
      id: 2,
      code: 'HALF-FLIGHT UP • 0m → +1.8m',
      name: 'Burnt-Orange Shag Stairs',
      subtitle: 'Chain lift engaged • Please do not touch the handrail',
      ambient: [52, 36, 26],
      fog: [20, 14, 11],
      lampTint: [255, 186, 108],
      speedMul: 0.74,
      isChainLift: true,
      elevationLabel: 'CLIMB +1',
      minimapRect: { x: 58, y: 38, w: 18, h: 30 }
    },
    {
      id: 3,
      code: 'UPPER MAIN • LEVEL +1',
      name: 'Living Room & Avocado Kitchen',
      subtitle: 'Plastic slipcovers • Open refrigerator draft',
      ambient: [58, 52, 38],
      fog: [22, 21, 16],
      lampTint: [255, 215, 135],
      speedMul: 0.92,
      elevationLabel: 'MAIN +1.8m',
      minimapRect: { x: 76, y: 34, w: 46, h: 22 }
    },
    {
      id: 4,
      code: 'HALF-FLIGHT UP • +1.8m → +3.4m',
      name: 'Upper Hall Runner Stairs',
      subtitle: 'Humidifier vapor detected ahead',
      ambient: [44, 38, 44],
      fog: [18, 14, 20],
      lampTint: [255, 180, 195],
      speedMul: 0.76,
      isChainLift: true,
      elevationLabel: 'CLIMB +2',
      minimapRect: { x: 122, y: 18, w: 16, h: 30 }
    },
    {
      id: 5,
      code: 'TOP SPLIT • LEVEL +2',
      name: 'Pink Bath & Kids\' Bunk Room',
      subtitle: 'Glow-in-the-dark ceiling stars • 101.4°F',
      ambient: [48, 36, 52],
      fog: [19, 13, 24],
      lampTint: [255, 162, 205],
      speedMul: 0.84,
      elevationLabel: 'TOP +3.4m',
      minimapRect: { x: 138, y: 12, w: 48, h: 22 }
    },
    {
      id: 6,
      code: 'EXPRESS DROP • +3.4m → -1.4m',
      name: 'The Back-Stair Plunge',
      subtitle: 'HOLD ONTO YOUR CARDIGAN!',
      ambient: [48, 22, 22],
      fog: [16, 7, 9],
      lampTint: [255, 86, 72],
      speedMul: 1.88,
      isDrop: true,
      elevationLabel: 'PLUNGE!',
      minimapRect: { x: 160, y: 34, w: 22, h: 52 }
    },
    {
      id: 7,
      code: 'SUNKEN DEN • LEVEL -1',
      name: 'Wood-Paneled Rec Room',
      subtitle: 'The Sleepover Choir • CRT Channel 3',
      ambient: [32, 42, 52],
      fog: [10, 16, 22],
      lampTint: [130, 215, 255],
      speedMul: 0.72,
      elevationLabel: 'DEN -1.4m',
      minimapRect: { x: 102, y: 74, w: 58, h: 22 }
    },
    {
      id: 8,
      code: 'UTILITY EXIT • -1.4m → 0m',
      name: 'Furnace Crawlspace & Patio Door',
      subtitle: 'Souvenir Photo Booth straight ahead!',
      ambient: [38, 40, 36],
      fog: [12, 16, 18],
      lampTint: [255, 226, 154],
      speedMul: 0.94,
      elevationLabel: 'EXIT 0m',
      minimapRect: { x: 52, y: 68, w: 50, h: 26 }
    }
  ];

  // Control points: [x, y, z, zoneId, speedOverride(optional)]
  const CONTROL_POINTS = [
    // Zone 0: Front Porch
    [0.0, 0.0, -10.4, 0],
    [0.0, 0.0, -8.0, 0],
    [0.0, 0.0, -5.0, 0],
    [0.0, 0.0, -2.2, 0],
    // Zone 1: Split-Level Foyer
    [0.0, 0.0, 0.2, 1],
    [0.15, 0.0, 2.4, 1],
    [1.15, 0.0, 4.3, 1],
    [1.70, 0.0, 5.6, 1],
    // Zone 2: Shag Stairs Up 1 (0 -> +1.8)
    [1.70, 0.30, 6.6, 2],
    [1.70, 0.90, 8.4, 2],
    [1.70, 1.50, 10.2, 2],
    [1.70, 1.80, 11.3, 2],
    // Zone 3: Upper Living Room & Avocado Kitchen (+1.8)
    [1.90, 1.80, 12.8, 3],
    [2.35, 1.80, 15.0, 3],
    [1.40, 1.80, 17.0, 3],
    [-0.90, 1.80, 17.9, 3],
    [-2.45, 1.80, 19.2, 3],
    [-2.50, 1.80, 20.8, 3],
    // Zone 4: Upper Half-Flight Stairs Up 2 (+1.8 -> +3.4)
    [-2.50, 2.12, 21.8, 4],
    [-2.50, 2.65, 23.4, 4],
    [-2.50, 3.15, 24.9, 4],
    [-2.50, 3.40, 25.9, 4],
    // Zone 5: Top Hall, Pink Bath & Bunk Room (+3.4)
    [-2.45, 3.40, 27.6, 5],
    [-2.15, 3.40, 29.8, 5],
    [-0.70, 3.40, 31.8, 5],
    [1.35, 3.40, 32.3, 5],
    [3.50, 3.40, 32.1, 5],
    [5.10, 3.40, 32.0, 5],
    // Zone 6: Express Back-Stair Plunge (+3.4 -> -1.4)
    [6.45, 3.40, 31.6, 6],
    [6.72, 3.32, 30.1, 6],
    [6.72, 2.55, 28.4, 6],
    [6.72, 1.35, 26.2, 6],
    [6.72, 0.15, 24.0, 6],
    [6.72, -0.95, 22.0, 6],
    [6.72, -1.40, 21.0, 6],
    // Zone 7: Sunken Wood-Paneled Rec Room (-1.4)
    [7.00, -1.40, 19.6, 7],
    [8.05, -1.40, 17.5, 7],
    [8.45, -1.40, 15.0, 7],
    [7.85, -1.40, 12.6, 7],
    [6.85, -1.40, 10.9, 7],
    [6.65, -1.40, 9.6, 7],
    // Zone 8: Utility Crawlspace & Concrete Rise to Backyard Patio (-1.4 -> 0)
    [6.65, -1.40, 7.6, 8],
    [6.65, -1.40, 5.8, 8],
    [6.65, -0.90, 4.4, 8],
    [6.65, -0.35, 3.0, 8],
    [6.65, 0.00, 1.6, 8],
    [6.65, 0.00, -0.6, 8],
    [6.65, 0.00, -3.2, 8]
  ];

  // Catmull-Rom interpolation helper
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  }

  class SplineTrack {
    constructor() {
      this.samples = [];
      this.totalLength = 0;
      this._buildSamples();
    }

    _buildSamples() {
      const pts = CONTROL_POINTS;
      const n = pts.length;
      const subSteps = 18;
      let accumS = 0;
      let prev = null;

      for (let i = 0; i < n - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(n - 1, i + 2)];

        for (let k = 0; k < subSteps; k++) {
          if (i > 0 && k === 0) continue;
          const t = k / subSteps;
          const x = catmullRom(p0[0], p1[0], p2[0], p3[0], t);
          const y = catmullRom(p0[1], p1[1], p2[1], p3[1], t);
          const z = catmullRom(p0[2], p1[2], p2[2], p3[2], t);
          const zone = t < 0.5 ? p1[3] : p2[3];

          if (prev) {
            const dx = x - prev.x;
            const dy = y - prev.y;
            const dz = z - prev.z;
            accumS += Math.hypot(dx, dy, dz);
          }

          const sample = { x, y, z, s: accumS, zone, tx: 0, ty: 0, tz: 1 };
          this.samples.push(sample);
          prev = sample;
        }
      }
      // Final point
      const last = pts[n - 1];
      if (prev) {
        accumS += Math.hypot(last[0] - prev.x, last[1] - prev.y, last[2] - prev.z);
      }
      this.samples.push({ x: last[0], y: last[1], z: last[2], s: accumS, zone: last[3], tx: 0, ty: 0, tz: -1 });
      this.totalLength = accumS;

      // Compute smooth forward tangents
      const m = this.samples.length;
      for (let i = 0; i < m; i++) {
        const a = this.samples[Math.max(0, i - 3)];
        const b = this.samples[Math.min(m - 1, i + 3)];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dz = b.z - a.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        this.samples[i].tx = dx / len;
        this.samples[i].ty = dy / len;
        this.samples[i].tz = dz / len;
      }
    }

    sampleAtS(s) {
      const clamped = Math.max(0, Math.min(this.totalLength, s));
      const arr = this.samples;
      // Binary search
      let lo = 0, hi = arr.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (arr[mid].s <= clamped) lo = mid;
        else hi = mid;
      }
      const a = arr[lo];
      const b = arr[hi];
      const span = b.s - a.s || 1;
      const u = (clamped - a.s) / span;

      const tx = a.tx + (b.tx - a.tx) * u;
      const ty = a.ty + (b.ty - a.ty) * u;
      const tz = a.tz + (b.tz - a.tz) * u;
      const tlen = Math.hypot(tx, ty, tz) || 1;

      return {
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        z: a.z + (b.z - a.z) * u,
        tx: tx / tlen,
        ty: ty / tlen,
        tz: tz / tlen,
        zone: u < 0.5 ? a.zone : b.zone,
        s: clamped
      };
    }

    // Find closest track arc-length S to a 3D world position (for kid trigger setup!)
    findClosestS(wx, wy, wz) {
      let bestS = 0;
      let bestD = Infinity;
      for (let i = 0; i < this.samples.length; i++) {
        const p = this.samples[i];
        const d = (p.x - wx) ** 2 + ((p.y - wy) * 1.4) ** 2 + (p.z - wz) ** 2;
        if (d < bestD) {
          bestD = d;
          bestS = p.s;
        }
      }
      return bestS;
    }
  }

  // =========================================================================
  // ARCHITECTURAL GEOMETRY BUILDER (3D Quads for Walls, Floors, Stairs, Trim)
  // =========================================================================
  function makeQuad(zone, pts, style, baseColor, extra = {}) {
    // Compute center & approximate normal for shading / sorting
    const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) * 0.25;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
    const cz = (pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) * 0.25;
    return {
      zone,
      pts,
      style,
      color: baseColor,
      cx, cy, cz,
      layer: extra.layer || 0, // 0=shell(walls/floors/ceil), 1=stairs/trim/railings, 2=decals/portraits
      accent: extra.accent || null,
      emissive: extra.emissive || false,
      noOutline: extra.noOutline || false,
      subdiv: extra.subdiv || 0
    };
  }

  // Subdivide large walls/floors into smaller quads so painter's algorithm sorting & lighting stay super accurate!
  function addSubdividedQuad(list, zone, p0, p1, p2, p3, segU, segV, style, color, extra = {}) {
    for (let u = 0; u < segU; u++) {
      const u0 = u / segU;
      const u1 = (u + 1) / segU;
      for (let v = 0; v < segV; v++) {
        const v0 = v / segV;
        const v1 = (v + 1) / segV;

        const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        const bilerp = (su, sv) => {
          const top = lerpPt(p0, p1, su);
          const bot = lerpPt(p3, p2, su);
          return lerpPt(top, bot, sv);
        };

        const q0 = bilerp(u0, v0);
        const q1 = bilerp(u1, v0);
        const q2 = bilerp(u1, v1);
        const q3 = bilerp(u0, v1);

        // Checkerboard alternation support!
        let cellColor = color;
        if (style === 'checker') {
          cellColor = ((u + v) % 2 === 0) ? color : (extra.accent || '#2d2824');
        } else if (style === 'wood_panel') {
          // Subtle alternating faux-walnut plank tone
          const shift = ((u * 7 + v * 3) % 3) - 1;
          cellColor = shift === 0 ? color : (shift > 0 ? (extra.accent || color) : color);
        }

        list.push(makeQuad(zone, [q0, q1, q2, q3], style, cellColor, extra));
      }
    }
  }

  // Helper to create a wall along X (at fixed Z) with optional doorway cutout [cutX1, cutX2, cutYTop]
  function addWallZ(list, zone, x1, x2, y1, y2, z, style, color, extra = {}, opening = null) {
    if (!opening) {
      const segs = Math.max(2, Math.round(Math.abs(x2 - x1) / 1.8));
      addSubdividedQuad(list, zone, [x1, y2, z], [x2, y2, z], [x2, y1, z], [x1, y1, z], segs, 1, style, color, extra);
      return;
    }
    const [ox1, ox2, oyTop] = opening;
    if (ox1 > x1 + 0.05) {
      const sL = Math.max(1, Math.round((ox1 - x1) / 1.8));
      addSubdividedQuad(list, zone, [x1, y2, z], [ox1, y2, z], [ox1, y1, z], [x1, y1, z], sL, 1, style, color, extra);
    }
    if (ox2 < x2 - 0.05) {
      const sR = Math.max(1, Math.round((x2 - ox2) / 1.8));
      addSubdividedQuad(list, zone, [ox2, y2, z], [x2, y2, z], [x2, y1, z], [ox2, y1, z], sR, 1, style, color, extra);
    }
    if (oyTop < y2 - 0.05) {
      addSubdividedQuad(list, zone, [ox1, y2, z], [ox2, y2, z], [ox2, oyTop, z], [ox1, oyTop, z], 1, 1, style, color, extra);
    }
    // Wood doorway casing trim!
    const trim = '#3b2416';
    const tw = 0.11;
    list.push(makeQuad(zone, [[ox1 - tw, oyTop, z], [ox1, oyTop, z], [ox1, y1, z], [ox1 - tw, y1, z]], 'solid', trim, { layer: 1 }));
    list.push(makeQuad(zone, [[ox2, oyTop, z], [ox2 + tw, oyTop, z], [ox2 + tw, y1, z], [ox2, y1, z]], 'solid', trim, { layer: 1 }));
    list.push(makeQuad(zone, [[ox1 - tw, oyTop + tw, z], [ox2 + tw, oyTop + tw, z], [ox2 + tw, oyTop, z], [ox1 - tw, oyTop, z]], 'solid', trim, { layer: 1 }));
  }

  // Helper to create a wall along Z (at fixed X) with optional doorway cutout [cutZ1, cutZ2, cutYTop]
  function addWallX(list, zone, z1, z2, y1, y2, x, style, color, extra = {}, opening = null) {
    if (!opening) {
      const segs = Math.max(2, Math.round(Math.abs(z2 - z1) / 1.8));
      addSubdividedQuad(list, zone, [x, y2, z1], [x, y2, z2], [x, y1, z2], [x, y1, z1], segs, 1, style, color, extra);
      return;
    }
    const [oz1, oz2, oyTop] = opening;
    if (oz1 > z1 + 0.05) {
      const s1 = Math.max(1, Math.round((oz1 - z1) / 1.8));
      addSubdividedQuad(list, zone, [x, y2, z1], [x, y2, oz1], [x, y1, oz1], [x, y1, z1], s1, 1, style, color, extra);
    }
    if (oz2 < z2 - 0.05) {
      const s2 = Math.max(1, Math.round((z2 - oz2) / 1.8));
      addSubdividedQuad(list, zone, [x, y2, oz2], [x, y2, z2], [x, y1, z2], [x, y1, oz2], s2, 1, style, color, extra);
    }
    if (oyTop < y2 - 0.05) {
      addSubdividedQuad(list, zone, [x, y2, oz1], [x, y2, oz2], [x, oyTop, oz2], [x, oyTop, oz1], 1, 1, style, color, extra);
    }
    const trim = '#3b2416';
    const tw = 0.11;
    list.push(makeQuad(zone, [[x, oyTop, oz1 - tw], [x, oyTop, oz1], [x, y1, oz1], [x, y1, oz1 - tw]], 'solid', trim, { layer: 1 }));
    list.push(makeQuad(zone, [[x, oyTop, oz2], [x, oyTop, oz2 + tw], [x, y1, oz2 + tw], [x, y1, oz2]], 'solid', trim, { layer: 1 }));
    list.push(makeQuad(zone, [[x, oyTop + tw, oz1 - tw], [x, oyTop + tw, oz2 + tw], [x, oyTop, oz2 + tw], [x, oyTop, oz1 - tw]], 'solid', trim, { layer: 1 }));
  }

  // Classic 1970s split-level black wrought-iron balustrade with vertical spindles + oak handrail
  function addWroughtIronRailing(list, zone, pStart, pEnd, height = 0.92, spindles = 7) {
    const [x1, y1, z1] = pStart;
    const [x2, y2, z2] = pEnd;
    // Top oak handrail
    list.push(makeQuad(zone, [
      [x1, y1 + height + 0.05, z1],
      [x2, y2 + height + 0.05, z2],
      [x2, y2 + height - 0.04, z2],
      [x1, y1 + height - 0.04, z1]
    ], 'solid', '#5b361e', { layer: 1 }));
    // Bottom iron bar
    list.push(makeQuad(zone, [
      [x1, y1 + 0.12, z1],
      [x2, y2 + 0.12, z2],
      [x2, y2 + 0.07, z2],
      [x1, y1 + 0.07, z1]
    ], 'solid', '#19191d', { layer: 1 }));

    // Spindles
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const ux = (dx / len) * 0.025;
    const uz = (dz / len) * 0.025;
    for (let i = 0; i <= spindles; i++) {
      const t = i / spindles;
      const sx = x1 + dx * t;
      const sy = y1 + dy * t;
      const sz = z1 + dz * t;
      list.push(makeQuad(zone, [
        [sx - ux, sy + height, sz - uz],
        [sx + ux, sy + height, sz + uz],
        [sx + ux, sy, sz + uz],
        [sx - ux, sy, sz - uz]
      ], 'solid', '#18181c', { layer: 1 }));
    }
  }

  // Staircase steps generator along Z
  function addStairStepsZ(list, zone, x1, x2, yStart, yEnd, zStart, zEnd, count, treadColor, riserColor) {
    const dy = (yEnd - yStart) / count;
    const dz = (zEnd - zStart) / count;
    for (let i = 0; i < count; i++) {
      const ya = yStart + dy * i;
      const yb = yStart + dy * (i + 1);
      const za = zStart + dz * i;
      const zb = zStart + dz * (i + 1);
      const yTop = Math.max(ya, yb);
      const yBot = Math.min(ya, yb);
      // Riser face
      const zRiser = dy > 0 ? za : zb;
      list.push(makeQuad(zone, [
        [x1, yTop, zRiser], [x2, yTop, zRiser], [x2, yBot, zRiser], [x1, yBot, zRiser]
      ], 'solid', riserColor, { layer: 1 }));
      // Tread surface
      list.push(makeQuad(zone, [
        [x1, yTop, za], [x2, yTop, za], [x2, yTop, zb], [x1, yTop, zb]
      ], 'shag', treadColor, { layer: 1 }));
    }
  }

  function buildArchitecture() {
    const quads = [];

    // -----------------------------------------------------------------------
    // ZONE 0: TWILIGHT FRONT PORCH & SUBURBAN ENTRY (Y = 0.0)
    // -----------------------------------------------------------------------
    // Concrete front walkway & lawn flanks
    addSubdividedQuad(quads, 0, [-1.4, 0, -11.5], [1.4, 0, -11.5], [1.4, 0, -2.0], [-1.4, 0, -2.0], 2, 5, 'concrete', '#585852');
    addSubdividedQuad(quads, 0, [-6.5, -0.02, -11.5], [-1.4, -0.02, -11.5], [-1.4, -0.02, -2.0], [-6.5, -0.02, -2.0], 2, 4, 'grass', '#1c2b22');
    addSubdividedQuad(quads, 0, [1.4, -0.02, -11.5], [6.5, -0.02, -11.5], [6.5, -0.02, -2.0], [1.4, -0.02, -2.0], 2, 4, 'grass', '#1c2b22');

    // Welcome mat right before front door
    quads.push(makeQuad(0, [[-0.95, 0.02, -3.5], [0.95, 0.02, -3.5], [0.95, 0.02, -2.35], [-0.95, 0.02, -2.35]], 'solid', '#7a5230', { layer: 1 }));

    // Split-level exterior facade at Z = -2.0 (classic 1974 yellow-tan aluminum siding + lower brick!)
    addWallZ(quads, 0, -5.5, 5.5, 0.0, 4.8, -2.02, 'siding', '#6d6752', { accent: '#5c5644' }, [-1.15, 1.15, 2.38]);
    // Split-level porch overhang roof
    addSubdividedQuad(quads, 0, [-3.6, 2.85, -4.6], [3.6, 2.85, -4.6], [3.6, 3.05, -2.0], [-3.6, 3.05, -2.0], 3, 2, 'solid', '#2b2520');
    // Porch columns
    quads.push(makeQuad(0, [[-2.7, 2.88, -4.4], [-2.52, 2.88, -4.4], [-2.52, 0, -4.4], [-2.7, 0, -4.4]], 'solid', '#d6cdb8', { layer: 1 }));
    quads.push(makeQuad(0, [[2.52, 2.88, -4.4], [2.7, 2.88, -4.4], [2.7, 0, -4.4], [2.52, 0, -4.4]], 'solid', '#d6cdb8', { layer: 1 }));
    // Glowing porch window on left (where Parka Kid fogs the glass!)
    quads.push(makeQuad(0, [[-3.3, 2.15, -2.05], [-1.55, 2.15, -2.05], [-1.55, 0.9, -2.05], [-3.3, 0.9, -2.05]], 'window_glow', '#9ea972', { layer: 1, emissive: true }));
    // Glowing brass porch lantern above door
    quads.push(makeQuad(0, [[-0.22, 2.72, -2.1], [0.22, 2.72, -2.1], [0.18, 2.44, -2.1], [-0.18, 2.44, -2.1]], 'lamp', '#ffe49e', { layer: 2, emissive: true }));
    // Half-open storm door ajar on right
    quads.push(makeQuad(0, [[1.15, 2.35, -2.0], [1.95, 2.35, -2.9], [1.95, 0.0, -2.9], [1.15, 0.0, -2.0]], 'solid', '#3d281c', { layer: 1 }));

    // -----------------------------------------------------------------------
    // ZONE 1: MID-LEVEL SPLIT FOYER (Y = 0.0, X ∈ [-3.5, 3.5], Z ∈ [-2.0, 5.6])
    // -----------------------------------------------------------------------
    // Checkerboard linoleum foyer floor!
    addSubdividedQuad(quads, 1, [-3.5, 0, -2.0], [3.5, 0, -2.0], [3.5, 0, 5.6], [-3.5, 0, 5.6], 7, 7, 'checker', '#c4b08b', { accent: '#3c3026' });
    // High foyer popcorn ceiling (Y = 4.5 so split-level overlook shines!)
    addSubdividedQuad(quads, 1, [-3.5, 4.5, -2.0], [3.5, 4.5, -2.0], [3.5, 4.5, 5.6], [-3.5, 4.5, 5.6], 3, 4, 'popcorn', '#756858');
    // Left wall (wood paneling + coat closet dark recess)
    addWallX(quads, 1, -2.0, 5.6, 0, 4.5, -3.5, 'wood_panel', '#573724', { accent: '#482d1d' }, [0.9, 2.6, 2.3]);
    // Dark interior back of coat closet
    quads.push(makeQuad(1, [[-4.3, 2.3, 0.9], [-4.3, 2.3, 2.6], [-4.3, 0, 2.6], [-4.3, 0, 0.9]], 'solid', '#140e0c', { layer: 0 }));
    // Swung-open louvered closet door
    quads.push(makeQuad(1, [[-3.5, 2.28, 0.9], [-2.55, 2.28, 0.25], [-2.55, 0, 0.25], [-3.5, 0, 0.9]], 'wood_panel', '#6d472e', { layer: 1 }));
    // Right wall (warm vintage wallpaper)
    addWallX(quads, 1, -2.0, 5.6, 0, 4.5, 3.5, 'wallpaper_gold', '#877045', { accent: '#6d5731' });
    // Front wall (looking back)
    addWallZ(quads, 1, -3.5, 3.5, 0, 4.5, -2.0, 'wood_panel', '#573724', { accent: '#482d1d' }, [-1.15, 1.15, 2.38]);
    // Iconic Split-Level Overlook Pony Wall on Left side of Z = 5.6 (below Upper Living Room at Y=1.8!)
    addWallZ(quads, 1, -3.5, 0.2, 0.0, 1.82, 5.6, 'wood_panel', '#593925', { accent: '#4a2e1d' });
    // Wrought-iron balcony railing atop the split-level divide!
    addWroughtIronRailing(quads, 1, [-3.4, 1.82, 5.6], [0.2, 1.82, 5.6], 0.92, 9);
    // Warm foyer hanging brass globe light
    quads.push(makeQuad(1, [[-0.25, 3.65, 2.0], [0.25, 3.65, 2.0], [0.25, 3.25, 2.0], [-0.25, 3.25, 2.0]], 'lamp', '#ffdc96', { layer: 2, emissive: true }));

    // -----------------------------------------------------------------------
    // ZONE 2: HALF-FLIGHT UP — BURNT-ORANGE SHAG STAIRS (Y: 0 -> +1.8)
    // -----------------------------------------------------------------------
    addStairStepsZ(quads, 2, 0.2, 3.2, 0.0, 1.8, 5.6, 11.2, 9, '#b85c27', '#7a3c19');
    // Right wood-paneled stair wall (with crooked portraits!)
    addWallX(quads, 2, 5.6, 11.2, 0.0, 4.6, 3.2, 'wood_panel', '#5c3923', { accent: '#4a2c1b' });
    // Sloped stair ceiling
    addSubdividedQuad(quads, 2, [0.2, 4.5, 5.6], [3.2, 4.5, 5.6], [3.2, 4.55, 11.2], [0.2, 4.55, 11.2], 2, 3, 'popcorn', '#786b5c');
    // Wrought-iron stair banister climbing the left edge overlooking the foyer!
    addWroughtIronRailing(quads, 2, [0.22, 0.0, 5.6], [0.22, 1.8, 11.2], 0.94, 11);
    // Lower skirt under left railing
    quads.push(makeQuad(2, [[0.2, 0.0, 5.6], [0.2, 1.8, 11.2], [0.2, 0.0, 11.2], [0.2, 0.0, 5.6]], 'wood_panel', '#4c2e1c', { layer: 1 }));

    // -----------------------------------------------------------------------
    // ZONE 3: UPPER LIVING ROOM & AVOCADO KITCHEN (Y = +1.8, X ∈ [-4.8, 4.2], Z ∈ [11.2, 20.8])
    // -----------------------------------------------------------------------
    // Olive-green 1974 shag carpet (Living Room half) + Harvest-gold linoleum (Kitchen side right)
    addSubdividedQuad(quads, 3, [-4.8, 1.8, 11.2], [1.4, 1.8, 11.2], [1.4, 1.8, 20.8], [-4.8, 1.8, 20.8], 4, 5, 'shag', '#566435');
    addSubdividedQuad(quads, 3, [1.4, 1.8, 11.2], [4.2, 1.8, 11.2], [4.2, 1.8, 20.8], [1.4, 1.8, 20.8], 3, 5, 'checker', '#c6a75b', { accent: '#997c3d' });
    // Popcorn ceiling (Y = 4.55)
    addSubdividedQuad(quads, 3, [-4.8, 4.55, 11.2], [4.2, 4.55, 11.2], [4.2, 4.55, 20.8], [-4.8, 4.55, 20.8], 4, 5, 'popcorn', '#857867');
    // Right wall: Avocado Kitchen faux-brick backsplash & harvest-gold upper cabinets
    addWallX(quads, 3, 11.2, 20.8, 1.8, 4.55, 4.2, 'faux_brick', '#8c533c', { accent: '#6d3e2c' });
    // Kitchen counter block along right wall
    quads.push(makeQuad(3, [[3.45, 2.72, 11.6], [3.45, 2.72, 14.3], [3.45, 1.8, 14.3], [3.45, 1.8, 11.6]], 'solid', '#5d6b38', { layer: 1 }));
    quads.push(makeQuad(3, [[3.45, 2.72, 11.6], [4.2, 2.72, 11.6], [4.2, 2.72, 14.3], [3.45, 2.72, 14.3]], 'solid', '#d6a647', { layer: 1 }));
    // Glowing cold white floor spill in front of the open avocado fridge!
    quads.push(makeQuad(3, [[2.5, 1.82, 14.4], [4.1, 1.82, 14.4], [4.1, 1.82, 16.4], [2.5, 1.82, 16.4]], 'window_glow', '#d6f0ff', { layer: 1, emissive: true, noOutline: true }));

    // Left wall: Floral 1970s harvest-gold living room wallpaper + giant moonlit picture window!
    addWallX(quads, 3, 11.2, 20.8, 1.8, 4.55, -4.8, 'wallpaper_gold', '#967c48', { accent: '#796234' });
    // Moonlit suburban picture window with horizontal Venetian blinds on left wall
    quads.push(makeQuad(3, [[-4.76, 3.9, 13.4], [-4.76, 3.9, 17.6], [-4.76, 2.55, 17.6], [-4.76, 2.55, 13.4]], 'blinds_window', '#2c415a', { layer: 1, emissive: true }));

    // Front wall (Z = 11.2): open on right [0.2, 3.2] for stairs, open balcony overlook on left [-4.8, 0.2]!
    addWroughtIronRailing(quads, 3, [-4.7, 1.8, 11.2], [0.2, 1.8, 11.2], 0.92, 10);
    // Back wall (Z = 20.8): doorway on left [-4.0, -1.0] going up to Top Bedroom Split!
    addWallZ(quads, 3, -4.8, 4.2, 1.8, 4.55, 20.8, 'wallpaper_gold', '#8f7543', { accent: '#755e33' }, [-4.0, -1.0, 4.35]);

    // -----------------------------------------------------------------------
    // ZONE 4: SECOND HALF-FLIGHT UP — RUNNER STAIRS (+1.8 -> +3.4)
    // -----------------------------------------------------------------------
    addStairStepsZ(quads, 4, -4.0, -1.0, 1.8, 3.4, 20.8, 25.8, 8, '#7c3f49', '#573c32');
    addWallX(quads, 4, 20.8, 25.8, 1.8, 6.0, -4.0, 'wood_panel', '#523426', { accent: '#42281c' });
    addWallX(quads, 4, 20.8, 25.8, 1.8, 6.0, -1.0, 'wallpaper_gold', '#7a6544', { accent: '#645136' });
    addSubdividedQuad(quads, 4, [-4.0, 4.55, 20.8], [-1.0, 4.55, 20.8], [-1.0, 6.0, 25.8], [-4.0, 6.0, 25.8], 2, 3, 'popcorn', '#706368');
    // Handrail mounted on right stair wall
    quads.push(makeQuad(4, [[-1.08, 2.75, 20.9], [-1.08, 4.35, 25.7], [-1.08, 4.25, 25.7], [-1.08, 2.65, 20.9]], 'solid', '#3e2316', { layer: 1 }));

    // -----------------------------------------------------------------------
    // ZONE 5: TOP BEDROOM HALL, PEPTO-PINK BATHROOM & BUNK ROOM (Y = +3.4)
    // X ∈ [-5.2, 4.8], Z ∈ [25.8, 35.6], YCeil = 6.0
    // -----------------------------------------------------------------------
    // Hallway / Bunk room muted teal-gray carpet
    addSubdividedQuad(quads, 5, [-5.2, 3.4, 25.8], [4.8, 3.4, 25.8], [4.8, 3.4, 35.6], [-5.2, 3.4, 35.6], 5, 5, 'shag', '#415159');
    // Ceiling with glowing phosphorescent night stars!
    addSubdividedQuad(quads, 5, [-5.2, 6.0, 25.8], [4.8, 6.0, 25.8], [4.8, 6.0, 35.6], [-5.2, 6.0, 35.6], 4, 4, 'star_ceiling', '#23283c');
    // Left wall: Pepto-Pink Bathroom tiled alcove!
    addWallX(quads, 5, 25.8, 35.6, 3.4, 6.0, -5.2, 'pink_tile', '#bd788a', { accent: '#9e5d6f' }, [27.4, 29.8, 5.6]);
    // Steaming pink bathroom interior recess!
    quads.push(makeQuad(5, [[-6.5, 5.6, 27.4], [-6.5, 5.6, 29.8], [-6.5, 3.4, 29.8], [-6.5, 3.4, 27.4]], 'pink_tile', '#d4879c', { layer: 0, emissive: true }));
    quads.push(makeQuad(5, [[-6.5, 3.42, 27.4], [-5.2, 3.42, 27.4], [-5.2, 3.42, 29.8], [-6.5, 3.42, 29.8]], 'checker', '#e6b8c4', { accent: '#c98899', layer: 0 }));
    // Glowing pink floor light spilling out of bathroom
    quads.push(makeQuad(5, [[-5.15, 3.42, 27.5], [-3.2, 3.42, 27.5], [-3.2, 3.42, 29.7], [-5.15, 3.42, 29.7]], 'window_glow', '#ffa8c8', { layer: 1, emissive: true, noOutline: true }));

    // Back wall (Z = 35.6): Kids' bedroom faded blue-striped wallpaper
    addWallZ(quads, 5, -5.2, 4.8, 3.4, 6.0, 35.6, 'wallpaper_kids', '#4f6473', { accent: '#3e5160' });
    // Front wall (Z = 25.8): open for stairs [-4.0, -1.0]
    addWallZ(quads, 5, -5.2, 4.8, 3.4, 6.0, 25.8, 'wallpaper_kids', '#4b5f6e', { accent: '#3b4e5c' }, [-4.0, -1.0, 5.9]);
    // Right wall (X = 4.8): Open doorway to Express Back-Stair Plunge [30.2, 33.8]!
    addWallX(quads, 5, 25.8, 35.6, 3.4, 6.0, 4.8, 'wallpaper_kids', '#495d6b', { accent: '#394b59' }, [30.2, 33.8, 5.7]);
    // Glowing red EXIT / BACK STAIRS sign above doorway at X=4.8
    quads.push(makeQuad(5, [[4.76, 5.92, 31.4], [4.76, 5.92, 32.6], [4.76, 5.72, 32.6], [4.76, 5.72, 31.4]], 'lamp', '#ff4c3d', { layer: 2, emissive: true }));

    // -----------------------------------------------------------------------
    // ZONE 6: THE EXPRESS BACK-STAIR PLUNGE (+3.4 -> -1.4, X ∈ [4.8, 8.6], Z ∈ [21.0, 33.8])
    // -----------------------------------------------------------------------
    // Upper landing platform (Z ∈ [30.0, 33.8], Y = 3.4)
    addSubdividedQuad(quads, 6, [4.8, 3.4, 30.0], [8.6, 3.4, 30.0], [8.6, 3.4, 33.8], [4.8, 3.4, 33.8], 2, 2, 'wood_panel', '#4a2f20');
    // 16 steep descending wooden stairs from Z=30.0 (Y=3.4) down to Z=21.2 (Y=-1.4)!
    addStairStepsZ(quads, 6, 4.8, 8.6, 3.4, -1.4, 30.0, 21.2, 16, '#4c3224', '#2e1d15');
    // Left wall (X = 4.8) — dark enclosed wood stairwell with mid-landing linen closet cutout
    addWallX(quads, 6, 21.2, 30.2, -1.4, 6.0, 4.8, 'wood_panel', '#40261b', { accent: '#321c13' }, [24.8, 26.4, 3.1]);
    // Right wall (X = 8.6)
    addWallX(quads, 6, 21.2, 33.8, -1.4, 6.0, 8.6, 'wood_panel', '#45291d', { accent: '#351e15' });
    // Back wall behind landing (Z = 33.8)
    addWallZ(quads, 6, 4.8, 8.6, 3.4, 6.0, 33.8, 'wood_panel', '#45291d', { accent: '#351e15' });
    // Sloping ceiling plunging overhead!
    addSubdividedQuad(quads, 6, [4.8, 6.0, 33.8], [8.6, 6.0, 33.8], [8.6, 6.0, 30.0], [4.8, 6.0, 30.0], 2, 2, 'solid', '#241815');
    addSubdividedQuad(quads, 6, [4.8, 6.0, 30.0], [8.6, 6.0, 30.0], [8.6, 1.5, 21.2], [4.8, 1.5, 21.2], 2, 5, 'solid', '#261816');
    // Crimson bare stairwell alarm bulbs
    quads.push(makeQuad(6, [[6.5, 4.5, 28.0], [6.9, 4.5, 28.0], [6.9, 4.15, 28.0], [6.5, 4.15, 28.0]], 'lamp', '#ff4938', { layer: 2, emissive: true }));
    quads.push(makeQuad(6, [[6.5, 2.3, 24.0], [6.9, 2.3, 24.0], [6.9, 1.95, 24.0], [6.5, 1.95, 24.0]], 'lamp', '#ff4938', { layer: 2, emissive: true }));

    // -----------------------------------------------------------------------
    // ZONE 7: THE SUNKEN WOOD-PANELED REC ROOM / DEN (Y = -1.4)
    // X ∈ [4.2, 11.8], Z ∈ [9.6, 21.2], YCeil = 1.48
    // -----------------------------------------------------------------------
    // Dark tweed basement indoor-outdoor carpet
    addSubdividedQuad(quads, 7, [4.2, -1.4, 9.6], [11.8, -1.4, 9.6], [11.8, -1.4, 21.2], [4.2, -1.4, 21.2], 4, 6, 'shag', '#3b3c32');
    // Water-stained 1970s acoustic drop-ceiling tile grid!
    addSubdividedQuad(quads, 7, [4.2, 1.48, 9.6], [11.8, 1.48, 9.6], [11.8, 1.48, 21.2], [4.2, 1.48, 21.2], 5, 6, 'acoustic_ceiling', '#8e8878', { accent: '#6d6452' });
    // Glowing recessed fluorescent ceiling panel
    quads.push(makeQuad(7, [[6.8, 1.46, 14.0], [8.8, 1.46, 14.0], [8.8, 1.46, 15.2], [6.8, 1.46, 15.2]], 'lamp', '#c8f0ff', { layer: 1, emissive: true }));
    // Left wall (X = 4.2): Classic dark walnut faux-wood paneling!
    addWallX(quads, 7, 9.6, 21.2, -1.4, 1.48, 4.2, 'wood_panel', '#472c1c', { accent: '#362013' });
    // Right wall (X = 11.8): Lower painted cinderblock + upper wood paneling + high narrow basement hopper windows!
    addWallX(quads, 7, 9.6, 21.2, -1.4, -0.1, 11.8, 'cinderblock', '#5d615c', { accent: '#484b47' });
    addWallX(quads, 7, 9.6, 21.2, -0.1, 1.48, 11.8, 'wood_panel', '#4b2f1f', { accent: '#3a2316' });
    // Two high narrow moonlit split-level basement windows!
    quads.push(makeQuad(7, [[11.75, 1.32, 17.8], [11.75, 1.32, 19.6], [11.75, 0.72, 19.6], [11.75, 0.72, 17.8]], 'blinds_window', '#243a4d', { layer: 1, emissive: true }));
    quads.push(makeQuad(7, [[11.75, 1.32, 11.6], [11.75, 1.32, 13.4], [11.75, 0.72, 13.4], [11.75, 0.72, 11.6]], 'blinds_window', '#243a4d', { layer: 1, emissive: true }));
    // Back wall (Z = 21.2): open from Express Plunge [4.8, 8.6]
    addWallZ(quads, 7, 4.2, 11.8, -1.4, 1.48, 21.2, 'wood_panel', '#472c1c', { accent: '#362013' }, [4.8, 8.6, 1.44]);
    // Front wall (Z = 9.6): doorway to Utility Crawlspace [5.2, 8.2]!
    addWallZ(quads, 7, 4.2, 11.8, -1.4, 1.48, 9.6, 'wood_panel', '#472c1c', { accent: '#362013' }, [5.2, 8.2, 1.25]);
    // Eerie cyan-white CRT TV glow puddle on the rec-room floor!
    quads.push(makeQuad(7, [[4.6, -1.38, 12.6], [8.2, -1.38, 12.6], [8.2, -1.38, 17.0], [4.6, -1.38, 17.0]], 'window_glow', '#7ad9ff', { layer: 1, emissive: true, noOutline: true }));

    // -----------------------------------------------------------------------
    // ZONE 8: UTILITY CRAWLSPACE, CONCRETE STEPS UP & MOONLIT PATIO EXIT
    // X ∈ [4.6, 9.0], Z ∈ [-4.5, 9.6], Y: -1.4 -> 0.0
    // -----------------------------------------------------------------------
    // Concrete utility floor (Z ∈ [5.4, 9.6], Y = -1.4)
    addSubdividedQuad(quads, 8, [4.6, -1.4, 5.4], [9.0, -1.4, 5.4], [9.0, -1.4, 9.6], [4.6, -1.4, 9.6], 3, 3, 'concrete', '#555853');
    // 6 split-level concrete rise steps from Z=5.4 (Y=-1.4) up to Z=1.8 (Y=0.0)!
    addStairStepsZ(quads, 8, 4.6, 9.0, -1.4, 0.0, 5.4, 1.8, 6, '#62655e', '#464943');
    // Backyard concrete patio outside sliding glass door (Z ∈ [-5.0, 1.8], Y = 0.0)
    addSubdividedQuad(quads, 8, [3.2, 0.0, -5.0], [10.5, 0.0, -5.0], [10.5, 0.0, 1.8], [3.2, 0.0, 1.8], 4, 4, 'concrete', '#49524c');
    // Utility cinderblock walls (Z ∈ [1.2, 9.6])
    addWallX(quads, 8, 1.2, 9.6, -1.4, 2.6, 4.6, 'cinderblock', '#60635d', { accent: '#4b4e49' });
    addWallX(quads, 8, 1.2, 9.6, -1.4, 2.6, 9.0, 'cinderblock', '#60635d', { accent: '#4b4e49' });
    // Exposed rafters & galvanized HVAC duct ceiling!
    addSubdividedQuad(quads, 8, [4.6, 2.55, 1.2], [9.0, 2.55, 1.2], [9.0, 2.55, 9.6], [4.6, 2.55, 9.6], 2, 4, 'solid', '#332e2a');
    // Galvanized HVAC duct running overhead!
    quads.push(makeQuad(8, [[5.9, 2.18, 9.4], [7.4, 2.18, 9.4], [7.4, 2.18, 2.2], [5.9, 2.18, 2.2]], 'solid', '#8e9699', { layer: 1 }));
    // Sliding glass aluminum patio door frame at Z = 1.2 (wide open!)
    addWallZ(quads, 8, 4.6, 9.0, 0.0, 2.6, 1.2, 'siding', '#69624f', { accent: '#585141' }, [5.3, 8.1, 2.25]);
    // Aluminum glass slider pane slid open on right
    quads.push(makeQuad(8, [[7.95, 2.22, 1.15], [8.85, 2.22, 1.15], [8.85, 0.0, 1.15], [7.95, 0.0, 1.15]], 'window_glow', '#769cb5', { layer: 1 }));
    // Moonlit backyard wooden privacy fence behind exit
    addWallZ(quads, 8, 2.5, 11.2, 0.0, 2.1, -4.8, 'wood_panel', '#383029', { accent: '#2c251f' });
    // Glowing vintage attraction arch: "WASH YOUR HANDS • PHOTO BOOTH"
    quads.push(makeQuad(8, [[5.1, 2.45, -1.8], [8.2, 2.45, -1.8], [8.2, 1.95, -1.8], [5.1, 1.95, -1.8]], 'lamp', '#ffe494', { layer: 2, emissive: true }));

    return quads;
  }

  // =========================================================================
  // 1970s SUBURBAN SPLIT-LEVEL ILLUSTRATED PROPS (2.5D Sprites in World Space)
  // =========================================================================
  function buildProps() {
    return [
      // Zone 0: Front yard pine silhouettes & porch bug zapper
      { id: 'pine_l', zone: 0, type: 'pine_tree', pos: [-4.2, 0, -6.2], scale: 2.3 },
      { id: 'pine_r', zone: 0, type: 'pine_tree', pos: [4.0, 0, -5.8], scale: 2.1 },
      { id: 'bug_zapper', zone: 0, type: 'bug_zapper', pos: [2.1, 2.1, -3.9], scale: 0.55 },
      { id: 'welcome_sign', zone: 0, type: 'porch_sign', pos: [1.8, 1.1, -2.2], scale: 0.75 },

      // Zone 1: Coat rack & potted dusty fern in split foyer
      { id: 'coat_rack', zone: 1, type: 'coat_rack', pos: [-2.6, 0, -0.6], scale: 1.15 },
      { id: 'fern_foyer', zone: 1, type: 'potted_fern', pos: [2.7, 0, 2.2], scale: 0.9 },

      // Zone 2: Crooked sepia coughing-kid family portraits lining the shag stairs!
      { id: 'portrait_1', zone: 2, type: 'cough_portrait', pos: [3.08, 1.65, 6.8], scale: 0.72, tilt: -0.09 },
      { id: 'portrait_2', zone: 2, type: 'cough_portrait', pos: [3.08, 2.25, 8.6], scale: 0.78, tilt: 0.07 },
      { id: 'portrait_3', zone: 2, type: 'cough_portrait', pos: [3.08, 2.85, 10.3], scale: 0.72, tilt: -0.11 },

      // Zone 3: Avocado Open Fridge, Plastic-Wrapped Floral Sofa, Brass Floor Lamp, Rotary Wall Phone, Spinning Fan
      { id: 'avocado_fridge', zone: 3, type: 'avocado_fridge', pos: [3.75, 1.8, 15.4], scale: 1.55 },
      { id: 'floral_sofa', zone: 3, type: 'floral_sofa', pos: [-0.8, 1.8, 15.2], scale: 1.5 },
      { id: 'floor_lamp', zone: 3, type: 'brass_lamp', pos: [-3.4, 1.8, 14.0], scale: 1.3 },
      { id: 'rotary_phone', zone: 3, type: 'rotary_phone', pos: [-4.45, 3.15, 19.3], scale: 0.65 },
      { id: 'ceiling_fan', zone: 3, type: 'ceiling_fan', pos: [-0.5, 4.3, 15.8], scale: 1.6 },

      // Zone 5: Steaming Bathroom Vanity, Wooden Bunk Bed, Sputtering Elephant Humidifier, Laundry Hamper
      { id: 'bath_mirror', zone: 5, type: 'bath_vanity', pos: [-5.6, 3.4, 28.6], scale: 1.25 },
      { id: 'bunk_bed', zone: 5, type: 'bunk_bed', pos: [1.8, 3.4, 34.1], scale: 1.9 },
      { id: 'humidifier', zone: 5, type: 'humidifier', pos: [-0.9, 3.4, 34.2], scale: 0.85 },
      { id: 'hamper', zone: 5, type: 'hamper', pos: [3.5, 3.4, 30.2], scale: 0.9 },

      // Zone 7: Hero 1970s Wood-Grain Console CRT TV, Olive Corduroy Couch, Tissue Mountain
      { id: 'console_tv', zone: 7, type: 'console_tv', pos: [6.05, -1.4, 13.6], scale: 1.55 },
      { id: 'den_couch', zone: 7, type: 'corduroy_couch', pos: [10.45, -1.4, 15.2], scale: 1.65 },
      { id: 'tissue_pile', zone: 7, type: 'tissue_pile', pos: [6.6, -1.4, 17.0], scale: 0.78 },

      // Zone 8: Rusty Water Heater, Shaking Washing Machine, Swinging Bare Bulb, Photo Booth Camera
      { id: 'water_heater', zone: 8, type: 'water_heater', pos: [5.25, -1.4, 7.6], scale: 1.45 },
      { id: 'washer', zone: 8, type: 'washing_machine', pos: [8.25, -1.4, 6.8], scale: 1.15 },
      { id: 'bare_bulb', zone: 8, type: 'bare_bulb', pos: [6.65, 1.65, 6.6], scale: 0.7 },
      { id: 'photo_cam', zone: 8, type: 'photo_camera', pos: [8.1, 0.0, -1.4], scale: 1.05 }
    ];
  }

  // =========================================================================
  // THE 19 UNCANNY OPEN-MOUTH COUGHING KIDS!
  // =========================================================================
  function buildKids(spline) {
    const rawKids = [
      // ZONE 0: Porch Parka Kid
      {
        id: 'kid_porch', zone: 0, name: 'Toby (Porch Parka)',
        pos: [-1.85, 0.0, -3.3], height: 1.18,
        popType: 'lean_in', triggerDist: 5.5, voice: 'wet_bark',
        caption: '*HCK-KAAUGH!* Welcome!!',
        recoilCaption: 'HEY! My mom sprayed me already!',
        style: { hair: 'parka_hood', shirt: '#395a73', accent: '#c98838', pants: '#2a3340', skin: '#efd0ba', prop: 'popsicle', glasses: false, runnyNose: true }
      },
      // ZONE 1: Closet Burst Kid & Upper Balustrade Leaner
      {
        id: 'kid_closet', zone: 1, name: 'Mikey (Coat Closet)',
        pos: [-2.25, 0.0, 1.75], height: 1.12,
        popType: 'pop_left', triggerDist: 4.8, voice: 'toddler_rapid',
        caption: '*HCK-HCK-KAAUGH!* Found you!',
        recoilCaption: 'EW! That tastes like pine trees!',
        style: { hair: 'bowl', hairColor: '#472a18', shirt: '#c94c38', accent: '#f0cc62', pants: '#3b4f6e', skin: '#f2d3be', prop: 'cracker', glasses: true, runnyNose: true }
      },
      {
        id: 'kid_balustrade', zone: 1, name: 'Chloe (Split-Level Balcony)',
        pos: [-0.95, 1.82, 5.55], height: 1.15,
        popType: 'lean_down', triggerDist: 5.6, voice: 'wheeze_giggle',
        caption: 'Look down here! *HAAA-KCK!*',
        recoilCaption: 'MOM!! They sprayed Lysol upstairs!',
        style: { hair: 'pigtails', hairColor: '#8f4d24', shirt: '#d99838', accent: '#5a3a22', pants: '#4d3b2b', skin: '#f5d8c4', prop: 'bear', glasses: false, runnyNose: true }
      },
      // ZONE 2: The Shag-Stair Landing Twins!
      {
        id: 'kid_twin_a', zone: 2, name: 'Brenda (Upper Landing Twin)',
        pos: [0.85, 1.80, 11.45], height: 1.16,
        popType: 'stare_lean', triggerDist: 5.8, voice: 'twin_stereo',
        caption: 'Mom said it\'s just allergies.',
        recoilCaption: 'We\'re telling Dad!!',
        style: { hair: 'bob', hairColor: '#241b17', shirt: '#496e52', accent: '#e8d8a8', pants: '#362d26', skin: '#ebd0bc', prop: 'none', glasses: true, runnyNose: true }
      },
      {
        id: 'kid_twin_b', zone: 2, name: 'Glenda (Upper Landing Twin)',
        pos: [2.52, 1.80, 11.55], height: 1.16,
        popType: 'stare_lean', triggerDist: 5.8, voice: 'wet_bark',
        caption: '*KAAUGH-HCK!* Come play!',
        recoilCaption: 'MY EYES ARE MINTY!',
        style: { hair: 'bob', hairColor: '#241b17', shirt: '#496e52', accent: '#e8d8a8', pants: '#362d26', skin: '#ebd0bc', prop: 'none', glasses: true, runnyNose: true }
      },
      // ZONE 3: Fridge-Light Kid, Slipcover Sofa Kid, Rotary Phone Kid
      {
        id: 'kid_fridge', zone: 3, name: 'Kevin (Open Avocado Fridge)',
        pos: [3.25, 1.80, 15.3], height: 1.14,
        popType: 'pop_right', triggerDist: 4.8, voice: 'wet_bark',
        caption: '*KAAUGH!* Want some milk?',
        recoilCaption: 'Hey! You got spray in the butter!',
        style: { hair: 'messy', hairColor: '#b37a3a', shirt: '#6f9c54', accent: '#d8e39a', pants: '#465e3a', skin: '#f2dac8', prop: 'milk', glasses: false, runnyNose: true }
      },
      {
        id: 'kid_sofa', zone: 3, name: 'Timmy (Plastic Sofa Ambush)',
        pos: [-0.65, 1.80, 15.6], height: 1.10,
        popType: 'rise_up', triggerDist: 4.9, voice: 'toddler_rapid',
        caption: '*HCK-HCK-HCK!* I licked the remote!',
        recoilCaption: 'NOT THE CITRUS MIST!!',
        style: { hair: 'shaggy', hairColor: '#5e371e', shirt: '#cc7a2b', accent: '#542d14', pants: '#4a3d2b', skin: '#e8c7ae', prop: 'crayon', glasses: false, runnyNose: true }
      },
      {
        id: 'kid_phone', zone: 3, name: 'Susie (Rotary Wall Phone)',
        pos: [-3.85, 1.80, 19.35], height: 1.16,
        popType: 'lean_in', triggerDist: 4.8, voice: 'wheeze_giggle',
        caption: 'It\'s for you! *HUH-KAAUGH!*',
        recoilCaption: 'Rude! I\'m hanging up!',
        style: { hair: 'pigtails', hairColor: '#c99344', shirt: '#bf4f67', accent: '#f5d27a', pants: '#3c4d63', skin: '#f4d6c2', prop: 'phone', glasses: false, runnyNose: true }
      },
      // ZONE 4: Top-of-Stairs Silhouette Kid
      {
        id: 'kid_topstairs', zone: 4, name: 'Danny (Top Hallway)',
        pos: [-2.45, 3.40, 26.2], height: 1.18,
        popType: 'stare_lean', triggerDist: 5.4, voice: 'echo_hollow',
        caption: '*KAAAUGH!* Stay in the hall...',
        recoilCaption: 'ACK! Lemon-fresh!!',
        style: { hair: 'bowl', hairColor: '#362317', shirt: '#5e5682', accent: '#d6c878', pants: '#2d2a3d', skin: '#edd0bd', prop: 'bear', glasses: true, runnyNose: true }
      },
      // ZONE 5: Pink Bathroom Toothbrush Kid, Upside-Down Bunk Kid, Hamper Pop Kid
      {
        id: 'kid_bathroom', zone: 5, name: 'Penny (Pepto-Pink Bath)',
        pos: [-4.35, 3.40, 28.6], height: 1.14,
        popType: 'pop_left', triggerDist: 4.5, voice: 'echo_hollow',
        caption: '*HCK-KAAUGH!* I brushed my tongue!',
        recoilCaption: 'Hey!! I just washed my face!',
        style: { hair: 'messy', hairColor: '#7a3520', shirt: '#e08ca6', accent: '#ffffff', pants: '#cf6f8e', skin: '#f5d8c8', prop: 'toothbrush', glasses: false, runnyNose: true }
      },
      {
        id: 'kid_bunk', zone: 5, name: 'Buster (Upside-Down Top Bunk)',
        pos: [1.55, 5.25, 33.4], height: 1.22,
        popType: 'upside_down', triggerDist: 5.5, voice: 'wet_bark',
        caption: '*HUH-KAAAUGH!* Look no hands!!',
        recoilCaption: 'WHOA! Don\'t spray my bunk!',
        style: { hair: 'shaggy', hairColor: '#472a16', shirt: '#498258', accent: '#a8d968', pants: '#345e3f', skin: '#f0cfba', prop: 'dino', glasses: false, runnyNose: true, upsideDown: true }
      },
      {
        id: 'kid_hamper', zone: 5, name: 'Nicky (Laundry Hamper)',
        pos: [3.45, 3.40, 30.35], height: 1.04,
        popType: 'rise_up', triggerDist: 4.8, voice: 'toddler_rapid',
        caption: '*HCK-HCK!* Wanna see my frog?',
        recoilCaption: 'Pffft!! Smells like grandma\'s sink!',
        style: { hair: 'bowl', hairColor: '#9e682a', shirt: '#d4b44a', accent: '#4a3518', pants: '#3b4a5e', skin: '#f4d4be', prop: 'crayon', glasses: true, runnyNose: true }
      },
      // ZONE 6: Express Plunge Mid-Stair Linen Closet Jump-Cough!
      {
        id: 'kid_plunge', zone: 6, name: 'Gordy (Stairwell Ambush)',
        pos: [5.35, 1.35, 25.7], height: 1.20,
        popType: 'pop_left', triggerDist: 6.2, voice: 'echo_hollow',
        caption: '*KAAAUGH!!* COMING THROUGH!',
        recoilCaption: 'AAAAH! SPICY AIR!',
        style: { hair: 'messy', hairColor: '#261a14', shirt: '#b8392e', accent: '#f2ca52', pants: '#2c2b33', skin: '#ecd0be', prop: 'popsicle', glasses: false, runnyNose: true }
      },
      // ZONE 7: THE SUNKEN DEN SLEEPOVER CHOIR (4 Dino-PJ Kids surrounding the CRT TV!)
      {
        id: 'kid_den_1', zone: 7, name: 'Tyler (Sleepover Choir #1)',
        pos: [6.4, -1.40, 16.5], height: 1.08,
        popType: 'swivel', triggerDist: 5.5, voice: 'sleepover_choir',
        caption: '*HCK-KAAAUGH!* We\'re allowed to stay up!',
        recoilCaption: 'NO fair! It\'s my birthday!',
        style: { hair: 'messy', hairColor: '#54331d', shirt: '#498752', accent: '#9ae063', pants: '#36693d', skin: '#e8d4c8', prop: 'dino', glasses: false, runnyNose: true }
      },
      {
        id: 'kid_den_2', zone: 7, name: 'Heather (Sleepover Choir #2)',
        pos: [6.35, -1.40, 14.9], height: 1.06,
        popType: 'swivel', triggerDist: 5.2, voice: 'toddler_rapid',
        caption: '*HCK-HCK-HCK!* Watch Channel 3!',
        recoilCaption: 'EWWW! PINE-SHIELD!!',
        style: { hair: 'pigtails', hairColor: '#b57b33', shirt: '#735699', accent: '#e8c45f', pants: '#583f78', skin: '#ebd6cc', prop: 'juice', glasses: true, runnyNose: true }
      },
      {
        id: 'kid_den_3', zone: 7, name: 'Cody (Sleepover Choir #3)',
        pos: [6.55, -1.40, 13.2], height: 1.12,
        popType: 'swivel', triggerDist: 5.0, voice: 'wet_bark',
        caption: '*HUH-KAAUGH!* My throat feels fuzzy!',
        recoilCaption: 'MOM!! THE RIDE SPRAYED US!',
        style: { hair: 'bowl', hairColor: '#362115', shirt: '#3a728c', accent: '#7ce0d2', pants: '#2a5366', skin: '#e6cfc2', prop: 'cracker', glasses: false, runnyNose: true }
      },
      {
        id: 'kid_den_4', zone: 7, name: 'Mandy (Corduroy Couch)',
        pos: [10.1, -1.40, 14.4], height: 1.10,
        popType: 'rise_up', triggerDist: 5.0, voice: 'wheeze_giggle',
        caption: '*HAAA-KCK!* Have a gummy worm!',
        recoilCaption: 'My gummy worm is soapy now!',
        style: { hair: 'bob', hairColor: '#69341d', shirt: '#c95c38', accent: '#f0cf65', pants: '#4f3a2b', skin: '#eed4c6', prop: 'popsicle', glasses: false, runnyNose: true }
      },
      // ZONE 8: Furnace Vent Kid & Capri-Sun Patio Exit Toddler!
      {
        id: 'kid_furnace', zone: 8, name: 'Ollie (Water Heater Crawlspace)',
        pos: [5.45, -1.40, 7.1], height: 1.12,
        popType: 'pop_left', triggerDist: 4.8, voice: 'echo_hollow',
        caption: '*KAAUGH!* It\'s warm behind the boiler!',
        recoilCaption: 'Fine! I\'ll go back inside!',
        style: { hair: 'shaggy', hairColor: '#40291b', shirt: '#8c693e', accent: '#d9b566', pants: '#363b42', skin: '#ebd0bc', prop: 'crayon', glasses: true, runnyNose: true }
      },
      {
        id: 'kid_exit', zone: 8, name: 'Little Barnaby (Exit Turnstile)',
        pos: [5.55, 0.0, 0.25], height: 0.92,
        popType: 'lean_in', triggerDist: 4.8, voice: 'tiny_parting',
        caption: 'I threw up in the car too. *hck*',
        recoilCaption: 'Okay bye!!',
        style: { hair: 'bowl', hairColor: '#c48f45', shirt: '#4f7a9c', accent: '#e85d4a', pants: '#35495c', skin: '#f5d8c4', prop: 'juice', glasses: false, runnyNose: true }
      }
    ];

    return rawKids.map(k => {
      const closestS = spline.findClosestS(k.pos[0], k.pos[1], k.pos[2]);
      return Object.assign({}, k, {
        closestS,
        triggerS: Math.max(0.5, closestS - k.triggerDist),
        basePos: [...k.pos],
        curPos: [...k.pos],
        state: 'waiting', // 'waiting' | 'inhale' | 'cough' | 'aftermath' | 'spritzed'
        stateTime: 0,
        coughCyclesDone: 0,
        maxCoughs: (k.zone === 7) ? 3 : 2,
        popAmount: (k.popType === 'pop_left' || k.popType === 'pop_right' || k.popType === 'rise_up') ? 0 : 1,
        mouthOpen: 0,
        headTilt: 0,
        coughPulse: 0,
        spritzed: false,
        spritzFlash: 0,
        screenRect: null // Updated each frame for accurate mouse-aim Lysol targeting!
      });
    });
  }

  NS.ZONES = ZONES;
  NS.SplineTrack = SplineTrack;
  NS.buildArchitecture = buildArchitecture;
  NS.buildProps = buildProps;
  NS.buildKids = buildKids;
})(window.SplitLevelRide);
