(() => {
  if (window.__FOX_PET_LOADED__) return;
  window.__FOX_PET_LOADED__ = true;

  const STORAGE_KEY = "fox_pet_state_v3";
  const GRAVITY = 1150;
  const SPRITE_W = 112;
  const SPRITE_H = 110;
  const ORIGIN_X = 56;
  const ORIGIN_Y = 96;

  const cfg = window.FOX_PET_CONFIG || {};
  const EDGE_SELECTOR =
    cfg.edgeSelector ||
    ".web-banner, .hero-banner, .banner, .card, [data-fox-surface], [data-fox-edge], .toast, .notif, .notification, [role=\"alert\"], [data-fox-notif]";
  const NOTIF_SELECTOR =
    cfg.notifSelector ||
    "[data-fox-notif], [data-fox-quick-action], .notif, .notification, .notif-badge, .toast, .quick-action, .fab, [role=\"alert\"], [role=\"status\"]";
  const TEXT_SELECTOR =
    cfg.textSelector ||
    "h1, h2, h3, .eyebrow, [data-fox-text]";

  // Tight sprite canvas so grounded document positioning uses native CSS scroll lock
  const sprite = document.createElement("canvas");
  sprite.setAttribute("aria-hidden", "true");
  sprite.style.cssText = [
    "position:fixed",
    "left:0",
    "top:0",
    `width:${SPRITE_W}px`,
    `height:${SPRITE_H}px`,
    "pointer-events:none",
    "z-index:2147483647",
    "will-change:transform,left,top",
  ].join(";");

  const ctx = sprite.getContext("2d");

  // Projected landing shadow when the fox jumps/falls over a surface below
  const shadowEl = document.createElement("div");
  shadowEl.setAttribute("aria-hidden", "true");
  shadowEl.style.cssText = [
    "position:fixed",
    "left:0",
    "top:0",
    "width:36px",
    "height:5px",
    "border-radius:50%",
    "pointer-events:none",
    "z-index:2147483646",
    "display:none",
    "will-change:transform,left,top,opacity",
  ].join(";");

  const measureCtx = document.createElement("canvas").getContext("2d");

  // Second small canvas for the animals (mouse / bird) the fox likes to chase
  const PREY_W = 64;
  const PREY_H = 56;
  const PREY_OX = 32;
  const PREY_OY = 46;
  const preySprite = document.createElement("canvas");
  preySprite.setAttribute("aria-hidden", "true");
  preySprite.style.cssText = [
    "position:fixed",
    "left:0",
    "top:0",
    `width:${PREY_W}px`,
    `height:${PREY_H}px`,
    "pointer-events:none",
    "z-index:2147483646",
    "will-change:transform,left,top",
    "display:none",
  ].join(";");
  const preyCtx = preySprite.getContext("2d");

  function syncSpriteDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sprite.width = Math.floor(SPRITE_W * dpr);
    sprite.height = Math.floor(SPRITE_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    preySprite.width = Math.floor(PREY_W * dpr);
    preySprite.height = Math.floor(PREY_H * dpr);
    preyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function mountCanvas() {
    if (!sprite.isConnected && document.body) {
      document.body.appendChild(shadowEl);
      document.body.appendChild(preySprite);
      document.body.appendChild(sprite);
    }
  }

  const elIds = new WeakMap();
  let nextElId = 1;
  function getElId(el) {
    let id = elIds.get(el);
    if (!id) {
      id = nextElId++;
      elIds.set(el, id);
    }
    return id;
  }

  function isFixedInViewport(el) {
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const pos = window.getComputedStyle(cur).position;
      if (pos === "fixed" || pos === "sticky") return true;
      cur = cur.parentElement;
    }
    return false;
  }

  const state = {
    w: window.innerWidth,
    h: window.innerHeight,
    topBound: 42,
    floorY: window.innerHeight - 2,
    elapsed: 0,
    lastScrollY: window.scrollY,
    burstDy: 0,
    burstStart: 0,
    scrollLaunchCooldown: 0,
    mouse: { x: 0, y: 0, active: false, idleTimer: 0 },
    platforms: [],
    notifs: [],
    notifVisited: new WeakSet(),
    prey: null,
    preySpawnTimer: 4,
    fox: null,
  };

  function getViewportSize() {
    const vv = window.visualViewport;
    return {
      w: Math.round(vv ? vv.width : document.documentElement.clientWidth || window.innerWidth),
      h: Math.round(vv ? vv.height : document.documentElement.clientHeight || window.innerHeight),
    };
  }

  function getSafeBottomInset() {
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);
    const val = probe.getBoundingClientRect().height || 0;
    probe.remove();
    return val;
  }

  function loadSavedState() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveState() {
    if (!state.fox) return;
    try {
      const vp = getFoxViewportPos();
      const payload = {
        fox: {
          xRatio: Math.max(0.05, Math.min(0.95, vp.x / Math.max(1, state.w))),
          yRatio: Math.max(0.1, Math.min(0.99, vp.y / Math.max(1, state.h))),
          dir: state.fox.dir,
          mode:
            state.fox.mode === "jump" ||
            state.fox.mode === "fall" ||
            state.fox.mode === "chase" ||
            state.fox.mode === "faint" ||
            state.fox.mode === "hunt" ||
            state.fox.mode === "skid" ||
            state.fox.mode === "notif" ||
            state.fox.mode === "brace" ||
            state.fox.mode === "slip"
              ? "walk"
              : state.fox.mode,
        },
      };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  function calcGlyphMetrics(cs, rectHeight, rectTop, text) {
    const fontSize = parseFloat(cs.fontSize) || 14;
    if (measureCtx) {
      measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const ref = measureCtx.measureText("Hgpx");
      const fAsc = ref.fontBoundingBoxAscent;
      const fDesc = ref.fontBoundingBoxDescent;
      if (typeof fAsc === "number" && typeof fDesc === "number" && fAsc > 0) {
        const baseline = rectTop + (rectHeight - (fAsc + fDesc)) * 0.5 + fAsc;
        const capM = measureCtx.measureText("HEXMW");
        const xM = measureCtx.measureText("acemnorsuvwxz");
        const capAsc = capM.actualBoundingBoxAscent || fAsc * 0.78;
        const xAsc = xM.actualBoundingBoxAscent || fAsc * 0.56;
        const forceUpper = cs.textTransform === "uppercase";
        const forceLower = cs.textTransform === "lowercase";
        const trimmed = (text || "").trim();
        const hasLower = !forceUpper && (forceLower || /[a-z\u00e0-\u024f]/.test(trimmed));
        const gAsc = hasLower ? xAsc : capAsc;
        return {
          baselineY: baseline,
          top: baseline - gAsc,
          capTop: baseline - capAsc,
          xTop: baseline - xAsc,
          fontSize,
        };
      }
    }
    const estTop = rectTop + Math.min(14, rectHeight * 0.28);
    return { baselineY: rectTop + rectHeight * 0.78, top: estTop, capTop: estTop, xTop: estTop, fontSize };
  }

  function extractTextSegments(cs, info, lineRect, lineText) {
    const tokens = lineText.match(/[^\s]+|\s+/g);
    if (!tokens || tokens.length === 0 || !measureCtx) {
      return [{ left: lineRect.left, right: lineRect.right, top: info.top }];
    }
    measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const forceUpper = cs.textTransform === "uppercase";
    const forceLower = cs.textTransform === "lowercase";
    const rawRuns = [];
    let totalW = 0;

    for (const tok of tokens) {
      const subParts =
        !forceUpper && !forceLower && /^[A-Z0-9\u00c0-\u00dc]{1,3}[a-z\u00e0-\u024f]/.test(tok)
          ? [tok.match(/^[A-Z0-9\u00c0-\u00dc]+/)[0], tok.slice(tok.match(/^[A-Z0-9\u00c0-\u00dc]+/)[0].length)]
          : [tok];
      for (const part of subParts) {
        if (!part) continue;
        const w = measureCtx.measureText(part).width;
        const isSpace = /^\s+$/.test(part);
        const isUpperCluster =
          !isSpace &&
          !forceLower &&
          (forceUpper || (/^[A-Z0-9\u00c0-\u00dc&.#+]+$/.test(part) && w >= 18));
        const segTop = isSpace ? null : isUpperCluster ? info.capTop : info.xTop;
        rawRuns.push({ w, top: segTop });
        totalW += w;
      }
    }
    if (totalW <= 0) return [{ left: lineRect.left, right: lineRect.right, top: info.top }];

    const scale = lineRect.width / totalW;
    const out = [];
    let curX = lineRect.left;
    for (const r of rawRuns) {
      const sw = r.w * scale;
      const nx = curX + sw;
      const top = r.top === null ? (out.length ? out[out.length - 1].top : info.top) : r.top;
      const last = out[out.length - 1];
      if (last && Math.abs(last.top - top) < 3.5) {
        last.right = nx;
      } else {
        out.push({ left: curX, right: nx, top });
      }
      curX = nx;
    }
    // Absorb tiny 1-glyph dips/spikes under 18px wide so paws do not twitch on narrow letters
    const merged = [];
    for (const seg of out) {
      const prev = merged[merged.length - 1];
      if (prev && (seg.right - seg.left < 18 || Math.abs(prev.top - seg.top) < 3.5)) {
        prev.right = seg.right;
      } else {
        merged.push(seg);
      }
    }
    return merged.length ? merged : [{ left: lineRect.left, right: lineRect.right, top: info.top }];
  }

  function sliceNodeLines(cs, text, clientRects) {
    if (clientRects.length <= 1 || !measureCtx) return [text];
    measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const words = text.split(/(\s+)/);
    const result = [];
    let wi = 0;
    for (let li = 0; li < clientRects.length; li++) {
      const maxW = clientRects[li].width + 8;
      let line = "";
      let lw = 0;
      while (wi < words.length) {
        const piece = words[wi];
        const pw = measureCtx.measureText(piece).width;
        if (line && lw + pw > maxW && li < clientRects.length - 1) break;
        line += piece;
        lw += pw;
        wi++;
      }
      result.push(line);
    }
    if (wi < words.length) result[result.length - 1] += words.slice(wi).join("");
    return result;
  }

  function collectTightTextRects(el) {
    const rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const range = document.createRange();
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const parentEl = node.parentElement || el;
      const cs = window.getComputedStyle(parentEl);
      range.selectNodeContents(node);
      const clientRects = range.getClientRects();
      const lineTexts = sliceNodeLines(cs, node.nodeValue, clientRects);
      for (let i = 0; i < clientRects.length; i++) {
        const r = clientRects[i];
        const txt = lineTexts[i] ?? node.nodeValue;
        if (r.width >= 20 && r.height >= 10) {
          const info = calcGlyphMetrics(cs, r.height, r.top, txt);
          const segs = extractTextSegments(cs, info, r, txt);
          rects.push({
            left: r.left,
            right: r.right,
            top: info.top,
            baselineY: info.baselineY,
            height: r.height,
            fontSize: info.fontSize,
            segs,
          });
        }
      }
    }
    range.detach?.();

    rects.sort((a, b) => a.baselineY - b.baselineY || a.left - b.left);
    const lines = [];
    for (const r of rects) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.baselineY - r.baselineY) < 10 && r.left <= last.right + 16) {
        last.right = Math.max(last.right, r.right);
        last.top = Math.min(last.top, r.top);
        last.height = Math.max(last.height, r.height);
        last.fontSize = Math.max(last.fontSize, r.fontSize);
        for (const s of r.segs) {
          const prevSeg = last.segs[last.segs.length - 1];
          if (prevSeg && Math.abs(prevSeg.top - s.top) < 3.5 && s.left <= prevSeg.right + 18) {
            prevSeg.right = Math.max(prevSeg.right, s.right);
          } else {
            last.segs.push({ left: s.left, right: s.right, top: s.top });
          }
        }
      } else {
        lines.push({
          left: r.left,
          right: r.right,
          top: r.top,
          baselineY: r.baselineY,
          height: r.height,
          fontSize: r.fontSize,
          segs: r.segs.map((s) => ({ left: s.left, right: s.right, top: s.top })),
        });
      }
    }
    return lines;
  }

  function scanPlatforms() {
    const w = state.w;
    const h = state.h;
    const sx = window.scrollX;
    const sy = window.scrollY;
    const list = [];
    const safeBottom = getSafeBottomInset();

    let topBound = 42;
    let floorY = h - Math.max(2, safeBottom);

    document
      .querySelectorAll("nav, header, footer, .site-nav, .mobile-nav, .bottom-nav, [data-fox-bottom-nav]")
      .forEach((el) => {
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return;
        if (style.position !== "fixed" && style.position !== "sticky") return;
        const r = el.getBoundingClientRect();
        if (r.height <= 0 || r.width < 100) return;

        if (r.top <= 24 && r.bottom < h * 0.4) {
          topBound = Math.max(topBound, r.bottom + 36);
        }
        if (r.top >= h * 0.5 && r.bottom >= h - 44) {
          floorY = Math.min(floorY, r.top);
        }
      });

    state.topBound = Math.min(h * 0.45, topBound);
    state.floorY = Math.max(state.topBound + 40, floorY);

    // 1. Visible box/banner/card top edges
    document.querySelectorAll(EDGE_SELECTOR).forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return;
      const hasEdge =
        parseFloat(style.borderTopWidth) > 0 ||
        style.boxShadow !== "none" ||
        (style.backgroundColor && style.backgroundColor !== "rgba(0, 0, 0, 0)");
      if (!hasEdge) return;

      const r = el.getBoundingClientRect();
      if (r.width < 90 || r.height < 20) return;
      if (r.top < state.topBound || r.top > state.floorY - 28) return;
      if (r.right < 30 || r.left > w - 30) return;

      const borderTop = parseFloat(style.borderTopWidth) || 0;
      const edgeTop = r.top + (borderTop > 0 ? Math.min(1, borderTop * 0.5) : 0);
      const radL = parseFloat(style.borderTopLeftRadius) || 0;
      const radR = parseFloat(style.borderTopRightRadius) || 0;
      const left = Math.max(ORIGIN_X, r.left + Math.max(14, radL + 12));
      const right = Math.min(w - ORIGIN_X, r.right - Math.max(14, radR + 12));
      if (right - left < 44) return;

      const fixed = isFixedInViewport(el);
      list.push({
        key: "EDGE:" + getElId(el),
        kind: "edge",
        top: edgeTop,
        left,
        right,
        docTop: edgeTop + (fixed ? 0 : sy),
        docLeft: left + (fixed ? 0 : sx),
        docRight: right + (fixed ? 0 : sx),
        fixed,
        isFloor: false,
      });
    });

    // 2. Tight text lines (Range.getClientRects + Canvas2D glyph ascent)
    document.querySelectorAll(TEXT_SELECTOR).forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return;

      const elId = getElId(el);
      const fixed = isFixedInViewport(el);
      const lines = collectTightTextRects(el);
      lines.forEach((line, lineIdx) => {
        const lineW = line.right - line.left;
        if (lineW < 40) return;
        const top = line.top;
        if (top < state.topBound || top > state.floorY - 28) return;
        const inset = Math.min(10, lineW * 0.12);
        const left = Math.max(ORIGIN_X, line.left + inset);
        const right = Math.min(w - ORIGIN_X, line.right - inset);
        if (right - left < 36) return;

        const segs =
          line.segs && line.segs.length > 1
            ? line.segs.map((s) => ({
                left: s.left,
                right: s.right,
                docLeft: s.left + (fixed ? 0 : sx),
                docRight: s.right + (fixed ? 0 : sx),
                top: s.top,
                offsetY: s.top - top,
              }))
            : null;

        list.push({
          key: "TXT:" + elId + ":" + lineIdx,
          kind: "text",
          fontSize: line.fontSize || parseFloat(style.fontSize) || 14,
          segs,
          top,
          left,
          right,
          docTop: top + (fixed ? 0 : sy),
          docLeft: left + (fixed ? 0 : sx),
          docRight: right + (fixed ? 0 : sx),
          fixed,
          isFloor: false,
        });
      });
    });

    list.sort((a, b) => a.top - b.top);
    const merged = [];
    for (const p of list) {
      const clash = merged.find(
        (m) => Math.abs(m.top - p.top) < 14 && !(p.right < m.left || p.left > m.right)
      );
      if (!clash) merged.push(p);
    }

    merged.push({
      key: "FLOOR",
      kind: "floor",
      top: state.floorY,
      left: ORIGIN_X,
      right: w - ORIGIN_X,
      docTop: state.floorY,
      docLeft: ORIGIN_X,
      docRight: w - ORIGIN_X,
      fixed: true,
      isFloor: true,
    });

    state.platforms = merged;
    scanNotifs();
  }

  function getFoxViewportPos() {
    const fox = state.fox;
    if (!fox.platform || fox.platform.fixed) {
      return { x: fox.x, y: fox.y };
    }
    return {
      x: fox.docX - window.scrollX,
      y: fox.docY - window.scrollY,
    };
  }

  function getPlatformSegmentAt(p, viewX) {
    if (!p || !p.segs || !p.segs.length) return null;
    for (let i = 0; i < p.segs.length; i++) {
      const s = p.segs[i];
      if (viewX >= s.left && viewX <= s.right) return { seg: s, idx: i };
    }
    return viewX < p.segs[0].left
      ? { seg: p.segs[0], idx: 0 }
      : { seg: p.segs[p.segs.length - 1], idx: p.segs.length - 1 };
  }

  function getSegmentOffsetAt(p, viewX) {
    const found = getPlatformSegmentAt(p, viewX);
    return found ? found.seg.offsetY : 0;
  }

  function bindFoxToPlatform(p, viewX) {
    const fox = state.fox;
    const clampedViewX = Math.max(p.left, Math.min(p.right, viewX));
    const segOff = getSegmentOffsetAt(p, clampedViewX);
    fox.platform = p;
    fox.y = p.top + segOff;
    fox.x = clampedViewX;
    if (!p.fixed) {
      fox.docX = clampedViewX + window.scrollX;
      fox.docY = p.docTop + segOff;
    } else {
      fox.docX = clampedViewX;
      fox.docY = p.top + segOff;
    }
  }

  function initEntities() {
    const saved = loadSavedState();
    scanPlatforms();

    const startX = saved?.fox ? saved.fox.xRatio * state.w : state.w * 0.25;
    const startY = saved?.fox
      ? Math.min(state.floorY, Math.max(state.topBound, saved.fox.yRatio * state.h))
      : state.floorY;

    state.fox = {
      x: startX,
      y: startY,
      docX: startX + window.scrollX,
      docY: startY + window.scrollY,
      vx: 0,
      vy: 0,
      dir: saved?.fox?.dir || 1,
      targetX: Math.min(state.w - 36, startX + 140),
      mode: saved?.fox?.mode || "walk",
      timer: 2.2,
      jumpCooldown: 0.6,
      chaseCooldown: 1.5,
      huntCooldown: 3,
      huntJumpCd: 0,
      catchFx: 0,
      resumeHunt: false,
      resumeNotif: false,
      notifCooldown: 1.5,
      notifEl: null,
      notifPhase: null,
      notifT: 0,
      notifTotal: 0,
      notifDuration: 6,
      notifStuck: 0,
      scratchTick: 0,
      walkPhase: 0,
      tailPhase: 0,
      faintPhase: 0,
      peakY: startY,
      intendedKey: null,
      intendedTop: startY,
      isIntentionalJump: false,
      willFaintOnLand: false,
      braceCooldown: 0,
      slipCooldown: 0,
      slipPuffs: [],
      slipWillTumble: false,
      braceType: null,
      braceCrouched: false,
      braceEdgeX: 0,
      braceTargetX: 0,
      bracePlatKey: null,
      braceTx: 0,
      braceDir: 1,
      braceDrop: 0,
      checkSlipOnLand: false,
      dropHeight: 0,
      stepOffset: 0,
      blinkTimer: 2,
      blinking: false,
      platform: null,
    };

    const nearest = state.platforms.reduce(
      (best, p) =>
        Math.abs(p.top - startY) < Math.abs(best.top - startY) && startX >= p.left && startX <= p.right
          ? p
          : best,
      state.platforms[state.platforms.length - 1]
    );
    bindFoxToPlatform(nearest, startX);
  }

  function launchJumpTo(platform, targetViewX) {
    const fox = state.fox;
    const vp = getFoxViewportPos();
    fox.x = vp.x;
    fox.y = vp.y;

    const clampedX = Math.max(platform.left + 6, Math.min(platform.right - 6, targetViewX));
    const dx = clampedX - fox.x;
    const dy = platform.top - fox.y;
    const T = Math.max(0.42, Math.sqrt((2 * (Math.max(0, -dy) + 56)) / GRAVITY));
    fox.vx = dx / T;
    fox.vy = (dy - 0.5 * GRAVITY * T * T) / T;
    fox.dir = dx >= 0 ? 1 : -1;
    fox.mode = "jump";
    fox.resumeHunt = false;
    fox.resumeNotif = false;
    fox.peakY = fox.y;
    fox.intendedKey = platform.key;
    fox.intendedTop = platform.top;
    fox.isIntentionalJump = true;
    fox.willFaintOnLand = false;
    fox.stepOffset = 0;
    fox.checkSlipOnLand = false;
    fox.platform = null;
    fox.jumpCooldown = 0.9 + Math.random() * 1.6;
  }

  function pickJumpTarget(preferElevated = false) {
    const fox = state.fox;
    const vp = getFoxViewportPos();
    const candidates = state.platforms.filter((p) => {
      if (fox.platform && p === fox.platform) return false;
      if (preferElevated && p.isFloor) return false;
      const dy = p.top - vp.y;
      if (dy < -250 || dy > 320) return false;
      const distX = Math.max(0, p.left - vp.x, vp.x - p.right);
      return distX < 300;
    });

    if (candidates.length === 0) return false;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const minReach = Math.max(chosen.left + 6, vp.x - 220);
    const maxReach = Math.min(chosen.right - 6, vp.x + 220);
    const tx =
      minReach <= maxReach
        ? minReach + Math.random() * (maxReach - minReach)
        : (chosen.left + chosen.right) * 0.5;

    // If stepping/dropping down from a font platform with noticeable height difference, brace & peer first
    const curP = fox.platform;
    const dropH = chosen.top - vp.y;
    const fontDiff = curP && curP.kind === "text" ? (curP.fontSize || 0) - (chosen.fontSize || 12) : 0;
    if (curP && curP.kind === "text" && fox.braceCooldown <= 0 && (dropH >= 18 || fontDiff >= 4) && dropH > 10) {
      fox.mode = "brace";
      fox.braceType = "jump";
      fox.bracePlatKey = chosen.key;
      fox.braceTx = tx;
      fox.braceEdgeX = Math.max(curP.left + 4, Math.min(curP.right - 4, tx));
      fox.braceDir = tx >= vp.x ? 1 : -1;
      fox.braceDrop = Math.max(dropH, fontDiff);
      fox.braceCrouched = Math.abs(vp.x - fox.braceEdgeX) <= 10;
      fox.timer = 0.48 + Math.random() * 0.24;
      fox.vx = 0;
      return true;
    }

    launchJumpTo(chosen, tx);
    return true;
  }

  function findPlatformNearMouse() {
    const mx = state.mouse.x;
    const my = state.mouse.y;
    let best = null;
    let bestScore = Infinity;
    for (const p of state.platforms) {
      const horizPenalty =
        mx >= p.left - 20 && mx <= p.right + 20
          ? 0
          : Math.min(Math.abs(mx - p.left), Math.abs(mx - p.right));
      const score = Math.abs(p.top - my) + horizPenalty * 1.6;
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return best;
  }

  function syncGroundedFox() {
    const fox = state.fox;
    if (!fox.platform || fox.mode === "jump" || fox.mode === "fall") return;

    const match = state.platforms.find((p) => p.key === fox.platform.key);
    if (match) {
      fox.platform = match;
      if (!match.fixed) {
        fox.docX = Math.max(match.docLeft, Math.min(match.docRight, fox.docX));
        fox.x = fox.docX - window.scrollX;
        const segOff = getSegmentOffsetAt(match, fox.x);
        fox.docY = match.docTop + segOff;
        fox.y = fox.docY - window.scrollY;
      } else {
        fox.x = Math.max(match.left, Math.min(match.right, fox.x));
        fox.y = match.top + getSegmentOffsetAt(match, fox.x);
      }
    } else {
      const vp = getFoxViewportPos();
      fox.x = Math.max(20, Math.min(state.w - 20, vp.x));
      fox.y = Math.max(20, Math.min(state.floorY, vp.y));
      fox.platform = null;
      fox.mode = "fall";
      fox.peakY = fox.y;
      fox.intendedKey = null;
      fox.intendedTop = state.floorY;
      fox.isIntentionalJump = false;
      fox.vx = fox.dir * 35;
      fox.vy = 0;
    }
  }

  function handleFoxLanding(p, wasFloorFallback = false) {
    const fox = state.fox;
    const fallDist = p.top - fox.peakY;
    const impactVy = fox.vy;
    const landedOnTarget = fox.isIntentionalJump && fox.intendedKey === p.key;
    const missedImpossibleJump =
      fox.isIntentionalJump && fox.intendedKey && fox.intendedKey !== p.key && fallDist >= 160;
    const fellTooHigh = !landedOnTarget && (fallDist >= 320 || impactVy >= 820);
    const shouldFaint = fox.willFaintOnLand || missedImpossibleJump || fellTooHigh;
    const resumeHunt = fox.resumeHunt;
    const resumeNotif = fox.resumeNotif;
    const checkSlip = fox.checkSlipOnLand;
    const dropH = fox.dropHeight;
    fox.resumeHunt = false;
    fox.resumeNotif = false;
    fox.checkSlipOnLand = false;
    fox.dropHeight = 0;

    bindFoxToPlatform(p, fox.x);
    fox.vx = 0;
    fox.vy = 0;
    fox.intendedKey = null;
    fox.isIntentionalJump = false;
    fox.willFaintOnLand = false;

    if (shouldFaint) {
      fox.mode = "faint";
      fox.timer = 2.6;
      fox.faintPhase = 0;
    } else if (
      checkSlip &&
      fox.slipCooldown <= 0 &&
      Math.random() < (dropH >= 40 ? 0.4 : 0.28)
    ) {
      triggerSlip(dropH);
    } else if (resumeNotif && fox.notifEl) {
      fox.mode = "notif";
      fox.notifPhase = "go";
      fox.timer = Math.max(fox.timer, 6);
    } else if (resumeHunt && state.prey && state.prey.mode !== "caught") {
      fox.mode = "hunt";
      fox.timer = 3.5;
      fox.huntJumpCd = 0.2;
    } else if (wasFloorFallback) {
      fox.mode = "walk";
      fox.targetX = Math.max(ORIGIN_X, Math.min(state.w - ORIGIN_X, fox.x + fox.dir * 120));
    } else {
      fox.mode = "idle";
      fox.timer = 1 + Math.random() * 1.4;
    }
  }

  // ---------- Fox sounds (synthesized with WebAudio, no audio files) ----------
  const SOUND_ON = cfg.sound !== false;
  let audioCtx = null;
  let noiseBuf = null;

  function unlockAudio() {
    if (!SOUND_ON) return;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }
  ["pointerdown", "keydown", "touchstart"].forEach((ev) =>
    window.addEventListener(ev, unlockAudio, { passive: true })
  );

  function audioReady() {
    return SOUND_ON && audioCtx && audioCtx.state === "running" ? audioCtx : null;
  }

  function getNoise(ac) {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.3), ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function voice(ac, t, o) {
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const gain = ac.createGain();
    osc.type = o.type || "sawtooth";
    filt.type = "bandpass";
    filt.frequency.value = 1500;
    filt.Q.value = 2;
    osc.frequency.setValueAtTime(o.f0, t);
    osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur * 0.3);
    osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(o.vol, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + o.dur + 0.03);
  }

  function noiseBurst(ac, t, freq, q, dur, vol) {
    const src = ac.createBufferSource();
    src.buffer = getNoise(ac);
    const filt = ac.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = freq;
    filt.Q.value = q;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(ac.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function playFoxSound(kind) {
    const ac = audioReady();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    const yip = (at, base) =>
      voice(ac, at, { f0: base * 0.8, f1: base * 1.5, f2: base * 0.7, dur: 0.2, vol: 0.13 });
    if (kind === "bark") {
      yip(t, 720);
      yip(t + 0.24, 820);
      yip(t + 0.5, 640);
    } else if (kind === "whine") {
      voice(ac, t, { type: "triangle", f0: 520, f1: 940, f2: 640, dur: 0.55, vol: 0.1 });
    } else if (kind === "slip") {
      voice(ac, t, { type: "triangle", f0: 960, f1: 620, f2: 330, dur: 0.24, vol: 0.12 });
      noiseBurst(ac, t, 2200, 1.2, 0.16, 0.12);
    } else {
      yip(t, 760);
    }
  }

  function sniffSound() {
    const ac = audioReady();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    noiseBurst(ac, t, 3200, 1.4, 0.1, 0.18);
    noiseBurst(ac, t + 0.14, 3000, 1.4, 0.1, 0.15);
    noiseBurst(ac, t + 0.3, 3400, 1.4, 0.12, 0.17);
  }

  function scratchSound() {
    const ac = audioReady();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    for (let i = 0; i < 4; i++) noiseBurst(ac, t + i * 0.07, 4200, 0.9, 0.06, 0.12);
  }

  // ---------- Notifications / quick actions attract the fox ----------
  function scanNotifs() {
    const out = [];
    document.querySelectorAll(NOTIF_SELECTOR).forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      if (r.bottom < 0 || r.top > state.h || r.right < 0 || r.left > state.w) return;
      out.push({
        el,
        id: getElId(el),
        r: { left: r.left, right: r.right, top: r.top, bottom: r.bottom },
      });
    });
    state.notifs = out;
  }

  function shakeNotifEl(el) {
    if (!el || !el.animate) return;
    try {
      el.animate(
        [
          { translate: "0 0", rotate: "0deg" },
          { translate: "-4px 1px", rotate: "-1.6deg" },
          { translate: "4px -1px", rotate: "1.6deg" },
          { translate: "-3px 0", rotate: "-1deg" },
          { translate: "2px 0", rotate: "0.8deg" },
          { translate: "0 0", rotate: "0deg" },
        ],
        { duration: 420, easing: "ease-out" }
      );
    } catch {
      // Browser without individual translate/rotate animation support: skip the shake
    }
  }

  function moveFoxAlong(p, step) {
    const fox = state.fox;
    if (!p.fixed) {
      const nd = fox.docX + step;
      fox.docX = Math.max(p.docLeft, Math.min(p.docRight, nd));
      fox.x = fox.docX - window.scrollX;
      const segOff = getSegmentOffsetAt(p, fox.x);
      fox.docY = p.docTop + segOff;
      fox.y = fox.docY - window.scrollY;
      return nd < p.docLeft ? -1 : nd > p.docRight ? 1 : 0;
    }
    const nx = fox.x + step;
    fox.x = Math.max(p.left, Math.min(p.right, nx));
    fox.docX = fox.x;
    fox.y = p.top + getSegmentOffsetAt(p, fox.x);
    fox.docY = fox.y;
    return nx < p.left ? -1 : nx > p.right ? 1 : 0;
  }

  function foxWalkToward(tx, speed, dt) {
    const fox = state.fox;
    const dx = tx - getFoxViewportPos().x;
    if (Math.abs(dx) < 6) {
      fox.vx = 0;
      return true;
    }
    fox.dir = dx > 0 ? 1 : -1;
    fox.vx = fox.dir * speed;
    moveFoxAlong(fox.platform, Math.min(Math.abs(dx), speed * dt) * fox.dir);
    fox.walkPhase += (Math.abs(fox.vx) * dt) / 14;
    return false;
  }

  function bestPlatformForNotif(info) {
    const cx = (info.r.left + info.r.right) / 2;
    let best = null;
    let bestScore = Infinity;
    for (const p of state.platforms) {
      const horiz = cx < p.left ? p.left - cx : cx > p.right ? cx - p.right : 0;
      let score = Math.abs(p.top - info.r.top) + horiz * 1.8;
      if (p.key === "EDGE:" + info.id) score -= 40;
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return best;
  }

  function tryStartNotifVisit() {
    const fox = state.fox;
    if (fox.notifCooldown > 0 || !fox.platform) return false;
    const next = state.notifs.find((n) => !state.notifVisited.has(n.el));
    if (!next) return false;
    fox.mode = "notif";
    fox.notifEl = next.el;
    fox.notifPhase = "go";
    fox.timer = 10;
    fox.notifStuck = 0;
    fox.notifTotal = 0;
    fox.notifT = 0;
    fox.notifDuration = 5.5 + Math.random() * 2.5;
    fox.vx = 0;
    playFoxSound("yip");
    return true;
  }

  function finishNotifVisit() {
    const fox = state.fox;
    if (fox.notifEl) state.notifVisited.add(fox.notifEl);
    fox.notifEl = null;
    fox.notifPhase = null;
    fox.resumeNotif = false;
    fox.mode = "walk";
    fox.vx = 0;
    fox.notifCooldown = 2.5;
    const p = fox.platform;
    if (p) fox.targetX = p.left + 4 + Math.random() * Math.max(16, p.right - p.left - 8);
  }

  function startNotifPhase(ph) {
    const fox = state.fox;
    fox.notifPhase = ph;
    if (ph === "sniff") {
      fox.notifT = 1.4 + Math.random() * 0.6;
      sniffSound();
    } else if (ph === "sit") {
      fox.notifT = 1.3 + Math.random() * 0.7;
      playFoxSound(Math.random() < 0.5 ? "yip" : "whine");
    } else {
      fox.notifT = 1.3 + Math.random() * 0.5;
      fox.scratchTick = 0;
    }
  }

  function updateNotifVisit(dt) {
    const fox = state.fox;
    const info = state.notifs.find((n) => n.el === fox.notifEl);
    if (!info) {
      finishNotifVisit();
      return;
    }
    const cx = (info.r.left + info.r.right) / 2;
    const vp = getFoxViewportPos();

    if (fox.notifPhase === "go") {
      fox.timer -= dt;
      const best = bestPlatformForNotif(info);
      if (fox.timer <= 0 || !best) {
        finishNotifVisit();
        return;
      }
      const p = fox.platform;
      if (best.key !== p.key) {
        const dy = best.top - vp.y;
        const dxp = Math.max(0, best.left - vp.x, vp.x - best.right);
        if (fox.huntJumpCd <= 0 && dy >= -250 && dy <= 320 && dxp <= 360 && Math.abs(dy) > 8) {
          launchJumpTo(best, Math.max(best.left, Math.min(best.right, cx)));
          fox.resumeNotif = true;
          fox.huntJumpCd = 0.9;
          return;
        }
        const arrived = foxWalkToward(Math.max(p.left + 4, Math.min(p.right - 4, cx)), 150, dt);
        if (arrived) {
          fox.notifStuck += dt;
          if (fox.notifStuck > 1.3) finishNotifVisit();
        }
        return;
      }
      const side = vp.x < cx ? -1 : 1;
      const standX = Math.max(p.left + 4, Math.min(p.right - 4, cx + side * 26));
      if (foxWalkToward(standX, 150, dt)) startNotifPhase("sniff");
      return;
    }

    fox.notifTotal += dt;
    fox.notifT -= dt;
    fox.vx = 0;
    fox.dir = cx >= vp.x ? 1 : -1;

    if (fox.notifPhase === "scratch") {
      fox.scratchTick -= dt;
      if (fox.scratchTick <= 0) {
        fox.scratchTick = 0.34;
        shakeNotifEl(fox.notifEl);
        scratchSound();
      }
    }

    if (fox.notifT <= 0) {
      if (fox.notifTotal >= fox.notifDuration) {
        finishNotifVisit();
        return;
      }
      const ph = fox.notifPhase;
      if (ph === "sniff") startNotifPhase("sit");
      else if (ph === "sit") startNotifPhase(Math.random() < 0.55 ? "scratch" : "sniff");
      else startNotifPhase("sniff");
    }
  }

  // ---------- Prey: mouse / bird that the fox chases (sometimes catches, sometimes crashes) ----------
  function spawnPrey() {
    const fox = state.fox;
    const vp = getFoxViewportPos();
    const cands = state.platforms.filter(
      (p) => p.right - p.left >= 110 && p.top >= state.topBound + 10 && p.top <= state.floorY
    );
    if (!cands.length) return false;
    const far = cands.filter(
      (p) => (fox.platform && p.key !== fox.platform.key) || Math.abs((p.left + p.right) / 2 - vp.x) > 180
    );
    const pool = far.length ? far : cands;
    const p = pool[Math.floor(Math.random() * pool.length)];
    const x = p.left + 20 + Math.random() * Math.max(1, p.right - p.left - 40);
    const kind = Math.random() < 0.6 ? "mouse" : "bird";
    const palettes =
      kind === "mouse"
        ? [
            { body: "#9a9aa6", dark: "#6f6f7b", belly: "#d8d8de" },
            { body: "#a67c52", dark: "#7a5636", belly: "#e3c9a6" },
          ]
        : [
            { body: "#5aa0d6", dark: "#3b78a8", belly: "#d6ebf8" },
            { body: "#f0c442", dark: "#c99a1c", belly: "#fff3c4" },
          ];
    const docX = x + (p.fixed ? 0 : window.scrollX);
    state.prey = {
      kind,
      pal: palettes[Math.floor(Math.random() * palettes.length)],
      platform: p,
      x,
      y: p.top,
      docX,
      targetDocX: docX,
      dir: Math.random() < 0.5 ? -1 : 1,
      mode: kind === "mouse" ? "emerge" : "wander",
      timer: 0.6 + Math.random() * 1.2,
      life: 14 + Math.random() * 6,
      alpha: kind === "mouse" ? 1 : 0,
      burrowT: kind === "mouse" ? 1 : 0,
      dirt: [],
      caughtT: 0,
      cx0: 0,
      cy0: 0,
      phase: Math.random() * 6,
      vx: 0,
      vy: 0,
      boost: 0,
      lockDir: 0,
      pendingDir: 1,
      flyTime: 0,
      startTop: p.top,
      moving: false,
    };
    preySprite.style.display = "block";
    return true;
  }

  function removePrey() {
    state.prey = null;
    preySprite.style.display = "none";
    state.preySpawnTimer = 5 + Math.random() * 6;
  }

  function movePreyAlong(prey, step) {
    const p = prey.platform;
    if (!p.fixed) {
      const nd = prey.docX + step;
      prey.docX = Math.max(p.docLeft, Math.min(p.docRight, nd));
      prey.x = prey.docX - window.scrollX;
      return nd < p.docLeft ? -1 : nd > p.docRight ? 1 : 0;
    }
    const nx = prey.x + step;
    prey.x = Math.max(p.left, Math.min(p.right, nx));
    prey.docX = prey.x;
    return nx < p.left ? -1 : nx > p.right ? 1 : 0;
  }

  function syncPrey() {
    const prey = state.prey;
    if (!prey || !prey.platform) return;
    const match = state.platforms.find((p) => p.key === prey.platform.key);
    if (!match) {
      prey.platform = null;
      if (prey.mode === "caught") return;
      prey.startTop = prey.y;
      if (prey.kind === "bird") {
        prey.mode = "fly";
        prey.vx = prey.dir * 120;
        prey.vy = -160;
        prey.flyTime = 0;
      } else {
        prey.mode = "fall";
        prey.vx = prey.dir * 40;
        prey.vy = 0;
      }
      return;
    }
    prey.platform = match;
    if (!match.fixed) {
      prey.docX = Math.max(match.docLeft, Math.min(match.docRight, prey.docX));
      prey.x = prey.docX - window.scrollX;
      prey.y = match.docTop - window.scrollY;
    } else {
      prey.x = Math.max(match.left, Math.min(match.right, prey.x));
      prey.y = match.top;
    }
  }

  function preyTakeOff(prey, awayDx) {
    prey.mode = "fly";
    prey.platform = null;
    prey.dir = awayDx >= 0 ? 1 : -1;
    prey.vx = prey.dir * (120 + Math.random() * 70);
    prey.vy = -(190 + Math.random() * 90);
    prey.flyTime = 0;
    prey.startTop = prey.y;
  }

  function landPrey(prey, p) {
    prey.platform = p;
    prey.y = p.top;
    prey.x = Math.max(p.left, Math.min(p.right, prey.x));
    prey.docX = prey.x + (p.fixed ? 0 : window.scrollX);
    prey.vx = 0;
    prey.vy = 0;
    prey.mode = "flee";
    prey.boost = 0.3;
    prey.lockDir = 0.6;
  }

  function preyAtEdge(prey, hit) {
    const p = prey.platform;
    const r = Math.random();
    if (r < 0.65) {
      if (p.isFloor) {
        prey.mode = "burrow";
        prey.burrowT = 0;
      } else {
        prey.mode = "fall";
        prey.platform = null;
        prey.startTop = prey.y;
        prey.dir = hit;
        prey.vx = hit * 70;
        prey.vy = -60;
      }
    } else {
      prey.mode = "cornered";
      prey.timer = 0.7;
      prey.pendingDir = -hit;
    }
  }

  function updatePrey(dt) {
    const prey = state.prey;
    if (!prey) {
      state.preySpawnTimer -= dt;
      if (state.preySpawnTimer <= 0 && !spawnPrey()) state.preySpawnTimer = 2;
      return;
    }
    const fox = state.fox;
    prey.phase += dt * (prey.mode === "flee" || prey.mode === "burrow" || prey.mode === "emerge" ? 16 : 7);
    prey.life -= dt;
    prey.boost = Math.max(0, prey.boost - dt);
    prey.moving = false;
    if (prey.mode === "wander" && prey.alpha < 1) {
      prey.alpha = Math.min(1, prey.alpha + dt * 4);
    }

    for (let i = prey.dirt.length - 1; i >= 0; i--) {
      const d = prey.dirt[i];
      d.vy += 520 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.life <= 0) prey.dirt.splice(i, 1);
    }
    const spawnDirt = () => {
      for (let i = 0; i < 2; i++) {
        prey.dirt.push({
          x: (Math.random() - 0.5) * 14,
          y: -1,
          vx: (Math.random() - 0.5) * 80,
          vy: -(70 + Math.random() * 80),
          life: 0.45 + Math.random() * 0.2,
        });
      }
    };

    if (prey.mode === "caught") {
      // Snatched: hops into the fox's mouth while shrinking
      prey.caughtT = Math.min(1, prey.caughtT + dt / 0.45);
      const t = prey.caughtT;
      const fvp = getFoxViewportPos();
      const hx = fvp.x + fox.dir * 18;
      const hy = fvp.y - 28;
      prey.x = prey.cx0 + (hx - prey.cx0) * t;
      prey.y = prey.cy0 + (hy - prey.cy0) * t - 10 * Math.sin(Math.PI * t);
      if (t >= 1) removePrey();
      return;
    }

    if (prey.mode === "burrow") {
      // Digs straight down into the surface and disappears
      prey.burrowT = Math.min(1, prey.burrowT + dt / 0.9);
      if (prey.burrowT < 0.8) spawnDirt();
      if (prey.burrowT >= 1) removePrey();
      return;
    }

    if (prey.mode === "emerge") {
      prey.burrowT = Math.max(0, prey.burrowT - dt / 0.7);
      if (prey.burrowT > 0.25) spawnDirt();
      if (prey.burrowT <= 0) {
        prey.mode = "wander";
        prey.targetDocX = prey.docX;
        prey.timer = 0.5;
      }
      return;
    }

    if (prey.mode === "fly") {
      prey.flyTime += dt;
      prey.x += prey.vx * dt;
      prey.y += prey.vy * dt;
      prey.vy += (-110 - prey.vy) * dt * 0.8;
      if (prey.x < -40 || prey.x > state.w + 40 || prey.y < -40) removePrey();
      return;
    }

    if (prey.mode === "fall") {
      const prevY = prey.y;
      prey.vy += GRAVITY * dt;
      prey.x = Math.max(PREY_OX, Math.min(state.w - PREY_OX, prey.x + prey.vx * dt));
      prey.y += prey.vy * dt;
      if (prey.vy > 0) {
        let land = null;
        for (const p of state.platforms) {
          if (
            p.top > prey.startTop + 6 &&
            prevY <= p.top + 4 &&
            prey.y >= p.top &&
            prey.x >= p.left - 4 &&
            prey.x <= p.right + 4
          ) {
            land = p;
            break;
          }
        }
        if (!land && prey.y >= state.floorY) land = state.platforms[state.platforms.length - 1];
        if (land) landPrey(prey, land);
      }
      return;
    }

    const p = prey.platform;
    if (!p) return;

    if (prey.life <= 0 && prey.mode === "wander") {
      if (prey.kind === "bird") {
        preyTakeOff(prey, Math.random() < 0.5 ? -1 : 1);
      } else {
        prey.mode = "burrow";
        prey.burrowT = 0;
      }
      return;
    }

    const fvp = getFoxViewportPos();
    const dxFox = prey.x - fvp.x;
    const dyFox = prey.y - fvp.y;
    const dist = Math.hypot(dxFox, dyFox);
    const sameLevel = Math.abs(dyFox) < 90;
    const foxActive = fox.mode !== "faint";
    const threat = prey.kind === "bird" ? 105 : 175;

    if (prey.mode === "cornered") {
      prey.timer -= dt;
      if (prey.timer <= 0) {
        prey.mode = "flee";
        prey.dir = prey.pendingDir;
        prey.lockDir = 0.9;
        prey.boost = 0.5;
      }
      return;
    }

    if (prey.mode === "wander") {
      if (foxActive && sameLevel && dist < threat) {
        if (prey.kind === "bird") {
          if (Math.random() < dt * 7) preyTakeOff(prey, dxFox);
          return;
        }
        prey.mode = "flee";
        prey.dir = dxFox >= 0 ? 1 : -1;
        prey.boost = 0.25;
        prey.lockDir = 0;
        return;
      }
      const dxT = prey.targetDocX - prey.docX;
      if (Math.abs(dxT) > 6) {
        prey.dir = dxT > 0 ? 1 : -1;
        movePreyAlong(prey, prey.dir * (prey.kind === "bird" ? 30 : 42) * dt);
        prey.moving = true;
      } else {
        prey.timer -= dt;
        if (prey.timer <= 0) {
          prey.targetDocX = p.docLeft + 16 + Math.random() * Math.max(1, p.docRight - p.docLeft - 32);
          prey.timer = 0.6 + Math.random() * 1.8;
        }
      }
      return;
    }

    if (prey.mode === "flee") {
      if (!foxActive || dist > threat * 2.2 || (!sameLevel && dist > threat * 1.4)) {
        prey.mode = "wander";
        prey.targetDocX = prey.docX;
        prey.timer = 0.6;
        return;
      }
      prey.lockDir = Math.max(0, prey.lockDir - dt);
      const away = dxFox >= 0 ? 1 : -1;
      if (prey.lockDir <= 0 && away !== prey.dir && Math.abs(dxFox) > 25) prey.dir = away;
      const hit = movePreyAlong(prey, prey.dir * (prey.boost > 0 ? 340 : 205) * dt);
      prey.moving = true;
      if (hit !== 0) preyAtEdge(prey, hit);
    }
  }

  function resolveCatch(prey) {
    const fox = state.fox;
    const vp = getFoxViewportPos();
    fox.huntCooldown = 2 + Math.random() * 2;
    if (Math.random() < 0.5) {
      prey.mode = "caught";
      prey.alpha = 1;
      prey.caughtT = 0;
      prey.cx0 = prey.x;
      prey.cy0 = prey.y;
      prey.platform = null;
      fox.mode = "idle";
      fox.timer = 1;
      fox.vx = 0;
      fox.catchFx = 1.4;
      playFoxSound("yip");
      return;
    }
    // Dodged: prey slips away and the fox overshoots
    if (prey.kind === "bird") {
      preyTakeOff(prey, prey.x - vp.x);
    } else {
      prey.mode = "flee";
      prey.boost = 0.7;
      if (Math.random() < 0.5) {
        prey.dir = -fox.dir;
        prey.lockDir = 0.9;
      } else {
        prey.dir = fox.dir;
        prey.lockDir = 0.4;
      }
    }
    fox.mode = "skid";
    fox.timer = 0.5;
    fox.vx = fox.dir * 260;
  }

  function huntEdgeCrash(hit) {
    const fox = state.fox;
    const p = fox.platform;
    fox.vx = 0;
    fox.huntCooldown = 4 + Math.random() * 3;
    if (p.isFloor || Math.random() < 0.5) {
      // Too focused: ran headfirst into the end of the surface
      moveFoxAlong(p, -hit * 10);
      fox.mode = "faint";
      fox.timer = 2.2;
      fox.faintPhase = 0;
      return;
    }
    // Overshot the edge and tumbles off
    const vp = getFoxViewportPos();
    fox.x = vp.x;
    fox.y = vp.y;
    fox.platform = null;
    fox.mode = "fall";
    fox.vx = hit * 230;
    fox.vy = -120;
    fox.peakY = fox.y - 10;
    fox.intendedKey = null;
    fox.isIntentionalJump = false;
    fox.willFaintOnLand = false;
  }

  function endHunt(cooldown) {
    const fox = state.fox;
    fox.mode = "walk";
    fox.vx = 0;
    fox.huntCooldown = cooldown;
    const p = fox.platform;
    if (p) fox.targetX = p.left + 4 + Math.random() * Math.max(16, p.right - p.left - 8);
  }

  function tryStartHunt(dt, vp) {
    const fox = state.fox;
    const prey = state.prey;
    if (!prey || fox.huntCooldown > 0 || !prey.platform || prey.alpha < 0.6) return false;
    if (prey.mode !== "wander" && prey.mode !== "flee" && prey.mode !== "cornered") return false;
    const dx = prey.x - vp.x;
    const dy = prey.y - vp.y;
    const sameKey = prey.platform.key === fox.platform.key;
    const reachable = sameKey || (dy >= -250 && dy <= 320 && Math.abs(dx) <= 360);
    if (!reachable || Math.abs(dx) > 560) return false;
    if (Math.random() >= dt * 2.2) return false;
    fox.mode = "hunt";
    fox.timer = 4.5 + Math.random() * 2.5;
    fox.huntJumpCd = 0;
    return true;
  }

  function updateHunt(dt) {
    const fox = state.fox;
    const prey = state.prey;
    const p = fox.platform;
    fox.timer -= dt;
    if (!prey || prey.mode === "caught" || fox.timer <= 0) {
      endHunt(3 + Math.random() * 3);
      return;
    }
    if (prey.mode === "burrow" || prey.mode === "emerge") {
      // Prey dug into the ground: fox sniffs the hole instead of attacking it
      fox.mode = "sniff";
      fox.timer = 1.6;
      fox.vx = 0;
      fox.huntCooldown = 3;
      return;
    }
    let vp = getFoxViewportPos();
    const dx = prey.x - vp.x;
    const dy = prey.y - vp.y;
    const samePlat = !!prey.platform && prey.platform.key === p.key;
    if (
      !samePlat &&
      prey.platform &&
      fox.huntJumpCd <= 0 &&
      dy >= -250 &&
      dy <= 320 &&
      Math.abs(dx) <= 360 &&
      Math.abs(dy) > 8
    ) {
      launchJumpTo(prey.platform, prey.x);
      fox.resumeHunt = true;
      fox.huntJumpCd = 0.9;
      return;
    }
    const dir = dx >= 0 ? 1 : -1;
    fox.dir = dir;
    fox.vx = dir * 250;
    const hit = moveFoxAlong(p, Math.min(Math.abs(dx), 250 * dt) * dir);
    fox.walkPhase += (Math.abs(fox.vx) * dt) / 13;
    vp = getFoxViewportPos();
    if (samePlat && Math.abs(prey.x - vp.x) < 26) {
      resolveCatch(prey);
      return;
    }
    if (hit !== 0 && (!samePlat || Math.abs(prey.x - vp.x) > 40)) huntEdgeCrash(hit);
  }

  function triggerSlip(dropHeight) {
    const fox = state.fox;
    fox.mode = "slip";
    fox.timer = 0.62 + Math.random() * 0.14;
    fox.slipCooldown = 4.5 + Math.random() * 3.5;
    fox.vx = fox.dir * (145 + Math.random() * 55);
    fox.slipWillTumble = Math.random() < (dropHeight >= 10 ? 0.42 : 0.28);
    fox.slipPuffs = [];
    for (let i = 0; i < 4; i++) {
      fox.slipPuffs.push({
        x: (Math.random() - 0.5) * 18,
        y: -2 - Math.random() * 4,
        vx: -25 - Math.random() * 45,
        vy: -15 - Math.random() * 28,
        r: 2.2 + Math.random() * 2.2,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
      });
    }
    playFoxSound("slip");
  }

  function checkFontStepAhead(p, vpX, dir) {
    const fox = state.fox;
    if (!p || !p.segs || p.segs.length < 2 || fox.braceCooldown > 0) return false;
    const found = getPlatformSegmentAt(p, vpX);
    if (!found) return false;
    const nextIdx = found.idx + dir;
    if (nextIdx < 0 || nextIdx >= p.segs.length) return false;
    const curSeg = found.seg;
    const nextSeg = p.segs[nextIdx];
    const boundary = dir > 0 ? curSeg.right : curSeg.left;
    if (Math.abs(boundary - vpX) > 10) return false;
    const drop = nextSeg.offsetY - curSeg.offsetY;
    if (drop < 4.5) return false;
    const crossX =
      dir > 0
        ? Math.min(p.right - 2, boundary + 6)
        : Math.max(p.left + 2, boundary - 6);
    if (crossX <= p.left + 1 || crossX >= p.right - 1) return false;

    fox.mode = "brace";
    fox.braceType = "step";
    fox.braceCrouched = true;
    fox.braceDir = dir;
    fox.dir = dir;
    fox.braceTargetX = crossX;
    fox.braceDrop = drop;
    fox.timer = 0.44 + Math.random() * 0.2;
    fox.vx = 0;
    return true;
  }

  function updateBrace(dt, vp) {
    const fox = state.fox;
    const p = fox.platform;
    if (!p) return;
    if (!fox.braceCrouched) {
      const dx = fox.braceEdgeX - vp.x;
      if (Math.abs(dx) <= 8) {
        fox.braceCrouched = true;
        fox.dir = fox.braceDir;
        fox.vx = 0;
      } else {
        fox.dir = dx > 0 ? 1 : -1;
        fox.vx = fox.dir * 145;
        moveFoxAlong(p, Math.min(Math.abs(dx), 145 * dt) * fox.dir);
        fox.walkPhase += (Math.abs(fox.vx) * dt) / 14;
        return;
      }
    }

    fox.dir = fox.braceDir;
    fox.vx = 0;
    fox.timer -= dt;
    if (fox.timer > 0) return;

    fox.braceCooldown = 2.8;
    if (fox.braceType === "step") {
      const deltaX = fox.braceTargetX - vp.x;
      moveFoxAlong(p, deltaX);
      fox.stepOffset = -fox.braceDrop;
      if (
        fox.slipCooldown <= 0 &&
        Math.random() < (fox.braceDrop >= 8 ? 0.42 : 0.3)
      ) {
        triggerSlip(fox.braceDrop);
      } else {
        fox.mode = "walk";
      }
      return;
    }

    const target = state.platforms.find((cand) => cand.key === fox.bracePlatKey);
    if (target) {
      const dropH = fox.braceDrop;
      launchJumpTo(target, fox.braceTx);
      fox.checkSlipOnLand = true;
      fox.dropHeight = dropH;
    } else {
      fox.mode = "walk";
    }
  }

  function updateSlip(dt) {
    const fox = state.fox;
    const p = fox.platform;
    fox.timer -= dt;
    fox.vx *= Math.pow(0.08, dt);

    const step = fox.vx * dt;
    if (p) {
      const nd = (p.fixed ? fox.x : fox.docX) + step;
      const minBound = p.fixed ? p.left : p.docLeft;
      const maxBound = p.fixed ? p.right : p.docRight;
      if (!p.isFloor && (nd < minBound - 5 || nd > maxBound + 5)) {
        const vp = getFoxViewportPos();
        fox.x = vp.x;
        fox.y = vp.y;
        fox.platform = null;
        fox.mode = "fall";
        fox.vy = 40;
        fox.vx = fox.dir * 95;
        fox.peakY = fox.y;
        fox.intendedKey = null;
        fox.isIntentionalJump = false;
        fox.willFaintOnLand = false;
        return;
      }
      moveFoxAlong(p, step);
    }

    if (fox.timer <= 0) {
      fox.vx = 0;
      if (fox.slipWillTumble) {
        fox.mode = "faint";
        fox.timer = 1.65;
        fox.faintPhase = 0;
      } else {
        fox.mode = "sit";
        fox.timer = 0.75;
      }
    }
  }

  function updateSkid(dt) {
    const fox = state.fox;
    fox.timer -= dt;
    fox.vx *= Math.max(0, 1 - dt * 5);
    const hit = moveFoxAlong(fox.platform, fox.vx * dt);
    fox.walkPhase += (Math.abs(fox.vx) * dt) / 13;
    if (hit !== 0) {
      huntEdgeCrash(hit);
      return;
    }
    if (fox.timer <= 0) {
      fox.vx = 0;
      fox.mode = "sniff";
      fox.timer = 0.8;
      fox.huntCooldown = 1.2;
    }
  }

  function updateFox(dt) {
    const fox = state.fox;
    const isWalkingOrChasing =
      fox.mode === "walk" ||
      fox.mode === "chase" ||
      fox.mode === "hunt" ||
      fox.mode === "skid" ||
      (fox.mode === "brace" && !fox.braceCrouched);
    fox.tailPhase += dt * (isWalkingOrChasing || fox.mode === "notif" ? 5.6 : fox.mode === "brace" ? 7.5 : 2.3);
    fox.jumpCooldown = Math.max(0, fox.jumpCooldown - dt);
    fox.chaseCooldown = Math.max(0, fox.chaseCooldown - dt);
    fox.huntCooldown = Math.max(0, fox.huntCooldown - dt);
    fox.huntJumpCd = Math.max(0, fox.huntJumpCd - dt);
    fox.notifCooldown = Math.max(0, fox.notifCooldown - dt);
    fox.braceCooldown = Math.max(0, fox.braceCooldown - dt);
    fox.slipCooldown = Math.max(0, fox.slipCooldown - dt);
    fox.catchFx = Math.max(0, fox.catchFx - dt);
    if (fox.stepOffset < 0) {
      fox.stepOffset = Math.min(0, fox.stepOffset + dt * 110);
    } else if (fox.stepOffset > 0) {
      fox.stepOffset = Math.max(0, fox.stepOffset - dt * 110);
    }
    if (fox.slipPuffs.length) {
      for (let i = fox.slipPuffs.length - 1; i >= 0; i--) {
        const sf = fox.slipPuffs[i];
        sf.x += sf.vx * dt;
        sf.y += sf.vy * dt;
        sf.life -= dt;
        if (sf.life <= 0) fox.slipPuffs.splice(i, 1);
      }
    }

    fox.blinkTimer -= dt;
    if (fox.blinkTimer <= 0) {
      fox.blinking = !fox.blinking;
      fox.blinkTimer = fox.blinking ? 0.12 : 2.4 + Math.random() * 3;
    }

    if (fox.mode === "jump" || fox.mode === "fall") {
      const prevY = fox.y;
      fox.vy += GRAVITY * dt;
      fox.x = Math.max(ORIGIN_X, Math.min(state.w - ORIGIN_X, fox.x + fox.vx * dt));
      fox.y += fox.vy * dt;
      fox.peakY = Math.min(fox.peakY, fox.y);

      if (fox.vy > 0) {
        for (const p of state.platforms) {
          if (
            fox.isIntentionalJump &&
            fox.intendedKey &&
            p.key !== fox.intendedKey &&
            p.top < fox.intendedTop + 30
          ) {
            continue;
          }
          if (prevY <= p.top + 8 && fox.y >= p.top && fox.x >= p.left - 6 && fox.x <= p.right + 6) {
            handleFoxLanding(p, false);
            return;
          }
        }
      }

      if (fox.y >= state.floorY) {
        const floorPlat = state.platforms[state.platforms.length - 1];
        handleFoxLanding(floorPlat, true);
      }
      return;
    }

    syncGroundedFox();
    if (fox.mode === "fall" || !fox.platform) return;

    if (fox.mode === "faint") {
      fox.faintPhase += dt * 4.6;
      fox.timer -= dt;
      if (fox.timer <= 0) {
        fox.mode = "idle";
        fox.timer = 0.7;
        fox.jumpCooldown = 2;
      }
      return;
    }

    const vp = getFoxViewportPos();

    if (fox.mode === "notif") {
      updateNotifVisit(dt);
      return;
    }

    if (fox.mode === "skid") {
      updateSkid(dt);
      return;
    }

    if (fox.mode === "brace") {
      updateBrace(dt, vp);
      return;
    }

    if (fox.mode === "slip") {
      updateSlip(dt);
      return;
    }

    if (fox.mode === "hunt") {
      updateHunt(dt);
      return;
    }

    if (fox.mode === "walk" || fox.mode === "idle" || fox.mode === "sit" || fox.mode === "sniff") {
      if (tryStartNotifVisit()) return;
      if (tryStartHunt(dt, vp)) return;
    }

    // Occasionally chase the mouse cursor when active
    if (
      state.mouse.active &&
      fox.chaseCooldown <= 0 &&
      fox.mode !== "chase" &&
      Math.hypot(state.mouse.x - vp.x, state.mouse.y - vp.y) > 48 &&
      Math.random() < dt * 1.3
    ) {
      fox.mode = "chase";
      fox.timer = 3.5 + Math.random() * 2.5;
    }

    if (fox.mode === "chase") {
      fox.timer -= dt;
      const mx = state.mouse.x;
      const my = state.mouse.y;
      const dist = Math.hypot(mx - vp.x, my - vp.y);

      if (!state.mouse.active || fox.timer <= 0) {
        fox.mode = "walk";
        fox.chaseCooldown = 2 + Math.random() * 3;
        fox.targetX =
          fox.platform.left + 8 + Math.random() * Math.max(16, fox.platform.right - fox.platform.left - 16);
        return;
      }

      if (dist < 32 && Math.abs(my - vp.y) < 52) {
        fox.vx = 0;
        fox.mode = "idle";
        fox.timer = 0.7;
        fox.chaseCooldown = 2.5 + Math.random() * 3;
        return;
      }

      const mousePlat = findPlatformNearMouse();
      if (
        mousePlat &&
        mousePlat !== fox.platform &&
        fox.jumpCooldown <= 0 &&
        Math.abs(mousePlat.top - vp.y) <= 270 &&
        Math.abs(mx - vp.x) <= 300
      ) {
        launchJumpTo(mousePlat, mx);
        return;
      }

      const p = fox.platform;
      const targetX = Math.max(p.left + 4, Math.min(p.right - 4, mx));
      const dx = targetX - vp.x;
      if (Math.abs(dx) > 5) {
        fox.dir = dx > 0 ? 1 : -1;
        fox.vx = fox.dir * 230;
        if (!p.fixed) {
          fox.docX = Math.max(p.docLeft, Math.min(p.docRight, fox.docX + fox.vx * dt));
          fox.x = fox.docX - window.scrollX;
        } else {
          fox.x = Math.max(p.left, Math.min(p.right, fox.x + fox.vx * dt));
        }
        fox.walkPhase += (Math.abs(fox.vx) * dt) / 13;
      } else {
        fox.vx = 0;
      }
      return;
    }

    if (fox.mode === "walk") {
      const p = fox.platform;
      const clampedTarget = Math.max(p.left + 4, Math.min(p.right - 4, fox.targetX));
      const dx = clampedTarget - vp.x;

      if (fox.jumpCooldown <= 0 && Math.random() < dt * 1.6) {
        if (pickJumpTarget(false)) return;
      }

      if (Math.abs(dx) < 6) {
        fox.vx = 0;
        const r = Math.random();
        if (r < 0.55) {
          fox.targetX = p.left + 4 + Math.random() * Math.max(16, p.right - p.left - 8);
          fox.mode = "walk";
        } else {
          fox.mode = r < 0.72 ? "sit" : r < 0.88 ? "sniff" : "idle";
          fox.timer = 0.5 + Math.random() * 1.1;
        }
      } else {
        fox.dir = dx > 0 ? 1 : -1;
        if (checkFontStepAhead(p, vp.x, fox.dir)) return;
        fox.vx = fox.dir * 150;
        if (!p.fixed) {
          fox.docX = Math.max(p.docLeft, Math.min(p.docRight, fox.docX + fox.vx * dt));
          fox.x = fox.docX - window.scrollX;
          const segOff = getSegmentOffsetAt(p, fox.x);
          fox.docY = p.docTop + segOff;
          fox.y = fox.docY - window.scrollY;
        } else {
          fox.x = Math.max(p.left, Math.min(p.right, fox.x + fox.vx * dt));
          fox.y = p.top + getSegmentOffsetAt(p, fox.x);
        }
        fox.walkPhase += (Math.abs(fox.vx) * dt) / 14;
      }
    } else {
      fox.timer -= dt;
      if (fox.timer <= 0) {
        if (fox.jumpCooldown <= 0 && Math.random() < 0.8 && pickJumpTarget(false)) {
          return;
        }
        const p = fox.platform;
        fox.targetX = p.left + 4 + Math.random() * Math.max(16, p.right - p.left - 8);
        fox.mode = "walk";
      }
    }
  }

  function renderFoxSprite() {
    drawFoxSprite();
    if (state.fox.catchFx > 0 && state.fox.mode !== "faint") drawCatchFx();
    syncPrey();
    renderPrey();
  }

  function drawCatchFx() {
    const fox = state.fox;
    const t = fox.catchFx;
    ctx.save();
    ctx.translate(ORIGIN_X + fox.dir * 14, ORIGIN_Y - 46 - (1.4 - t) * 8);
    ctx.globalAlpha = Math.min(1, t / 0.5);
    for (let i = 0; i < 3; i++) {
      const sx = (i - 1) * 12;
      const sy = -(i % 2) * 6;
      ctx.fillStyle = i === 1 ? "#ff8fa3" : "#ffd84d";
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const r = k % 2 === 0 ? 4.4 : 1.6;
        const a = (k * Math.PI) / 4 + state.elapsed * 3;
        const px = sx + Math.cos(a) * r;
        const py = sy + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function renderPrey() {
    const prey = state.prey;
    if (!prey) return;
    const grounded =
      prey.platform &&
      !prey.platform.fixed &&
      prey.mode !== "fall" &&
      prey.mode !== "fly" &&
      prey.mode !== "caught";
    if (grounded) {
      if (preySprite.style.position !== "absolute") preySprite.style.position = "absolute";
      preySprite.style.left = (prey.docX - PREY_OX).toFixed(2) + "px";
      preySprite.style.top = (prey.platform.docTop - PREY_OY).toFixed(2) + "px";
    } else {
      if (preySprite.style.position !== "fixed") preySprite.style.position = "fixed";
      preySprite.style.left = (prey.x - PREY_OX).toFixed(2) + "px";
      preySprite.style.top = (prey.y - PREY_OY).toFixed(2) + "px";
    }

    const c = preyCtx;
    c.clearRect(0, 0, PREY_W, PREY_H);
    c.save();
    const burrowing = prey.mode === "burrow" || prey.mode === "emerge";
    const noFade = burrowing || prey.mode === "fly" || prey.mode === "caught";
    c.globalAlpha = noFade ? 1 : Math.max(0, Math.min(1, prey.alpha));
    c.translate(PREY_OX, PREY_OY);

    if (prey.platform && !burrowing && prey.mode !== "fall" && prey.mode !== "fly" && prey.mode !== "caught") {
      const psk = prey.platform.kind || "edge";
      drawSoftEllipse(
        c,
        0,
        psk === "text" ? -0.4 : -0.3,
        8.5,
        psk === "text" ? 1.1 : 1.4,
        psk === "text" ? 0.14 : 0.18
      );
    }

    const holeOpen = burrowing
      ? Math.max(
          0,
          Math.min(
            1,
            prey.burrowT < 0.18
              ? prey.burrowT / 0.18
              : prey.burrowT > 0.82
                ? (1 - prey.burrowT) / 0.18
                : 1
          )
        )
      : 0;

    if (holeOpen > 0.02) {
      c.fillStyle = "#3a271c";
      c.beginPath();
      c.ellipse(0, 1.5, 13 * holeOpen, 4 * holeOpen, 0, 0, Math.PI * 2);
      c.fill();
    }

    c.save();
    if (burrowing) {
      c.beginPath();
      c.rect(-PREY_OX, -PREY_OY, PREY_W, PREY_OY + 1);
      c.clip();
    }
    c.scale(prey.dir, 1);
    if (burrowing) {
      const sink = prey.burrowT * 25;
      const tilt =
        prey.mode === "burrow"
          ? Math.min(0.55, prey.burrowT * 0.9)
          : -Math.min(0.45, prey.burrowT * 0.65);
      c.translate(0, sink - 4);
      c.rotate(tilt);
      c.translate(0, 4);
    } else if (prey.mode === "caught") {
      const s = Math.max(0.14, 1 - prey.caughtT * 0.86);
      c.translate(0, -8);
      c.rotate(prey.caughtT * 6);
      c.scale(s, s);
      c.translate(0, 8);
    }

    const pal = prey.pal;
    const running = prey.mode === "flee" || burrowing;

    if (prey.kind === "mouse") {
      const bob = running ? Math.abs(Math.sin(prey.phase)) * 2 : 0;
      c.strokeStyle = "#d9a3a8";
      c.lineWidth = 1.6;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-9, -7 - bob);
      c.quadraticCurveTo(-16, -11 + Math.sin(prey.phase * 0.9) * 3, -20, -4 + Math.sin(prey.phase * 0.9) * 2);
      c.stroke();
      c.strokeStyle = pal.dark;
      c.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const lx = i === 0 ? -4 : 5;
        const sw = running ? Math.sin(prey.phase + i * Math.PI) * 3 : 0;
        c.beginPath();
        c.moveTo(lx, -4 - bob);
        c.lineTo(lx + sw, 0);
        c.stroke();
      }
      c.fillStyle = pal.body;
      c.beginPath();
      c.ellipse(0, -7 - bob, 9, 5.2, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = pal.belly;
      c.beginPath();
      c.ellipse(1, -5 - bob, 6, 2.6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = pal.body;
      c.beginPath();
      c.arc(9, -8.5 - bob, 4.4, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(13, -7.5 - bob, 2.8, 2, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#e58a98";
      c.beginPath();
      c.arc(15.2, -7.5 - bob, 1, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = pal.body;
      c.beginPath();
      c.arc(6.5, -12.5 - bob, 3, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#f2b5bf";
      c.beginPath();
      c.arc(6.5, -12.5 - bob, 1.7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#1f1a19";
      c.beginPath();
      c.arc(10.5, -9.5 - bob, 0.9, 0, Math.PI * 2);
      c.fill();
    } else {
      const flying = prey.mode === "fly";
      const hop = !flying && prey.moving ? Math.abs(Math.sin(prey.phase * 0.9)) * 3 : 0;
      if (!flying) {
        c.strokeStyle = "#c8864a";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-1, -5 - hop);
        c.lineTo(-1, 0);
        c.moveTo(3, -5 - hop);
        c.lineTo(3, 0);
        c.stroke();
      }
      c.fillStyle = pal.dark;
      c.beginPath();
      c.moveTo(-6, -9 - hop);
      c.lineTo(-14, -12 - hop);
      c.lineTo(-13, -6 - hop);
      c.closePath();
      c.fill();
      c.fillStyle = pal.body;
      c.beginPath();
      c.ellipse(0, -9 - hop, 7.5, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = pal.belly;
      c.beginPath();
      c.ellipse(1.5, -7.5 - hop, 5, 3.2, 0, 0, Math.PI * 2);
      c.fill();
      c.save();
      c.translate(-1, -10 - hop);
      c.rotate(flying ? Math.sin(prey.phase * 3) * 0.9 - 0.5 : 0.1);
      c.fillStyle = pal.dark;
      c.beginPath();
      c.ellipse(-2, 0, 6, 2.8, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.fillStyle = pal.body;
      c.beginPath();
      c.arc(6, -14 - hop, 4.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#f08a2c";
      c.beginPath();
      c.moveTo(9.5, -14.8 - hop);
      c.lineTo(13.5, -13.6 - hop);
      c.lineTo(9.5, -12.4 - hop);
      c.closePath();
      c.fill();
      c.fillStyle = "#1f1a19";
      c.beginPath();
      c.arc(7.5, -15 - hop, 0.9, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    if (holeOpen > 0.02) {
      c.fillStyle = "#6e4b30";
      c.beginPath();
      c.ellipse(-7 * holeOpen, 2.4, 5.2 * holeOpen, 2.2 * holeOpen, 0, 0, Math.PI * 2);
      c.ellipse(7 * holeOpen, 2.4, 5.2 * holeOpen, 2.2 * holeOpen, 0, 0, Math.PI * 2);
      c.ellipse(0, 3.2, 6 * holeOpen, 2 * holeOpen, 0, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < prey.dirt.length; i++) {
      const d = prey.dirt[i];
      c.fillStyle = i % 2 === 0 ? "#6b472d" : "#8c6141";
      c.beginPath();
      c.arc(d.x, d.y, 1.8, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  function detectDarkTheme() {
    const docEl = document.documentElement;
    if (
      docEl.classList.contains("dark") ||
      docEl.getAttribute("data-theme") === "dark" ||
      (document.body &&
        (document.body.classList.contains("dark") ||
          document.body.getAttribute("data-theme") === "dark"))
    ) {
      return true;
    }
    const candidates = [document.body, docEl];
    for (const el of candidates) {
      if (!el) continue;
      const bg = getComputedStyle(el).backgroundColor;
      const m =
        bg &&
        bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
      if (!m) continue;
      const a = m[4] !== undefined ? Number(m[4]) : 1;
      if (a <= 0.1) continue;
      const lum =
        (Number(m[1]) * 299 + Number(m[2]) * 587 + Number(m[3]) * 114) / 1000;
      return lum < 115;
    }
    return false;
  }

  function drawSoftEllipse(c, cx, cy, rx, ry, peakAlpha) {
    const dark = state.darkTheme;
    const rgb = dark ? "0, 2, 6" : "18, 20, 18";
    const alpha = dark ? Math.min(0.62, peakAlpha * 2.55) : peakAlpha;
    c.save();
    c.translate(cx, cy);
    c.scale(rx, ry);
    const grad = c.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.6, `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function updateAirShadow(fox, isAir) {
    if (!isAir) {
      if (shadowEl.style.display !== "none") shadowEl.style.display = "none";
      return;
    }
    const vp = getFoxViewportPos();
    let under = null;
    for (const p of state.platforms) {
      if (p.top >= vp.y - 2 && vp.x >= p.left - 8 && vp.x <= p.right + 8) {
        under = p;
        break;
      }
    }
    if (!under) {
      if (shadowEl.style.display !== "none") shadowEl.style.display = "none";
      return;
    }
    const dh = Math.max(0, under.top - vp.y);
    if (dh >= 180) {
      if (shadowEl.style.display !== "none") shadowEl.style.display = "none";
      return;
    }
    const f = Math.max(0, 1 - dh / 180);
    const sw = 18 + 20 * f;
    const isText = under.kind === "text";
    const sh = isText ? 3 : 4.2;
    const dark = state.darkTheme;
    const rgb = dark ? "0,2,6" : "18,20,18";
    const rawAlpha = (isText ? 0.16 : 0.22) * f * f;
    const alpha = dark ? Math.min(0.62, rawAlpha * 2.45) : rawAlpha;

    shadowEl.style.display = "block";
    shadowEl.style.width = sw.toFixed(1) + "px";
    shadowEl.style.height = sh.toFixed(1) + "px";
    shadowEl.style.background = `radial-gradient(ellipse at center, rgba(${rgb},${alpha.toFixed(3)}) 0%, rgba(${rgb},${(alpha * 0.4).toFixed(3)}) 60%, rgba(${rgb},0) 100%)`;

    if (!under.fixed) {
      if (shadowEl.style.position !== "absolute") shadowEl.style.position = "absolute";
      shadowEl.style.left = (vp.x + window.scrollX - sw * 0.5).toFixed(2) + "px";
      shadowEl.style.top = (under.docTop - sh * 0.65).toFixed(2) + "px";
    } else {
      if (shadowEl.style.position !== "fixed") shadowEl.style.position = "fixed";
      shadowEl.style.left = (vp.x - sw * 0.5).toFixed(2) + "px";
      shadowEl.style.top = (under.top - sh * 0.65).toFixed(2) + "px";
    }
  }

  function drawFoxSprite() {
    const fox = state.fox;

    // Position the small sprite canvas in document space when grounded on a scrolled element,
    // or fixed space when airborne / on fixed nav/floor -> 0px scroll drift!
    if (fox.platform && !fox.platform.fixed && fox.mode !== "jump" && fox.mode !== "fall") {
      if (sprite.style.position !== "absolute") sprite.style.position = "absolute";
      sprite.style.left = (fox.docX - ORIGIN_X).toFixed(2) + "px";
      sprite.style.top = (fox.docY + fox.stepOffset - ORIGIN_Y).toFixed(2) + "px";
    } else {
      if (sprite.style.position !== "fixed") sprite.style.position = "fixed";
      sprite.style.left = (fox.x - ORIGIN_X).toFixed(2) + "px";
      sprite.style.top = (fox.y + fox.stepOffset - ORIGIN_Y).toFixed(2) + "px";
    }

    ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);

    const nph = fox.mode === "notif" ? fox.notifPhase : null;
    const isBrace = fox.mode === "brace" && fox.braceCrouched;
    const isSlip = fox.mode === "slip";
    const isMoving =
      (fox.mode === "walk" ||
        fox.mode === "chase" ||
        fox.mode === "hunt" ||
        fox.mode === "skid" ||
        (fox.mode === "brace" && !fox.braceCrouched) ||
        nph === "go") &&
      Math.abs(fox.vx) > 4;
    const isAir = fox.mode === "jump" || fox.mode === "fall";
    const isSit = fox.mode === "sit" || nph === "sit" || nph === "scratch";
    const isSniff = fox.mode === "sniff" || nph === "sniff";
    const isScratch = nph === "scratch";
    const isFaint = fox.mode === "faint";
    const surfKind = fox.platform ? fox.platform.kind || "edge" : "floor";

    updateAirShadow(fox, isAir);

    const bob = isMoving
      ? Math.abs(Math.sin(fox.walkPhase * 2)) * 3.0
      : isAir || isFaint || isSlip
      ? 0
      : isBrace
      ? Math.sin(state.elapsed * 14) * 0.55
      : Math.sin(state.elapsed * 2.2) * 0.7;

    ctx.save();
    ctx.translate(ORIGIN_X, ORIGIN_Y);
    ctx.scale(fox.dir, 1);

    if (isAir) {
      const airPitch = Math.max(-0.4, Math.min(0.42, fox.vy / 750));
      ctx.rotate(airPitch);
    } else {
      const shadowProfile =
        surfKind === "text"
          ? { cy: -0.6, ry: 1.5, a: 0.14 }
          : surfKind === "edge"
            ? { cy: -0.5, ry: 1.9, a: 0.18 }
            : { cy: -0.4, ry: 2.3, a: 0.22 };
      const scx = isFaint ? 2 : isSit ? -2 : isSniff || isBrace ? 4 : isSlip ? 1 : 0;
      const srx = isFaint ? 25 : isSit ? 17 : isSniff || isBrace ? 19 : isSlip ? 21 : 18.5;
      drawSoftEllipse(ctx, scx, shadowProfile.cy, srx, shadowProfile.ry, shadowProfile.a);
    }

    if (isFaint) {
      // Sprawled fainted fox pose flush on surface + spinning dizzy stars/kunang-kunang
      const twitch = Math.sin(fox.faintPhase * 2.2) * 0.6;
      drawSoftEllipse(
        ctx,
        2,
        -0.15,
        20,
        1.1,
        surfKind === "text" ? 0.2 : 0.28
      );

      // Limp far legs stretched out resting on ground
      ctx.strokeStyle = "#9c3b15";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-15, -6);
      ctx.lineTo(-27, -2);
      ctx.moveTo(11, -6);
      ctx.lineTo(22, -2);
      ctx.stroke();

      // Drooped tail resting cleanly on ground
      ctx.save();
      ctx.translate(-17, -7);
      ctx.rotate(0.14 + Math.sin(fox.faintPhase * 0.8) * 0.05);
      ctx.fillStyle = "#d95d24";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-13, -7, -27, -4, -32, 3);
      ctx.bezierCurveTo(-24, 9, -11, 8, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff6eb";
      ctx.beginPath();
      ctx.moveTo(-23, -1);
      ctx.bezierCurveTo(-29, 0, -32, 2, -32, 3);
      ctx.bezierCurveTo(-29, 7, -25, 8, -21, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Flattened torso
      ctx.save();
      ctx.translate(0, -8.8 + twitch * 0.3);
      ctx.fillStyle = "#df6328";
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 8.4, 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff5e6";
      ctx.beginPath();
      ctx.ellipse(14, 2.0, 7.2, 4.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Limp near legs & sole-rimmed paws flush at y = 0
      ctx.strokeStyle = "#df6328";
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(-11, -5.2);
      ctx.lineTo(-21, -2);
      ctx.moveTo(13, -5.2);
      ctx.lineTo(25, -2);
      ctx.stroke();
      ctx.fillStyle = "#fff6e9";
      ctx.strokeStyle = "rgba(44, 32, 26, 0.52)";
      ctx.lineWidth = 0.9;
      for (const px of [-22, 26]) {
        ctx.beginPath();
        ctx.ellipse(px, -1.7, 2.8, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(px, -1.7, 2.8, 1.5, 0, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.stroke();
      }

      // Head slumped forward on surface
      ctx.save();
      ctx.translate(18, -11.5 + twitch * 0.4);
      ctx.rotate(0.24);
      ctx.fillStyle = "#a34018";
      ctx.beginPath();
      ctx.moveTo(-2, -6);
      ctx.lineTo(2, -17);
      ctx.lineTo(7, -7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#e3682b";
      ctx.beginPath();
      ctx.ellipse(1.5, 0, 10.8, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(7, -3.5);
      ctx.lineTo(18.5, 1.2);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fff6eb";
      ctx.beginPath();
      ctx.moveTo(1, 2);
      ctx.quadraticCurveTo(8, 2, 16, 2.5);
      ctx.quadraticCurveTo(8, 8.5, -2, 6.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#df6328";
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(-5, -17);
      ctx.lineTo(1, -5.5);
      ctx.closePath();
      ctx.fill();

      // Nose & cute dizzy tongue
      ctx.fillStyle = "#1f1a19";
      ctx.beginPath();
      ctx.arc(18.2, 1.2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f2798f";
      ctx.beginPath();
      ctx.ellipse(13, 6.2, 3.2, 1.8, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Dizzy X eye
      ctx.strokeStyle = "#1f1a19";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(5, -4);
      ctx.lineTo(9.2, 0.2);
      ctx.moveTo(9.2, -4);
      ctx.lineTo(5, 0.2);
      ctx.stroke();
      ctx.restore();

      // Orbiting dizzy stars & kunang-kunang sparks above head
      const orbitCenterX = 18;
      const orbitCenterY = -28;
      const fade = Math.min(1, fox.timer / 0.45);
      ctx.save();
      ctx.globalAlpha = fade;
      for (let i = 0; i < 4; i++) {
        const ang = fox.faintPhase + (i * Math.PI) / 2;
        const sx = orbitCenterX + Math.cos(ang) * 16;
        const sy = orbitCenterY + Math.sin(ang) * 5;
        const sc = 0.78 + 0.25 * Math.sin(ang);

        // Warm kunang-kunang glow halo
        ctx.fillStyle = "rgba(255, 224, 92, 0.38)";
        ctx.beginPath();
        ctx.arc(sx, sy, 5.2 * sc, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 4-point star
        ctx.fillStyle = i % 2 === 0 ? "#ffd84d" : "#fff4a3";
        ctx.beginPath();
        const rOut = 4.2 * sc;
        const rIn = 1.5 * sc;
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? rOut : rIn;
          const a = (k * Math.PI) / 4 + fox.faintPhase * 0.6;
          const px = sx + Math.cos(a) * r;
          const py = sy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();
      return;
    }

    // Solve ground-locked leg kinematics so planted paws always press flush at y = 0
    const buildLeg = (hx, hy, phase, col, front, far) => {
      let hipY = hy - bob * 0.5;
      let kx;
      let ky;
      let ax;
      let ay;
      let pawX;
      let pawY;
      let pawRx = 3.0;
      let grounded = false;

      if (isAir) {
        pawX = hx + (front ? 6.5 : -7.5);
        pawY = -4.8;
        ax = pawX - 1.2;
        ay = pawY - 0.8;
        kx = (hx + ax) * 0.5 + (front ? -1.5 : 1.5);
        ky = (hipY + ay) * 0.5;
      } else if (isSlip) {
        const wob = Math.sin(state.elapsed * 32 + (far ? 1.8 : 0)) * 2.2;
        hipY = -14.5;
        if (front) {
          pawX = hx + 8.5 + wob * 0.7;
          pawY = far ? -4.5 + Math.abs(wob) : -1.75;
          ax = pawX - 1.4;
          ay = pawY - 0.6;
          kx = (hx + ax) * 0.5 - 1.2;
          ky = (hipY + ay) * 0.5;
          grounded = !far;
        } else {
          pawX = hx - 3.5 + wob;
          pawY = far ? -1.75 : -4.2 - Math.abs(wob) * 0.5;
          ax = pawX - 0.8;
          ay = pawY - 0.7;
          kx = (hx + ax) * 0.5 + 2.0;
          ky = (hipY + ay) * 0.5;
          grounded = far;
        }
      } else if (isBrace) {
        if (front) {
          hipY = -13.5 - bob * 0.6;
          pawX = hx + 2.8;
          pawY = -1.75;
          ax = pawX - 1.4;
          ay = pawY - 0.8;
          kx = hx - 3.2;
          ky = -8.5;
          grounded = true;
        } else {
          hipY = -17.5 - bob * 0.4;
          pawX = hx - 2.0;
          pawY = -1.75;
          ax = pawX - 1.0;
          ay = pawY - 0.8;
          kx = hx + 2.4;
          ky = -9.5;
          grounded = true;
        }
      } else if (isSit) {
        if (!front) {
          hipY = -11.5 - bob * 0.25;
          kx = hx + 7.2;
          ky = -5.4;
          pawX = hx + 5.2;
          pawY = -1.75;
          ax = pawX - 1.8;
          ay = -2.2;
          pawRx = 3.3;
          grounded = true;
        } else if (isScratch && !far) {
          hipY = -18.0 - bob * 0.35;
          pawX = hx + 7.5 + Math.sin(state.elapsed * 24) * 2.5;
          pawY = -7.5 + Math.cos(state.elapsed * 24) * 2.8;
          ax = pawX - 1.0;
          ay = pawY + 0.3;
          kx = (hx + ax) * 0.5 - 1.2;
          ky = (hipY + ay) * 0.5 + 1.5;
        } else {
          hipY = -18.0 - bob * 0.35;
          pawX = hx + 1.6;
          pawY = -1.75;
          ax = pawX - 1.2;
          ay = pawY - 0.8;
          kx = (hx + ax) * 0.5 - 1.5;
          ky = (hipY + ay) * 0.5;
          grounded = true;
        }
      } else {
        const stride = isMoving ? Math.sin(phase) * 7.2 : 0;
        const lift = isMoving ? Math.max(0, -Math.cos(phase)) * 5.2 : 0;
        pawX = hx + stride + (isSniff ? 1 : 0);
        pawY = -1.75 - lift;
        ax = pawX - 1.2;
        ay = pawY - 0.8;
        kx = (hx + ax) * 0.5 + (front ? -1.6 - stride * 0.15 : 1.6 - stride * 0.1);
        ky = (hipY + ay) * 0.5 + (front ? 0 : 0.4);
        grounded = lift < 0.8;
      }

      return { hx, hipY, kx, ky, ax, ay, pawX, pawY, pawRx, col, far, grounded };
    };

    const legFarBack = buildLeg(-11.5, -18.5, fox.walkPhase + Math.PI * 1.35, "#9c3b15", false, true);
    const legFarFront = buildLeg(10.8, -18.5, fox.walkPhase + Math.PI, "#9c3b15", true, true);
    const legNearBack = buildLeg(-9.0, -18.5, fox.walkPhase + Math.PI * 0.35, "#df6328", false, false);
    const legNearFront = buildLeg(12.8, -18.5, fox.walkPhase, "#df6328", true, false);

    if (!isAir) {
      const contactA = surfKind === "text" ? 0.22 : surfKind === "edge" ? 0.28 : 0.32;
      for (const l of [legFarBack, legFarFront, legNearBack, legNearFront]) {
        if (l.grounded) drawSoftEllipse(ctx, l.pawX, -0.05, l.pawRx + 0.9, 0.9, contactA);
      }
    }

    const renderLeg = (l) => {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = l.col;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(l.hx, l.hipY);
      ctx.lineTo(l.kx, l.ky);
      ctx.stroke();

      ctx.strokeStyle = "#241f1f";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(l.kx, l.ky);
      ctx.lineTo(l.ax, l.ay);
      ctx.stroke();

      ctx.fillStyle = l.far ? "#ede0ce" : "#fff6e9";
      ctx.beginPath();
      ctx.ellipse(l.pawX, l.pawY, l.pawRx, 1.55, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = l.far ? "rgba(44, 32, 26, 0.38)" : "rgba(44, 32, 26, 0.54)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(l.pawX, l.pawY, l.pawRx, 1.55, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.restore();
    };

    renderLeg(legFarBack);
    renderLeg(legFarFront);

    // Tail
    ctx.save();
    ctx.translate(
      -18,
      (isSit ? -12.5 : isSlip ? -14.5 : isBrace ? -18.5 : -19.5) - bob
    );
    ctx.rotate(
      (isSit ? 0.35 : isAir ? -0.35 : isSlip ? -0.58 : isBrace ? -0.52 : -0.18) +
        Math.sin(fox.tailPhase) * 0.2
    );
    ctx.fillStyle = "#d95d24";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-14, -10, -29, -8, -34, 2);
    ctx.bezierCurveTo(-27, 10, -12, 9, 0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff6eb";
    ctx.beginPath();
    ctx.moveTo(-25, -3);
    ctx.bezierCurveTo(-31, -2, -34, 1, -34, 2);
    ctx.bezierCurveTo(-31, 6, -27, 8, -23, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Torso
    ctx.save();
    ctx.translate(
      isSlip ? -2 : isBrace ? 1.5 : 0,
      (isSit ? -17.5 : isSlip ? -16.5 : isBrace ? -16.2 : -20) - bob
    );
    ctx.rotate(
      isSit
        ? -0.3
        : isSniff
          ? 0.2
          : isBrace
            ? 0.28
            : isSlip
              ? -0.36 + Math.sin(state.elapsed * 26) * 0.08
              : 0
    );
    ctx.fillStyle = "#df6328";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff5e6";
    ctx.beginPath();
    ctx.ellipse(14, 2.5, 7.2, 5.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    renderLeg(legNearBack);
    renderLeg(legNearFront);

    // Head
    ctx.save();
    ctx.translate(
      isSit ? 15 : isBrace ? 20.5 : isSlip ? 14 : 18.5,
      (isSit ? -31.5 : isSniff ? -20.5 : isBrace ? -19 : isSlip ? -25.5 : -29) - bob
    );
    ctx.rotate(isSniff ? 0.45 : isBrace ? 0.5 : isSlip ? -0.22 : 0);
    ctx.fillStyle = "#a34018";
    ctx.beginPath();
    ctx.moveTo(-2, -7);
    ctx.lineTo(2.5, -20);
    ctx.lineTo(8, -8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e3682b";
    ctx.beginPath();
    ctx.ellipse(1.5, 0, 11, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7, -3.5);
    ctx.lineTo(19, 1.2);
    ctx.lineTo(8, 5.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fff6eb";
    ctx.beginPath();
    ctx.moveTo(1, 2);
    ctx.quadraticCurveTo(8, 2, 16.5, 2.5);
    ctx.quadraticCurveTo(8, 9, -2, 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#df6328";
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(-4.5, -20);
    ctx.lineTo(1.5, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1f1a19";
    ctx.beginPath();
    ctx.arc(18.5, 1.2, 2, 0, Math.PI * 2);
    ctx.fill();

    if (isSlip) {
      ctx.fillStyle = "#fffdf8";
      ctx.beginPath();
      ctx.arc(7, -2.2, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1f1a19";
      ctx.beginPath();
      ctx.arc(7.5, -2.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (fox.blinking) {
      ctx.strokeStyle = "#1f1a19";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(5, -2);
      ctx.lineTo(9, -2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(7, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (isSlip) {
      ctx.fillStyle = "#e0522b";
      ctx.fillRect(14, -49, 2.6, 8);
      ctx.beginPath();
      ctx.arc(15.3, -38.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < fox.slipPuffs.length; i++) {
      const sf = fox.slipPuffs[i];
      ctx.fillStyle = `rgba(218, 206, 188, ${Math.max(0, sf.life / sf.maxLife).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function resize() {
    const vp = getViewportSize();
    state.w = vp.w;
    state.h = vp.h;
    state.darkTheme = detectDarkTheme();
    syncSpriteDpr();
    scanPlatforms();
    if (state.fox) syncGroundedFox();
  }

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, select, textarea")) return;
    if (state.fox.mode === "faint") return;
    const x = e.clientX;
    const y = e.clientY;
    const vp = getFoxViewportPos();

    const hitPlat = state.platforms.find(
      (p) => Math.abs(p.top - y) < 64 && x >= p.left - 20 && x <= p.right + 20
    );

    if (hitPlat && hitPlat !== state.fox.platform) {
      const dy = hitPlat.top - vp.y;
      if (dy >= -255 && Math.abs(x - vp.x) <= 340) {
        launchJumpTo(hitPlat, x);
      } else {
        // Too high or too far: fox tries to leap anyway, falls short, and faints on landing
        const fox = state.fox;
        fox.x = vp.x;
        fox.y = vp.y;
        fox.peakY = vp.y;
        fox.intendedKey = hitPlat.key;
        fox.intendedTop = hitPlat.top;
        fox.isIntentionalJump = true;
        fox.willFaintOnLand = false;
        fox.dir = x >= vp.x ? 1 : -1;
        fox.vx = Math.max(-240, Math.min(240, (x - vp.x) * 1.1));
        fox.vy = -720;
        fox.mode = "jump";
        fox.platform = null;
        fox.jumpCooldown = 3.2;
      }
    } else if (state.fox.platform && Math.abs(y - vp.y) < 70) {
      state.fox.targetX = x;
      state.fox.mode = "walk";
    }
  });

  function flingFoxFromScroll(directionSign) {
    const fox = state.fox;
    if (!fox || fox.mode === "faint") return;

    const vp = getFoxViewportPos();
    fox.x = Math.max(ORIGIN_X, Math.min(state.w - ORIGIN_X, vp.x));
    fox.y = Math.max(state.topBound, Math.min(state.floorY, vp.y));
    fox.platform = null;
    fox.mode = "jump";
    fox.isIntentionalJump = false;
    fox.willFaintOnLand = true;
    fox.peakY = fox.y;
    fox.intendedKey = null;
    fox.vx = (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 80);
    // Keep upward float bounded if fox is already near top of screen
    const maxLift = fox.y < 140 ? -240 : directionSign > 0 ? -430 : -390;
    fox.vy = maxLift;
    fox.jumpCooldown = 2.4;
  }

  function handleScrollEvent() {
    const now = performance.now();
    const curY = window.scrollY;
    const dy = curY - state.lastScrollY;
    state.lastScrollY = curY;

    if (dy !== 0) {
      if (
        now - state.burstStart > 110 ||
        (state.burstDy !== 0 && Math.sign(dy) !== Math.sign(state.burstDy))
      ) {
        state.burstStart = now;
        state.burstDy = dy;
      } else {
        state.burstDy += dy;
      }

      if (Math.abs(state.burstDy) >= 65 && state.scrollLaunchCooldown <= 0) {
        const dirSign = Math.sign(state.burstDy);
        state.burstDy = 0;
        state.scrollLaunchCooldown = 1.8;
        scanPlatforms();
        flingFoxFromScroll(dirSign);
        renderFoxSprite();
        return;
      }
    }

    scanPlatforms();
    if (state.fox) {
      syncGroundedFox();
      renderFoxSprite();
    }
  }

  window.addEventListener("scroll", handleScrollEvent, { passive: true });

  window.addEventListener("pointermove", (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
    state.mouse.active = true;
    state.mouse.idleTimer = 7;
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    state.mouse.active = false;
  });

  window.addEventListener("resize", resize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resize);
    window.visualViewport.addEventListener("scroll", () => {
      scanPlatforms();
      if (state.fox) {
        syncGroundedFox();
        renderFoxSprite();
      }
    });
  }
  window.addEventListener("pagehide", saveState);
  window.addEventListener("beforeunload", saveState);

  mountCanvas();
  state.darkTheme = detectDarkTheme();
  syncSpriteDpr();
  resize();
  initEntities();

  let domScanTimer = 0;
  function scheduleDomRescan() {
    if (domScanTimer) return;
    domScanTimer = window.setTimeout(() => {
      domScanTimer = 0;
      state.darkTheme = detectDarkTheme();
      scanPlatforms();
      if (state.fox) syncGroundedFox();
    }, 120);
  }

  if (typeof MutationObserver !== "undefined") {
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.target === shadowEl) continue;
        scheduleDomRescan();
        break;
      }
    });
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
    }
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
  }

  let last = performance.now();
  let saveAcc = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const hideFox =
      window.location.pathname.startsWith("/datamining") ||
      document.documentElement.dataset.hideFox === "true";
    if (hideFox) {
      sprite.style.display = "none";
      shadowEl.style.display = "none";
      preySprite.style.display = "none";
      requestAnimationFrame(loop);
      return;
    }
    if (sprite.style.display === "none") {
      sprite.style.display = "block";
    }
    state.elapsed += dt;
    state.scrollLaunchCooldown = Math.max(0, state.scrollLaunchCooldown - dt);
    if (state.mouse.active) {
      state.mouse.idleTimer -= dt;
      if (state.mouse.idleTimer <= 0) state.mouse.active = false;
    }
    scanPlatforms();
    updateFox(dt);
    updatePrey(dt);
    renderFoxSprite();
    saveAcc += dt;
    if (saveAcc > 0.45) {
      saveAcc = 0;
      saveState();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
