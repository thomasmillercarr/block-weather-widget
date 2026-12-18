// Block Weather: the Met Office forecast (UKV 2 km in the UK and Ireland, global 10 km elsewhere, via Open-Meteo) for where you are.
// THEME: ask Claude to change any of it. A colour is one value, or a {light, dark} pair for the two modes.
const P = (light, dark) => ({ light, dark });
const DARK_INK = P("#111418", "#F3F4F5"), WHITE = "#FFFFFF";
const THEME = {
  design: undefined,          // undefined (standard), "rounded" or "monospaced": the face of every word
  heroWidth: "compressed",    // the big temperature: compressed, condensed, standard or expanded
  heroWeight: "heavy",
  looks: {                    // the ground, the ink, the big weather shape (art) and its second colour (art2)
    clearDay:    { ground: P("#F5F6F7", "#16181B"), ink: DARK_INK, art: P("#FF4F2E", "#FF6A3D"), art2: P("#FF4F2E", "#FF6A3D") },
    cloudyDay:   { ground: P("#C9D9EA", "#1A2230"), ink: DARK_INK, art: P("#FFFFFF", "#56647A"), art2: "#FF7A2E" },
    rain:        { ground: P("#1D3C8F", "#0F1E45"), ink: WHITE, art: P("#E6EEFA", "#AFC0DA"), art2: "#5FD4FF", dark: true },
    snow:        { ground: P("#DDE9F5", "#17212C"), ink: DARK_INK, art: P("#FFFFFF", "#C9D6E3"), art2: P("#3F7BD1", "#8CB8F0") },
    storm:       { ground: P("#2B1F4E", "#170F2C"), ink: WHITE, art: P("#BDB4DD", "#7E74A6"), art2: "#FFD23F", dark: true },
    fog:         { ground: P("#E3E6EA", "#1C1F23"), ink: DARK_INK, art: P("#9CA3AB", "#596069"), art2: P("#9CA3AB", "#596069") },
    clearNight:  { ground: "#0F1326", ink: WHITE, art: "#F2EACB", art2: "#F2EACB", dark: true },
    cloudyNight: { ground: "#192030", ink: WHITE, art: "#5A6787", art2: "#F2EACB", dark: true },
  },
  words: ["Clear", "Mostly clear", "Partly cloudy", "Overcast", "Fog", "Drizzle", "Rain", "Snow", "Showers", "Snow showers", "Thunderstorm"],
  motion: { shape: { curve: "bouncy", duration: 0.6 }, number: { curve: "snappy", duration: 0.5 } },   // springs, under 1 s each
};
const API = "https://api.open-meteo.com/v1/forecast";

// from parts.js, as they are
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

// Weather codes (WMO) to words, shapes and looks
const white = c => (c >= 71 && c <= 77) || c === 85 || c === 86, wetCode = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
const word = c => THEME.words[c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : c === 3 ? 3 : c <= 48 ? 4 : c <= 57 ? 5 : c <= 67 ? 6 : c <= 77 ? 7 : c <= 82 ? 8 : c <= 86 ? 9 : 10];
const kindOf = c => (c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : white(c) ? "snow" : c >= 95 ? "storm" : "rain");
const lookOf = (c, day) => { const k = kindOf(c); return THEME.looks[k === "snow" || k === "storm" || k === "fog" ? k : k === "rain" || k === "drizzle" ? "rain" : k === "clear" ? (day ? "clearDay" : "clearNight") : day ? "cloudyDay" : "cloudyNight"]; };
const fade = (c, a) => (typeof c === "string" ? c + a : { light: c.light + a, dark: c.dark + a });
const paint = L => ({ ...L, gray: fade(L.ink, "B8"), track: fade(L.ink, "2E"), cloud: L.dark ? WHITE : P("#56677A", "#B7C2CF"), sun: L.dark ? "#FFC53D" : P("#C8431A", "#FFC53D"), wet: L.dark ? "#5FD4FF" : P("#1F66C4", "#5FD4FF") });
const deg = v => (v == null ? "–" : Math.round(v) + "°");
const ICONS = { clear: "sun", partly: "cloud-sun", cloud: "cloud", fog: "cloud-fog", drizzle: "cloud-rain", rain: "cloud-rain", snow: "cloud-snow", storm: "cloud-lightning" };

// The big weather shape, flat, in a box of s x s: a disc, a crescent, a cloud of 1 capsule and 2 circles, drops, flakes, a bolt, bars of fog.
// Motion: when the sky changes, the old shape shrinks away and the new one springs in with a bounce.
const MOON = [["M", 0.4, 0], ["C", 0.15, 0.08, 0, 0.3, 0, 0.52], ["C", 0, 0.8, 0.22, 1, 0.5, 1], ["C", 0.72, 1, 0.92, 0.86, 1, 0.62], ["C", 0.6, 0.76, 0.26, 0.42, 0.4, 0], ["Z"]];
const BOLT = [["M", 0.62, 0], ["L", 0.05, 0.58], ["L", 0.45, 0.58], ["L", 0.28, 1], ["L", 0.95, 0.38], ["L", 0.55, 0.38], ["L", 0.8, 0], ["Z"]];
const orb = (x, y, d, fill, night) => (night ? Path({ d: MOON, width: d, height: d, fill, offset: { x, y } }) : Circle({ fill, width: d, height: d, offset: { x, y } }));
const cloudAt = (x, y, w, fill) => [Capsule({ fill, width: w, height: 0.34 * w, offset: { x, y: y + 0.26 * w } }), Circle({ fill, width: 0.46 * w, height: 0.46 * w, offset: { x: x + 0.1 * w, y: y + 0.08 * w } }), Circle({ fill, width: 0.56 * w, height: 0.56 * w, offset: { x: x + 0.36 * w, y } })];
const art = (code, s, L, night) => {
  const k = kindOf(code), c2 = L.art2, sky = k + (night ? "-night" : "-day");
  const fall = k === "snow" ? [[0.18, 0.7], [0.44, 0.7], [0.7, 0.7], [0.31, 0.86], [0.57, 0.86]].map(([x, y]) => Circle({ fill: c2, width: 0.1 * s, height: 0.1 * s, offset: { x: x * s, y: y * s } }))
    : k === "storm" ? [Path({ d: BOLT, width: 0.34 * s, height: 0.42 * s, fill: c2, offset: { x: 0.34 * s, y: 0.56 * s } })]
    : [0.2, 0.45, 0.7].map(x => Capsule({ fill: c2, width: 0.08 * s, height: (k === "drizzle" ? 0.12 : 0.2) * s, rotation: 18, offset: { x: x * s, y: 0.66 * s } }));
  const kids = k === "clear" ? [orb(0, 0, s, L.art, night)]
    : k === "partly" ? [orb(0.36 * s, 0.02 * s, 0.6 * s, c2, night), ...cloudAt(0, 0.36 * s, 0.86 * s, L.art)]
    : k === "cloud" ? cloudAt(0, 0.2 * s, s, L.art)
    : k === "fog" ? [[0.04, 0.92], [0.18, 0.7], [0.08, 0.82]].map(([x, w], i) => Capsule({ fill: L.art, width: w * s, height: 0.13 * s, offset: { x: x * s, y: (0.24 + i * 0.22) * s } }))
    : [...cloudAt(0, 0.02 * s, s, L.art), ...fall];
  return ZStack({ align: "topLeading", width: s, height: s, label: word(code), id: "sky-" + sky, transition: "scale", animation: { ...THEME.motion.shape, value: sky } }, kids);
};

widget = {
  layout: 2,
  initialState: { w: null, place: "" },
  refreshMinutes: 30,
  async load(ctx) {
    let here;
    try { here = await location.current({ maxAge: 600, place: true }); } catch (e) { if (!ctx.state.w) throw e; ctx.state.w = null; ctx.state.place = ""; return; }
    const fahr = ctx.units.temperature === "fahrenheit", mph = ctx.units.system !== "metric";
    const r = await fetch(API + "?temperature_unit=" + (fahr ? "fahrenheit" : "celsius") + "&wind_speed_unit=" + (mph ? "mph" : "kmh")
      + "&latitude=" + here.latitude.toFixed(2) + "&longitude=" + here.longitude.toFixed(2) + "&models=ukmo_seamless"
      + "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m&hourly=temperature_2m,weather_code,is_day,precipitation,precipitation_probability"
      + "&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset&forecast_days=7&forecast_hours=24&timezone=auto&timeformat=unixtime");
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json(), c = d.current ?? {}, h = d.hourly ?? {}, y = d.daily ?? {}, num = v => (typeof v === "number" ? v : null);
    if (num(c.temperature_2m) === null) throw new Error("No current temperature in forecast");
    ctx.state.w = { zone: d.timezone, at: ctx.now, temp: c.temperature_2m, feels: num(c.apparent_temperature), code: num(c.weather_code) ?? 3, day: c.is_day !== 0, wind: num(c.wind_speed_10m), windUnit: mph ? "mph" : "km/h", unit: fahr ? "F" : "C",
      hours: (h.time ?? []).map((t, i) => ({ at: t * 1000, temp: num(h.temperature_2m?.[i]), code: num(h.weather_code?.[i]) ?? 3, day: h.is_day?.[i] !== 0, wet: (h.precipitation?.[i] ?? 0) >= 0.2 || (h.precipitation_probability?.[i] ?? 0) >= 60 })).filter(x => x.temp !== null),
      days: (y.time ?? []).map((t, i) => ({ at: t * 1000, hi: num(y.temperature_2m_max?.[i]), lo: num(y.temperature_2m_min?.[i]), code: num(y.weather_code?.[i]) ?? 3, rise: num(y.sunrise?.[i]) && y.sunrise[i] * 1000, set: num(y.sunset?.[i]) && y.sunset[i] * 1000 })).filter(x => x.hi !== null && x.lo !== null) };
    const p = here.place; ctx.state.place = p?.city ?? p?.name ?? p?.region ?? "";
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / 3600000) * 3600000; return Array.from({ length: 8 }, (_, i) => ({ at: next + i * 3600000, state: {} })); },
  relevantNow(ctx) { const n = now(ctx); return !!n && !n.wetNow && n.next.slice(0, 1).some(x => x.wet); },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, n = now(ctx), w = ctx.state.w, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const C = paint(lookOf(n ? n.code : 2, n ? n.day : true)), night = n ? !n.day : false;
    const t = (s, font, weight, color, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });
    const again = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: C.gray, width: 32, height: 32, frameAlign: "topTrailing", effect: { value: w?.at ?? 0 } }));   // a small bounce when a new forecast lands
    const root = (...kids) => ZStack({ containerBackground: { linear: [C.ground, C.ground] }, tint: C.sun, color: C.ink, design: THEME.design, lineGap: 3, fullBleed: true, padding: 0, ...FULL }, kids);
    const words = (o, ...kids) => VStack({ align: "leading", spacing: 0, padding: 20, ...FULL, ...o }, kids);
    if (!n) {   // no forecast yet: the shape, and what it waits for
      const s = f === "small" ? 72 : Math.min(W - 80, H - 110, 200);
      return root(words({}, HStack({ align: "top", ...LEFT }, t("Weather here", 15, "regular", C.gray, LEFT), f === "small" ? null : again), Spacer({ minLength: 0 }),
        HStack({ ...LEFT, frameAlign: "center" }, art(2, s, C, false)), Spacer({ minLength: 0 }), t(ctx.loadError ? "No sky yet" : "Finding you", f === "small" ? 17 : 20, "bold", C.ink, LEFT)));
    }
    const hourOf = ms => { const is12 = ctx.units.hours === 12; return formatOf(is12 ? ctx.locale : "en-GB", is12 ? { hour: "numeric", hour12: true, timeZone: w.zone ?? ctx.timeZone } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: w.zone ?? ctx.timeZone }).format(new Date(ms)).replace(" ", ""); };
    const clockOf = ms => formatOf(ctx.units.hours === 12 ? ctx.locale : "en-GB", { hour: ctx.units.hours === 12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: ctx.units.hours === 12 ? "h12" : "h23", timeZone: w.zone ?? ctx.timeZone }).format(new Date(ms)).replace(" ", "");   // sunrise and sunset keep their minutes
    const glyph = (code, size, nt) => skyGlyph(kindOf(code), size, C.cloud, C.sun, C.wet, nt);
    const place = (o = {}) => t(ctx.state.place || "Here", 15, "regular", C.gray, { privacy: true, minScale: 0.8, ...LEFT, ...o });
    const temp = t(deg(n.temp) + w.unit, 48, THEME.heroWeight, C.ink, { fontWidth: THEME.heroWidth, contentTransition: "numericText", animation: { ...THEME.motion.number, value: Math.round(n.temp) }, accentable: true, minScale: 0.7, ...LEFT });   // the digits roll
    const cond = t(word(n.code), 15, "semibold", C.ink, LEFT);
    const hl = n.today ? "H " + deg(n.today.hi) + " L " + deg(n.today.lo) : "–";
    const stale = ctx.now - w.at > 2 * 3600000 * widget.refreshMinutes / 60;
    const soon = n.wetNow ? (n.dry ? "Dry from " + hourOf(n.dry.at) : "Wet for " + n.next.length + " hours")
      : n.rain ? (white(n.rain.code) ? "Snow" : "Rain") + " from " + hourOf(n.rain.at) : "Dry for " + n.next.length + " hours";
    const meta = stale ? Text({ date: w.at, style: "relative", font: 13, color: C.gray, lineLimit: 1, ...LEFT }) : t(soon, 13, "regular", C.gray, LEFT);
    if (f === "small") {   // the shape rises out of the bottom corner, the condition wraps beside it
      const s = 100;
      return root(ZStack({ align: "topLeading", ...FULL, frameAlign: "topLeading" }, ZStack({ align: "topLeading", width: s, height: s, frameAlign: "topLeading", offset: { x: W - 70, y: H - 66 } }, art(n.code, s, C, night))),
        words({}, place(), temp, Spacer({ minLength: 0 }), t(word(n.code), 15, "semibold", C.ink, { lineLimit: 2, width: W - 86, frameAlign: "leading" })));
    }
    const top = (withRefresh = true) => HStack({ align: "top", spacing: 8, height: 120, maxWidth: "infinity" },
      VStack({ align: "leading", spacing: 0, ...LEFT }, place(), temp, cond, Spacer({ height: 8 }), meta),
      VStack({ spacing: 6, width: 96 }, art(n.code, 96, C, night), t(hl, 13, "regular", C.gray, { monospacedDigit: true })), withRefresh ? again : null);
    if (f === "medium") return root(words({}, top(), Spacer({ minLength: 0 })));
    const strip = HStack({ spacing: 0, maxWidth: "infinity", height: 57 }, n.next.slice(0, 6).map((h, i) => [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 2, width: 40 },
      t(hourOf(h.at), 13, "regular", C.gray, { fixedSize: true }), ZStack({ height: 21 }, glyph(h.code, 17, !h.day)), t(deg(h.temp), 13, "semibold", C.ink, { monospacedDigit: true, fixedSize: true }))]));
    const days = w.days.filter(d => !n.today || d.at >= n.today.at), low = Math.min(...days.map(d => d.lo)), high = Math.max(...days.map(d => d.hi));
    const right = { monospacedDigit: true, width: 36, frameAlign: "trailing" };
    const rows = (colW, rowH) => days.map((d, i) => { const bar = colW - 178, x = v => (bar * (v - low)) / Math.max(1, high - low);
      return HStack({ spacing: 8, height: rowH, maxWidth: "infinity" }, t(i === 0 ? "Today" : formatOf(ctx.locale, { weekday: "short", timeZone: w.zone ?? ctx.timeZone }).format(new Date(d.at + 43200000)), 15, "semibold", C.ink, { width: 48, frameAlign: "leading" }),
        ZStack({ width: 26 }, glyph(d.code, 17, false)), t(deg(d.lo), 15, "regular", C.gray, right),
        ZStack({ align: "leading", width: bar, height: 8 }, Capsule({ fill: C.track, width: bar, height: 8 }), Capsule({ fill: C.sun, width: Math.max(8, x(d.hi) - x(d.lo)), height: 8, offset: { x: x(d.lo) } })), t(deg(d.hi), 15, "semibold", C.ink, right)); });
    const tiles = HStack({ spacing: 8, maxWidth: "infinity", height: 36 }, [["Feels like", deg(w.feels)], ["Wind", w.wind == null ? "–" : Math.round(w.wind) + " " + w.windUnit], ["Sunrise", n.today?.rise ? clockOf(n.today.rise) : "–"], ["Sunset", n.today?.set ? clockOf(n.today.set) : "–"]]
      .map(([a, b]) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(a, 13, "regular", C.gray), t(b, 15, "semibold", C.ink, { monospacedDigit: true }))));
    const credit = t("Met Office data via Open-Meteo", 13, "regular", C.gray, LEFT);
    if (f === "large") { const avail = H - 40 - 120 - 12; return root(words({}, top(), Spacer({ height: 12 }), List({ id: "days", spacing: 0 }, rows(W - 40, Math.floor((avail - 24) / 5))))); }
    if (f === "extraLarge") { const avail = H - 40 - 120 - 12 - 57 - 12 - 16 - 36 - 8 - 16; return root(words({}, top(), Spacer({ height: 12 }), strip, Spacer({ height: 12 }), List({ id: "days", spacing: 0 }, rows(W - 40, Math.min(40, Math.floor(avail / Math.max(days.length, 1))))), Spacer({ minLength: 16 }), tiles, Spacer({ height: 8 }), credit)); }
    const col = Math.floor((W - 72) / 2);   // extraWide: now and the hours at the left, the days at the right, Refresh in the top right corner
    return root(words({}, HStack({ align: "top", spacing: 32, ...FULL },
      VStack({ align: "leading", spacing: 0, width: col, maxHeight: "infinity" }, top(false), Spacer({ height: 16 }), strip, Spacer({ height: 20 }), tiles, Spacer({ minLength: 8 }), credit),
      ZStack({ align: "topTrailing", width: col, maxHeight: "infinity" }, List({ id: "days", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t("Next 7 days", 17, "semibold", C.ink, { minScale: 0.8, ...LEFT })),
        rows(col, Math.min(48, Math.floor((H - 72) / Math.max(days.length, 1))))), again))));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const n = now(ctx); return VStack({ spacing: 0 }, Icon(n ? ICONS[kindOf(n.code)] : "cloud-sun", { font: 20, style: "fill", label: n ? word(n.code) : "Weather" }), Text(n ? deg(n.temp) : "–", { font: 17, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const n = now(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(n ? ctx.state.place || "Here" : "Weather", { font: 15, weight: "semibold", lineLimit: 1, privacy: !!n }),
        Text(n ? deg(n.temp) + ctx.state.w.unit + " " + word(n.code) : "Finding you", { font: 15, lineLimit: 1 }), n && n.today ? Text("H " + deg(n.today.hi) + " L " + deg(n.today.lo), { font: 15, lineLimit: 1, color: "secondary" }) : null); },
    inline: ctx => { const n = now(ctx); return Text(n ? deg(n.temp) + " " + word(n.code) : "Weather here"); },
  },
};

// What holds at ctx.now: the hour that has begun stands for "now" between loads. Shared by every size and the Lock Screen.
function now(ctx) {
  const w = ctx.state.w; if (!w) return null;
  const live = ctx.now - w.at < 3600000, hour = w.hours.filter(h => h.at <= ctx.now).pop() ?? null;
  const code = live || !hour ? w.code : hour.code, temp = live || !hour ? w.temp : hour.temp;
  const today = w.days.filter(d => d.at <= ctx.now).pop() ?? w.days[0] ?? null;
  const day = today && today.rise && today.set ? ctx.now >= today.rise && ctx.now < today.set : live || !hour ? w.day : hour.day;
  const next = w.hours.filter(h => h.at > ctx.now).slice(0, 12), wetNow = wetCode(code) || white(code);
  return { code, temp, today, day, next, wetNow, rain: next.find(h => h.wet), dry: next.find(h => !h.wet && !wetCode(h.code) && !white(h.code)) };
}
