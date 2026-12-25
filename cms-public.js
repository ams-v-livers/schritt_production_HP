/* Read-only public CMS adapter.
   It never reads the ADMIN/private table, and never embeds an admin token.
   Static data.js remains available if Supabase is not configured/reachable. */
const CMS_PUBLIC_PRESETS = {
  orange: ["#ff9700","#ffc36e"], pink: ["#ff7898","#ffc0cf"],
  purple: ["#735ee9","#b498ff"], blue: ["#2b70aa","#163d70"],
  aqua: ["#4fb9ca","#a9ebef"], green: ["#72b891","#c4e7cc"],
  yellow: ["#f0be3f","#ffe7a1"], red: ["#e65e5e","#ffaaa1"]
};
let cmsPublicBackgrounds = [];

function cmsSafeColor(value, fallback) {
  return /^#[\da-fA-F]{6}$/.test(value || "") ? value : fallback;
}
function cmsSafeImageURL(value) {
  if (typeof value !== "string") return "";
  if (/^https:\/\//i.test(value) || /^\.\/[^"'<>]+$/.test(value)) return value;
  return "";
}
function cmsSafeURL(value) {
  if (typeof value !== "string") return "#";
  if (/^https:\/\//i.test(value) || /^#[A-Za-z0-9_-]*$/.test(value)) return value;
  return "#";
}
function cmsEscapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
}
function cmsBackgroundCSS(t) {
  const bg = t.background || {};
  if (bg.mode === "image") {
    const selected = cmsPublicBackgrounds.find(x => x.id === bg.imageId);
    const url = cmsSafeImageURL(selected?.image);
    if (url) {
      const safe = url.replace(/["'<>\\s()]/g,
        ch => "%" + ch.charCodeAt(0).toString(16).padStart(2, "0"));
      return `background-image:url('${safe}');background-size:cover;background-position:center;`;
    }
  }
  let colors = [t.colorA || "#ff9700", t.colorB || "#ffc36e"];
  if (bg.mode === "custom") colors = [bg.main, bg.sub];
  else if (bg.mode === "preset") colors = CMS_PUBLIC_PRESETS[bg.preset] || colors;
  // Legacy and auto mode fall back to the talent's registered colors.
  return `background:linear-gradient(145deg,${cmsSafeColor(colors[0],"#ff9700")},${cmsSafeColor(colors[1],"#ffc36e")});`;
}
function cmsImageTag(t, imageOverride = "") {
  const image = cmsSafeImageURL(imageOverride || t.image);
  if (!image) return "";
  const s = t.imageSettings || {};
  const scale = Math.max(60, Math.min(220, Number(s.scale) || 100));
  const x = Math.max(0, Math.min(100, Number(s.positionX ?? 50)));
  const y = Math.max(0, Math.min(100, Number(s.positionY ?? 50)));
  const full = s.imageMode === "full";
  return `<img class="cms-public-image${full ? ' cms-public-full' : ''}"
    src="${cmsEscapeHtml(image)}" alt="${cmsEscapeHtml(t.name)}"
    loading="lazy"
    style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) scale(${scale/100});">`;
}
function cmsLegacyOrNewId(value) {
  return /^\d+$/.test(String(value)) ? Number(value) : String(value);
}

async function cmsHydratePublicContent() {
  const cfg = window.CMS_CONFIG || {};
  if (!/^https:\/\/[^/]+\.supabase\.co\/?$/.test(cfg.url || "") ||
      !cfg.publishableKey || cfg.active !== true) return false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const endpoint = cfg.url.replace(/\/$/, "") +
      "/rest/v1/cms_public_state?id=eq.main&select=content";
    const response = await fetch(endpoint, {
      headers: { apikey: cfg.publishableKey, Accept: "application/json" },
      signal: controller.signal
    });
    if (!response.ok) throw new Error("CMS API HTTP " + response.status);
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows[0]?.content) {
      throw new Error("CMSの公開データがまだありません");
    }
    const c = rows[0].content;
    if (!Array.isArray(c.talents) || !Array.isArray(c.news) || !Array.isArray(c.events))
      throw new Error("CMS snapshot format invalid");
    cmsPublicBackgrounds = Array.isArray(c.backgrounds) ? c.backgrounds : [];
    TALENTS = c.talents.filter(t => t.published === true).map(t => {
      const b = t.background || {};
      const predefined = {
        sora:["#ff9700","#ffc36e"],rin:["#7a69ee","#b39bff"],
        mio:["#ff8965","#f45a75"],ren:["#4d91cb","#1b3a62"],
        luna:["#d076d3","#6958cc"]
      }[t.colorKey] || ["#ff9700","#ffc36e"];
      const palette = b.mode === "custom" ? [b.main,b.sub] :
        b.mode === "preset" ? CMS_PUBLIC_PRESETS[b.preset] || predefined : predefined;
      return {
        id: cmsLegacyOrNewId(t.id),
        name: String(t.name || ""),
        reading: String(t.reading || ""),
        type: t.type === "REAL" ? "REAL" : "V",
        platforms: Array.isArray(t.platforms) ? t.platforms : [],
        image: cmsSafeImageURL(t.image),
        colorA: cmsSafeColor(palette[0],predefined[0]),
        colorB: cmsSafeColor(palette[1],predefined[1]),
        shortDescription: String(t.message || ""),
        bio: String(t.bio || ""),
        links: Object.fromEntries(Object.entries(t.links || {})
          .map(([k,v]) => [k,cmsSafeURL(v)])),
        birthday: t.birthday || "",
        iriamGeneration: t.iriamGeneration || "",
        imageSettings: t.imageSettings || {},
        background: b,
        cmsManaged: true
      };
    });
    NEWS = c.news.filter(n => n.published === true).map(n => ({
      id: n.id, title: String(n.title || ""), category: String(n.category || "NEWS"),
      date: String(n.date || "").replaceAll("-", "."),
      url: cmsSafeURL(n.url), body: String(n.body || ""), image: cmsSafeImageURL(n.image)
    }));
    EVENTS = c.events.filter(e => e.published === true).map(e => ({
      id: e.id, platform: e.platform || (e.type === "office" ? "OFFICE" : ""),
      date: String(e.startDate || "").replaceAll("-", "."),
      status: String(e.status || "開催予定"),
      title: String(e.title || ""), description: String(e.description || ""),
      image: cmsSafeImageURL(e.image), url: cmsSafeURL(e.url)
    }));
    if (c.topLiver && c.topLiver.published === true && c.topLiver.talentId) {
      HERO_PICKUP = {
        talentId: cmsLegacyOrNewId(c.topLiver.talentId),
        image: cmsSafeImageURL(c.topLiver.image),
        label: "MONTHLY PICK UP",
        liveUrl: cmsSafeURL(c.topLiver.liveUrl),
        showProfileButton: true,
        showLiveButton: Boolean(c.topLiver.liveUrl),
        displayName: String(c.topLiver.displayName || ""),
        message: String(c.topLiver.message || "")
      };
    } else {
      HERO_PICKUP = { talentId: null, image:"", label:"MONTHLY PICK UP",
        liveUrl:"#", showProfileButton:false, showLiveButton:false };
    }
    return true;
  } catch (error) {
    // Once CMS is active, do NOT re-show pre-CMS static talents: a hidden
    // talent could otherwise reappear during an outage. Fail closed.
    console.warn("CMS取得失敗：公開中の掲載情報を一時的に非表示にしました。", error);
    TALENTS = [];
    NEWS = [];
    EVENTS = [];
    HERO_PICKUP = { talentId: null, image: "", label: "MONTHLY PICK UP",
      liveUrl: "#", showProfileButton: false, showLiveButton: false };
    return false;
  } finally { clearTimeout(timeout); }
}
