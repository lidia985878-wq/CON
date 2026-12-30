/* ===== 戰鬥特效 =====
   只負責畫面，不碰數值。系統開啟「減少動態效果」時，整段動畫不播放。
   想調整熱鬧程度改 FX.density（0.5＝少一半、2＝加倍）。 */
(() => {
  const FX = { density: 1 };
  const ELEM = {
    fire:  { color: "#ff7a2f", bits: ["🔥", "✨", "🔸"], rise: -60, name: "烈焰" },
    water: { color: "#39a8ff", bits: ["💧", "🫧", "❄️"], rise: 50, name: "水流" },
    grass: { color: "#4fc46a", bits: ["🍃", "🌿", "🌸"], rise: 30, name: "葉刃" },
    none:  { color: "#ffd34d", bits: ["✨", "⭐", "💥"], rise: 0, name: "撞擊" }
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const later = (ms, fn) => setTimeout(fn, ms);

  function layerOf(stage) {
    let l = stage.querySelector(":scope > .bfx-layer");
    if (!l) { l = document.createElement("div"); l.className = "bfx-layer"; l.setAttribute("aria-hidden", "true"); stage.appendChild(l); }
    return l;
  }
  const card = (stage, side) => stage.querySelector(`[data-side="${side}"]`);
  function center(stage, side) {
    const a = stage.getBoundingClientRect(), r = card(stage, side).querySelector(".face").getBoundingClientRect();
    return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 };
  }
  /* 產生一個會自己消失的特效元素 */
  function spawn(stage, cls, at, frames, ms, text = "", color = "", delay = 0) {
    const e = document.createElement("span");
    e.className = "bfx " + cls; e.textContent = text;
    e.style.left = at.x + "px"; e.style.top = at.y + "px";
    if (color) e.style.setProperty("--c", color);
    layerOf(stage).appendChild(e);
    e.animate(frames, { duration: ms, delay, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" });
    later(ms + delay + 40, () => e.remove());
  }
  const T = (x, y, s = 1, r = 0) => `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${s}) rotate(${r}deg)`;

  /* 四散粒子 */
  function burst(stage, at, bits, n, dist = 70, gravity = 0) {
    for (let i = 0; i < Math.round(n * FX.density); i++) {
      const a = rand(0, Math.PI * 2), d = rand(dist * .4, dist), x = Math.cos(a) * d, y = Math.sin(a) * d;
      spawn(stage, "bfx-bit", at, [{ transform: T(0, 0, .4), opacity: 1 }, { transform: T(x, y, rand(.8, 1.3), rand(-180, 180)), opacity: 1, offset: .6 },
        { transform: T(x * 1.15, y + gravity, .4, rand(-240, 240)), opacity: 0 }], rand(500, 850), pick(bits));
    }
  }
  /* 往上飄的光點（回復、升級、蓄力） */
  function rise(stage, at, bits, n, spread = 45) {
    for (let i = 0; i < Math.round(n * FX.density); i++) {
      const x = rand(-spread, spread);
      spawn(stage, "bfx-bit", at, [{ transform: T(x, 40, .5), opacity: 0 }, { transform: T(x * .8, 0, 1.1), opacity: 1, offset: .4 }, { transform: T(x * .6, -60, .6), opacity: 0 }],
        rand(700, 1000), pick(bits), "", i * 45);
    }
  }
  /* 向中心聚集（蓄力、集氣） */
  function gather(stage, at, bits, n) {
    for (let i = 0; i < Math.round(n * FX.density); i++) {
      const a = rand(0, Math.PI * 2), d = rand(60, 100);
      spawn(stage, "bfx-bit", at, [{ transform: T(Math.cos(a) * d, Math.sin(a) * d, 1.2), opacity: 0 }, { opacity: 1, offset: .3 }, { transform: T(0, 0, .2), opacity: 0 }],
        600, pick(bits), "", i * 35);
    }
  }
  const ring = (stage, at, color, delay = 0, size = 1.6) => spawn(stage, "bfx-ring", at,
    [{ transform: T(0, 0, .15), opacity: .95 }, { transform: T(0, 0, size), opacity: 0 }], 520, "", color, delay);
  const beam = (stage, at, color) => spawn(stage, "bfx-beam", at,
    [{ transform: T(0, -30, 1) + " scaleX(.1)", opacity: 0 }, { transform: T(0, -30, 1), opacity: .85, offset: .3 }, { transform: T(0, -30, 1) + " scaleX(1.5)", opacity: 0 }], 800, "", color);
  const slash = (stage, at, angle, delay = 0) => spawn(stage, "bfx-slash", at,
    [{ transform: T(0, 0, 1, angle) + " scaleX(0)", opacity: 1 }, { transform: T(0, 0, 1, angle) + " scaleX(1.2)", opacity: 1, offset: .45 }, { transform: T(0, 0, 1, angle) + " scaleX(1.4)", opacity: 0 }], 320, "", "", delay);
  const banner = (stage, text, cls = "", ms = 900, color = "") => {
    const r = stage.getBoundingClientRect();
    spawn(stage, "bfx-banner " + cls, { x: r.width / 2, y: r.height * .3 },
      [{ transform: T(-120, 0, 1.3), opacity: 0 }, { transform: T(0, 0, 1), opacity: 1, offset: .2 }, { transform: T(0, 0, 1.04), opacity: 1, offset: .8 }, { transform: T(90, 0, .9), opacity: 0 }], ms, text, color);
  };
  const shake = (el, power) => el.animate([0, -1, 1, -.7, .7, -.3, 0].map((v, i) => ({ transform: `translate(${v * power}px, ${(i % 2 ? 1 : -1) * Math.abs(v) * power * .4}px)` })), { duration: 380 });
  /* 單次柔和閃光，不連續閃爍 */
  const flash = (stage, color) => {
    const r = stage.getBoundingClientRect();
    spawn(stage, "bfx-flash", { x: r.width / 2, y: r.height / 2 }, [{ transform: T(0, 0), opacity: 0 }, { transform: T(0, 0), opacity: .35, offset: .2 }, { transform: T(0, 0), opacity: 0 }], 450, "", color);
  };

  function impact(stage, ev, to) {
    const at = center(stage, to), el = ELEM[ev.elem] || ELEM.none, big = ev.style === "ultra" || ev.style === "burst";
    const mult = ev.elem ? monMult(ev.elem, card(stage, to).dataset.type) : 1;
    ring(stage, at, el.color);
    burst(stage, at, el.bits, big ? 22 : ev.elem ? 12 : 7, big ? 110 : 70, el.rise);
    if (ev.style === "pierce") { burst(stage, at, ["🛡️", "🔩", "▪️"], 8, 80, 60); slash(stage, at, 70); }
    if (ev.style === "hit" || ev.style === "atk" || ev.style === "a1") { slash(stage, at, -35); slash(stage, at, 35, 90); }
    if (ev.style === "a1" || ev.style === "a4") [0, 1, 2].forEach(i => slash(stage, at, -60 + i * 40, i * 80));
    if (ev.elem === "fire") beam(stage, at, el.color);
    if (ev.elem === "water") [110, 220].forEach(d => ring(stage, at, el.color, d, 2));
    if (big) { flash(stage, el.color); ring(stage, at, "#fff", 120, 2.4); shake(stage, 12); }
    else shake(card(stage, to), ev.crit ? 9 : 4);
    if (ev.crit) { banner(stage, "CRITICAL!", "bfx-crit", 700); burst(stage, at, ["⭐", "💫"], 8, 95); shake(stage, 8); }
    if (mult > 1) later(160, () => banner(stage, "效果絕佳！", "bfx-good", 750));
  }

  /* 每個戰鬥事件先經過這裡；需要先演完的（必殺技字幕）才讓主流程等待 */
  FX.play = async function (ev, stage) {
    try {
      if (ev.t === "atk") {
        const from = ev.side, to = from === "me" ? "foe" : "me", a = center(stage, from), el = ELEM[ev.elem] || ELEM.none;
        const big = ev.style === "ultra" || ev.style === "burst", skill = typeof SKILLS !== "undefined" && SKILLS[ev.style];
        if (big) {
          gather(stage, a, el.bits, 16); ring(stage, a, el.color, 250);
          banner(stage, ev.style === "burst" ? "⚠️ 重擊！" : ULTRA[card(stage, from).dataset.type][0], "bfx-ultra", 1000, el.color);
          await wait(650);
        } else if (skill || ev.style === "skill") {
          banner(stage, skill ? skill.name : (ev.elem ? MON_SKILL[ev.elem] : "招式"), "bfx-skill", 700, el.color);
          gather(stage, a, el.bits, 8); await wait(250);
        }
        const z = center(stage, to); // 飛行軌跡的殘影
        for (let i = 1; i <= Math.round((big ? 14 : 6) * FX.density); i++) {
          const p = i / 14;
          spawn(stage, "bfx-bit", { x: a.x + (z.x - a.x) * (big ? p : i / 6), y: a.y + (z.y - a.y) * (big ? p : i / 6) - 26 * Math.sin(Math.PI * (big ? p : i / 6)) },
            [{ transform: T(0, 0, 1), opacity: .9 }, { transform: T(rand(-10, 10), rand(-14, 14), .2), opacity: 0 }], 320, pick(el.bits), "", 150 + i * (big ? 28 : 55));
        }
        later(big ? 790 : 500, () => stage.isConnected && impact(stage, ev, to));
        return;
      }
      const me = () => center(stage, "me"), foe = () => center(stage, "foe");
      if (ev.t === "guard") { [0, 130, 260].forEach(d => ring(stage, me(), "#7fd4ff", d, 1.3)); burst(stage, me(), ["🔷", "✨"], 8, 55); }
      else if (ev.t === "focus") { gather(stage, me(), ["⚡", "🌀", "✨"], 16); later(500, () => { ring(stage, me(), "#ffd34d"); banner(stage, "能量 UP！", "bfx-good", 700); }); }
      else if (ev.t === "heal") { rise(stage, me(), ["💚", "✨", "🍀"], ev.team ? 16 : 9, ev.team ? 90 : 45); ring(stage, me(), "#5fe08a"); if (ev.team) flash(stage, "#5fe08a"); }
      else if (ev.t === "foeheal") { rise(stage, foe(), ["💚", "✨"], 8); ring(stage, foe(), "#5fe08a"); }
      else if (ev.t === "burn") { rise(stage, foe(), ["🔥"], 7, 30); }
      else if (ev.t === "selfburn") { rise(stage, me(), ["🔥"], 7, 30); }
      else if (ev.t === "charge") { gather(stage, foe(), ["⚡", "🔶", "✨"], 20); [200, 450].forEach(d => ring(stage, foe(), "#ffcc33", d)); banner(stage, "對手蓄力中…", "bfx-warn", 800); }
      else if (ev.t === "stun") { flash(stage, "#ffe566"); shake(stage, 8); banner(stage, "打斷成功！", "bfx-good", 850); burst(stage, foe(), ["💫", "⭐"], 12, 70); }
      else if (ev.t === "miss") { burst(stage, me(), ["💦", "❓"], 6, 45, 40); banner(stage, "MISS", "bfx-miss", 650); }
      else if (ev.t === "ko" || ev.t === "foeko") { const at = ev.t === "ko" ? me() : foe(); burst(stage, at, ["💨", "☁️"], 12, 60, -30); ring(stage, at, "#aab4c4"); shake(stage, 7); }
      else if (ev.t === "swap") { later(20, () => { beam(stage, me(), "#9fd8ff"); ring(stage, me(), "#fff", 100); burst(stage, me(), ["✨", "⭐"], 10, 65); }); }
      else if (ev.t === "foe") {
        const rare = () => isRare(battle?.foe?.id);
        beam(stage, foe(), "#c9a3ff");
        later(80, () => { ring(stage, foe(), "#c9a3ff"); burst(stage, foe(), ["✨", "🌟"], 12, 75); banner(stage, rare() ? "★ 稀有夥伴現身！" : "下一位對手！", rare() ? "bfx-rare" : "bfx-warn", 900); });
        if (rare()) later(350, () => { flash(stage, "#ffd34d"); rise(stage, foe(), ["⭐", "👑", "✨"], 16, 70); });
      }
      else if (ev.t === "throw" && ev.ok) { later(1500, () => { burst(stage, foe(), ["🎊", "💖", "⭐"], 24, 110, 70); ring(stage, foe(), "#ff8fc7"); }); }
      else if (ev.t === "win") {
        banner(stage, "VICTORY!", "bfx-ultra", 1200, "#ffb300");
        const w = stage.getBoundingClientRect().width;
        for (let i = 0; i < Math.round(36 * FX.density); i++) spawn(stage, "bfx-bit", { x: rand(0, w), y: 0 },
          [{ transform: T(0, -20), opacity: 1 }, { transform: T(rand(-40, 40), rand(150, 260), 1, rand(-360, 360)), opacity: 0 }], rand(900, 1400), pick(["🎊", "🎉", "⭐", "✨"]), "", rand(0, 350));
      }
      else if (ev.t === "lose") { banner(stage, "下次再挑戰！", "bfx-miss", 1100); rise(stage, me(), ["💧"], 5, 30); }
      else if (ev.t === "levelup") { beam(stage, me(), "#ffd34d"); rise(stage, me(), ["⭐", "✨", "⬆️"], 16); ring(stage, me(), "#ffd34d", 200, 2); }
    } catch (e) { console.warn("battle fx", e); } // 特效出錯不能影響對戰
  };
  window.BattleFX = FX;

  /* 狀態光環、稀有金框、低血量提示：每次重畫後套用 */
  addEventListener("DOMContentLoaded", () => {
    const draw = renderBattle;
    renderBattle = function () {
      draw();
      const b = battle, view = document.getElementById("otherView");
      if (!b) return;
      const set = (side, flags) => { const c = view.querySelector(`.mon[data-side="${side}"]`); if (c) Object.entries(flags).forEach(([k, v]) => c.classList.toggle("bfx-" + k, !!v)); };
      const me = b.team[b.shown ?? b.cur];
      set("me", { burn: me.burn, weak: me.weak, expose: me.expose, danger: me.hp > 0 && me.hp / me.max <= .25, ready: b.energy >= 3 });
      set("foe", { burn: b.burn, weak: b.weak, expose: b.expose, rare: isRare(b.foe.id), charge: b.intent === "charge" || b.intent === "burst" });
    };
  });

  const css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "css/battle-fx.css";
  document.head.appendChild(css);
})();
