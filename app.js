(() => {
  const LEGACY_KEY = "sopheed-feeds-v1";
  const WEIGHT_UNIT_KEY = "sopheed-weight-unit";
  const $ = (id) => document.getElementById(id);

  const form = $("feed-form");
  const formTitle = $("form-title");
  const saveBtn = $("save-btn");
  const cancelEditBtn = $("cancel-edit");
  const amountInput = $("amount");
  const whenInput = $("when");
  const notesInput = $("notes");
  const summaryEl = $("summary");
  const feedList = $("feed-list");
  const emptyEl = $("empty");
  const statsList = $("stats-list");
  const weekGrid = $("week-grid");
  const weekLabel = $("week-label");
  const calendarDayTitle = $("calendar-day-title");
  const calendarTotal = $("calendar-total");
  const calendarDayFeeds = $("calendar-day-feeds");
  const onlineStatus = $("online-status");
  const dataNote = $("data-note");
  const importInput = $("import-input");
  const appVersion = $("app-version");
  const versionBadge = $("version-badge");
  const updateBtn = $("update-btn");
  const lastTimeEl = $("last-time");
  const lastDetailEl = $("last-detail");
  const editBanner = $("edit-banner");
  const syncStateEl = $("sync-state");
  const syncDetailEl = $("sync-detail");
  const openDriveLink = $("open-in-drive");
  const connectBtn = $("connect-drive");
  const syncNowBtn = $("sync-now");
  const shareForm = $("share-form");
  const shareEmail = $("share-email");
  const inviteNote = $("invite-note");
  const openSharedBtn = $("open-shared");
  const openNote = $("open-note");
  const weightForm = $("weight-form");
  const weightAmountInput = $("weight-amount");
  const weightUnitSelect = $("weight-unit");
  const weightDateInput = $("weight-date");
  const weightSaveBtn = $("weight-save");
  const weightCancelEditBtn = $("weight-cancel-edit");
  const weightEditBanner = $("weight-edit-banner");
  const weightSummaryEl = $("weight-summary");
  const weightGraphEl = $("weight-graph");
  const weightGraphEmptyEl = $("weight-graph-empty");
  const weightListEl = $("weight-list");
  const weightEmptyEl = $("weight-empty");

  const pages = {
    feeds: $("page-feeds"),
    calendar: $("page-calendar"),
    stats: $("page-stats"),
    weight: $("page-weight"),
    data: $("page-data")
  };
  const navButtons = document.querySelectorAll(".bottom-nav button");

  let feeds = [];
  let editingId = null;
  let weights = [];
  let editingWeightId = null;
  let weightUnit = "kg";
  try {
    const savedUnit = localStorage.getItem(WEIGHT_UNIT_KEY);
    if (savedUnit === "kg" || savedUnit === "lb") weightUnit = savedUnit;
  } catch {
    /* ignore */
  }
  const today = new Date();
  let selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let weekStart = startOfWeek(today);

  function startOfWeek(date) {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    start.setDate(start.getDate() - start.getDay());
    return start;
  }

  function newId() {
    return (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  // ---------- Date helpers ----------
  const pad = (n) => String(n).padStart(2, "0");

  function toLocalInput(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function fromInput(value) {
    // datetime-local values have no timezone. Build the Date explicitly so
    // iOS Safari can't interpret the picked time as UTC.
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(value || ""));
    if (!match) {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? new Date() : date;
    }
    const [, year, month, day, hour, minute] = match.map(Number);
    const date = new Date(year, month - 1, day, hour, minute);
    return Number.isNaN(date.getTime()) ? new Date() : date;
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  function timeLabel(date) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function relativeTime(date) {
    const diff = Date.now() - date.getTime();
    if (diff < 60_000) return "Just now";
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} h ago`;
    if (sameDay(date, new Date(Date.now() - 86_400_000))) return "Yesterday";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function dateLabel(date) {
    if (sameDay(date, new Date())) return "Today";
    if (sameDay(date, new Date(Date.now() - 86_400_000))) return "Yesterday";
    return date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  }

  function fullDateLabel(date) {
    return date.toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric", year: "numeric"
    });
  }

  function feedsOnDate(date) {
    return feeds.filter((feed) => sameDay(new Date(feed.when), date));
  }

  function totalMl(list) {
    return list.reduce((sum, feed) => sum + (Number(feed.amount) || 0), 0);
  }

  function sortedFeeds(list) {
    return list.slice().sort((a, b) => new Date(b.when) - new Date(a.when));
  }

  function toDateInput(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function dateFromInput(value) {
    const parts = String(value || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return new Date();
    return new Date(parts[0], parts[1] - 1, parts[2], 12);
  }

  function shortDateLabel(date) {
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function kgFrom(value, unit) {
    const number = Number(value);
    return unit === "lb" ? number * 0.45359237 : number;
  }

  function valueFromKg(kg, unit) {
    const value = unit === "lb" ? Number(kg) / 0.45359237 : Number(kg);
    return Number(value.toFixed(3));
  }

  function weightNumber(kg) {
    return Number(valueFromKg(kg, weightUnit).toFixed(3));
  }

  function weightText(kg) {
    return `${weightNumber(kg)} ${weightUnit}`;
  }

  function sortedWeights(list, ascending = false) {
    return list.slice().sort((a, b) => {
      const diff = new Date(a.when) - new Date(b.when);
      return ascending ? diff : -diff;
    });
  }

  // WHO Child Growth Standards: weight-for-age GIRLS, 0-24 months.
  // Each row is [completed months, L, M (median kg), S]. Percentiles are
  // estimated by interpolating these published values at the entry's age.
  const WHO_GIRLS_WFA = [
    [0, 0.3809, 3.2322, 0.14171],
    [1, 0.1714, 4.1873, 0.13724],
    [2, 0.0962, 5.1282, 0.13000],
    [3, 0.0402, 5.8458, 0.12619],
    [4, -0.0050, 6.4237, 0.12402],
    [5, -0.0430, 6.8985, 0.12274],
    [6, -0.0756, 7.2970, 0.12204],
    [7, -0.1039, 7.6422, 0.12178],
    [8, -0.1288, 7.9487, 0.12181],
    [9, -0.1507, 8.2254, 0.12199],
    [10, -0.1700, 8.4800, 0.12223],
    [11, -0.1872, 8.7192, 0.12247],
    [12, -0.2024, 8.9481, 0.12268],
    [13, -0.2158, 9.1699, 0.12283],
    [14, -0.2278, 9.3870, 0.12294],
    [15, -0.2384, 9.6008, 0.12299],
    [16, -0.2478, 9.8124, 0.12303],
    [17, -0.2562, 10.0226, 0.12306],
    [18, -0.2637, 10.2315, 0.12309],
    [19, -0.2703, 10.4393, 0.12315],
    [20, -0.2762, 10.6464, 0.12323],
    [21, -0.2815, 10.8534, 0.12335],
    [22, -0.2862, 11.0608, 0.12350],
    [23, -0.2903, 11.2688, 0.12369],
    [24, -0.2941, 11.4775, 0.12390]
  ];
  const DAYS_PER_MONTH = 30.4375;

  function utcDay(date) {
    const d = new Date(date);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  }

  function daysBetween(from, to) {
    return Math.round(utcDay(to) - utcDay(from));
  }

  function rateFor(list, index) {
    if (index <= 0) return null;
    const days = daysBetween(list[index - 1].when, list[index].when);
    if (!(days > 0)) return null;
    return ((Number(list[index].kg) || 0) - (Number(list[index - 1].kg) || 0)) * 1000 / days;
  }

  function formatRate(rate) {
    if (rate === null || !Number.isFinite(rate)) return "—";
    const amount = Math.abs(rate) >= 100 ? Math.round(Math.abs(rate)) : Number(Math.abs(rate).toFixed(1));
    return `${rate > 0 ? "+" : rate < 0 ? "−" : ""}${amount} g/day`;
  }

  function normalCdf(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989422804014327 * Math.exp(-z * z / 2);
    const p = d * t * (0.319381530
      + t * (-0.356563782
        + t * (1.781477937
          + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - p : p;
  }

  function girlWeightPercentile(kg, ageDays) {
    const weight = Number(kg);
    if (!(weight > 0)) return null;
    const months = Math.min(24, Math.max(0, ageDays / DAYS_PER_MONTH));
    let i = 0;
    while (i < WHO_GIRLS_WFA.length - 2 && WHO_GIRLS_WFA[i + 1][0] < months) i += 1;
    const a = WHO_GIRLS_WFA[i];
    const b = WHO_GIRLS_WFA[i + 1];
    const t = b[0] === a[0] ? 0 : (months - a[0]) / (b[0] - a[0]);
    const l = a[1] + (b[1] - a[1]) * t;
    const m = a[2] + (b[2] - a[2]) * t;
    const s = a[3] + (b[3] - a[3]) * t;
    const z = Math.abs(l) < 1e-6
      ? Math.log(weight / m) / s
      : (Math.pow(weight / m, l) - 1) / (l * s);
    return Math.max(0.135, Math.min(99.865, normalCdf(z) * 100));
  }

  function percentileLabel(percentile) {
    if (percentile === null || !Number.isFinite(percentile)) return "—";
    const n = Math.max(1, Math.min(99, Math.round(percentile)));
    const mod100 = n % 100;
    const suffix = mod100 >= 11 && mod100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
    return `${n}${suffix} percentile`;
  }

  function ageLabel(days) {
    if (days <= 0) return "Birth";
    if (days < 21) return `${days} day${days === 1 ? "" : "s"}`;
    if (days < 90) return `${Math.round(days / 7)} wk`;
    return `${Math.round(days / DAYS_PER_MONTH)} mo`;
  }

  function niceStep(range, targetTicks) {
    if (!(range > 0)) return 1;
    const fraction = range / targetTicks;
    const exponent = Math.floor(Math.log10(fraction));
    const base = Math.pow(10, exponent);
    const normalized = fraction / base;
    const chosen = [1, 2, 2.5, 5, 10].find((step) => step >= normalized) || 10;
    return chosen * base;
  }

  function niceDomain(min, max, targetTicks, anchorAtZero = false) {
    let low = Number(min);
    let high = Number(max);
    if (!Number.isFinite(low) || !Number.isFinite(high)) return { min: 0, max: 1, ticks: [0, 0.5, 1] };
    if (high <= low) {
      const pad = Math.max(Math.abs(high) * 0.1, 0.5);
      low -= pad;
      high += pad;
    }
    if (anchorAtZero && low >= 0) low = 0;
    if (anchorAtZero && high <= 0) high = 0;
    const pad = (high - low) * 0.08;
    const step = niceStep((high - low) + (anchorAtZero ? pad : pad * 2), targetTicks);
    low = anchorAtZero && low === 0 ? 0 : Math.floor((low - pad) / step) * step;
    high = anchorAtZero && high === 0 ? 0 : Math.ceil((high + pad) / step) * step;
    const ticks = [];
    for (let value = low; value <= high + step / 1000; value += step) {
      ticks.push(Number(value.toFixed(6)));
    }
    return { min: low, max: high, ticks };
  }

  function axisNumber(value) {
    return String(Number(value.toFixed(2)));
  }

  function svgNode(name, attrs, text) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildWeightGraph(points, rates) {
    const width = 360;
    const height = 220;
    const left = 42;
    const right = 52;
    const top = 18;
    const bottom = 42;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const svg = svgNode("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": `Weight and daily change graph with ${points.length} entries`
    });

    const shownValues = points.map((item) => valueFromKg(Number(item.kg) || 0, weightUnit));
    const weightDomain = niceDomain(Math.min(...shownValues), Math.max(...shownValues), 6);
    const rateValues = rates.filter((rate) => rate !== null && Number.isFinite(rate));
    const rateDomain = niceDomain(
      Math.min(0, ...rateValues),
      Math.max(0, ...rateValues),
      4,
      true
    );

    const yWeight = (value) => top
      + ((weightDomain.max - value) / (weightDomain.max - weightDomain.min)) * plotHeight;
    const yRate = (value) => top
      + ((rateDomain.max - value) / (rateDomain.max - rateDomain.min)) * plotHeight;

    weightDomain.ticks.forEach((value) => {
      const y = yWeight(value);
      svg.append(svgNode("line", {
        class: "weight-grid", x1: left, y1: y.toFixed(1), x2: width - right, y2: y.toFixed(1)
      }));
      svg.append(svgNode("text", {
        class: "weight-axis-label", x: left - 5, y: (y + 3).toFixed(1), "text-anchor": "end"
      }, axisNumber(value)));
    });

    rateDomain.ticks.forEach((value) => {
      const y = yRate(value);
      svg.append(svgNode("line", {
        class: "weight-tick", x1: width - right, y1: y.toFixed(1), x2: width - right + 4, y2: y.toFixed(1)
      }));
      svg.append(svgNode("text", {
        class: "rate-axis-label", x: width - right + 7, y: (y + 3).toFixed(1), "text-anchor": "start"
      }, axisNumber(value)));
    });

    svg.append(svgNode("text", {
      class: "weight-axis-title", x: left - 5, y: 9, "text-anchor": "end"
    }, weightUnit));
    svg.append(svgNode("text", {
      class: "rate-axis-title", x: width - right + 7, y: 9, "text-anchor": "start"
    }, "g/day"));

    const coords = points.map((item, i) => ({
      item,
      x: points.length === 1
        ? left + plotWidth / 2
        : left + (i / (points.length - 1)) * plotWidth
    }));

    const weightCoords = coords.map((point) => ({
      ...point,
      y: yWeight(valueFromKg(Number(point.item.kg) || 0, weightUnit))
    }));
    if (weightCoords.length > 1) {
      svg.append(svgNode("polyline", {
        class: "weight-line",
        points: weightCoords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ")
      }));
    }
    weightCoords.forEach((point) => {
      const circle = svgNode("circle", {
        class: "weight-dot", cx: point.x.toFixed(1), cy: point.y.toFixed(1), r: 4.5
      });
      circle.append(svgNode("title", {},
        `${shortDateLabel(new Date(point.item.when))}: ${weightText(point.item.kg)}`));
      svg.append(circle);
    });

    const rateCoords = coords
      .map((point, i) => (rates[i] === null || !Number.isFinite(rates[i])
        ? null
        : { ...point, rate: rates[i], y: yRate(rates[i]) }))
      .filter(Boolean);
    if (rateCoords.length > 1) {
      svg.append(svgNode("polyline", {
        class: "rate-line",
        points: rateCoords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ")
      }));
    }
    rateCoords.forEach((point) => {
      const circle = svgNode("circle", {
        class: "rate-dot", cx: point.x.toFixed(1), cy: point.y.toFixed(1), r: 3.5
      });
      circle.append(svgNode("title", {},
        `${shortDateLabel(new Date(point.item.when))}: ${formatRate(point.rate)}`));
      svg.append(circle);
    });

    const labelIndexes = points.length <= 4
      ? points.map((_, i) => i)
      : [0, Math.floor((points.length - 1) / 2), points.length - 1];
    labelIndexes.forEach((i) => {
      svg.append(svgNode("text", {
        class: "weight-axis-label",
        x: coords[i].x.toFixed(1),
        y: height - 12,
        "text-anchor": "middle"
      }, shortDateLabel(new Date(points[i].when))));
    });

    return svg;
  }

  // ---------- Rendering ----------
  function renderSummary() {
    const todaysFeeds = feedsOnDate(new Date());
    const ml = totalMl(todaysFeeds);
    const last = sortedFeeds(feeds)[0];

    lastTimeEl.textContent = last ? relativeTime(new Date(last.when)) : "—";
    lastDetailEl.textContent = last
      ? `Bottle, ${Number(last.amount) || 0} ml at ${timeLabel(new Date(last.when))}`
      : "No feeds logged yet";

    const cards = [
      { value: String(todaysFeeds.length), label: "feedings today" },
      { value: `${ml} ml`, label: "bottle today" }
    ];

    summaryEl.replaceChildren(...cards.map((card) => {
      const el = document.createElement("div");
      el.className = "stat";
      const value = document.createElement("span");
      value.className = "stat-value";
      value.textContent = card.value;
      const label = document.createElement("span");
      label.className = "stat-label";
      label.textContent = card.label;
      el.append(value, label);
      return el;
    }));
  }

  function feedItemElement(feed) {
    const date = new Date(feed.when);
    const item = document.createElement("div");
    item.className = "feed-item";

    const time = document.createElement("div");
    time.className = "feed-time";
    time.textContent = timeLabel(date);

    const main = document.createElement("div");
    main.className = "feed-main";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Formula";
    const detail = document.createElement("span");
    detail.className = "feed-detail";
    detail.textContent = `${Number(feed.amount) || 0} ml`;
    main.append(badge, detail);
    if (feed.notes) {
      const notes = document.createElement("div");
      notes.className = "feed-notes";
      notes.textContent = feed.notes;
      main.append(notes);
    }

    const actions = document.createElement("div");
    actions.className = "feed-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startEdit(feed.id));
    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger-link";
    del.textContent = "Delete";
    del.addEventListener("click", () => deleteFeed(feed.id));
    actions.append(edit, del);

    item.append(time, main, actions);
    return item;
  }

  function renderFeeds() {
    const sorted = sortedFeeds(feeds);
    feedList.replaceChildren();
    emptyEl.hidden = sorted.length > 0;

    let currentDay = null;
    sorted.forEach((feed) => {
      const date = new Date(feed.when);
      const key = date.toDateString();
      if (key !== currentDay) {
        currentDay = key;
        const header = document.createElement("h3");
        header.className = "date-header";
        header.textContent = dateLabel(date);
        feedList.append(header);
      }
      feedList.append(feedItemElement(feed));
    });
  }

  function renderWeek() {
    const HOUR_HEIGHT = 44;
    const days = Array.from({ length: 7 }, (_, i) => new Date(
      weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i
    ));
    weekLabel.textContent = `${days[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${
      days[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    }`;

    // Row 1: empty gutter spacer + one header per day.
    // Row 2: hour labels + one track per day. Keeping labels and tracks in the
    // same grid row makes the hour lines line up even when iOS enlarges the
    // day headers with Dynamic Type.
    const spacer = document.createElement("div");
    spacer.className = "week-gutter-spacer";

    const gutter = document.createElement("div");
    gutter.className = "week-gutter";
    for (let hour = 0; hour < 24; hour += 1) {
      const label = document.createElement("span");
      label.className = "hour-label";
      label.style.top = `${hour * HOUR_HEIGHT}px`;
      label.textContent = `${pad(hour)}:00`;
      gutter.append(label);
    }

    const headers = [];
    const tracks = [];

    days.forEach((date) => {
      const dayFeeds = feedsOnDate(date);

      const header = document.createElement("button");
      header.type = "button";
      header.className = "week-day-header";
      if (sameDay(date, new Date())) header.classList.add("today");
      if (sameDay(date, selectedDate)) header.classList.add("selected");

      const name = document.createElement("span");
      name.className = "week-day-name";
      name.textContent = date.toLocaleDateString(undefined, { weekday: "short" });
      const number = document.createElement("span");
      number.className = "week-day-num";
      number.textContent = String(date.getDate());
      const total = document.createElement("span");
      total.className = "week-day-ml";
      total.textContent = totalMl(dayFeeds) ? `${totalMl(dayFeeds)} ml` : "·";
      header.append(name, number, total);
      header.addEventListener("click", () => {
        selectedDate = date;
        renderWeek();
      });
      headers.push(header);

      const track = document.createElement("div");
      track.className = "week-track";
      sortedFeeds(dayFeeds).forEach((feed) => {
        const when = new Date(feed.when);
        const minutes = when.getHours() * 60 + when.getMinutes();
        const marker = document.createElement("button");
        marker.type = "button";
        marker.className = "feed-marker";
        marker.style.top = `${Math.min(Math.round((minutes / 60) * HOUR_HEIGHT), 24 * HOUR_HEIGHT - 24)}px`;
        marker.textContent = `${timeLabel(when)} · ${Number(feed.amount) || 0} ml`;
        marker.title = `${timeLabel(when)} — ${Number(feed.amount) || 0} ml (tap to edit)`;
        marker.addEventListener("click", () => startEdit(feed.id));
        track.append(marker);
      });
      tracks.push(track);
    });

    weekGrid.replaceChildren(spacer, ...headers, gutter, ...tracks);

    const selectedFeeds = sortedFeeds(feedsOnDate(selectedDate));
    calendarDayTitle.textContent = fullDateLabel(selectedDate);
    calendarTotal.textContent = `${totalMl(selectedFeeds)} ml · ${selectedFeeds.length} feed${selectedFeeds.length === 1 ? "" : "s"}`;
    calendarDayFeeds.replaceChildren(...selectedFeeds.map(feedItemElement));
  }

  function renderStats() {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      days.push(day);
    }
    const totals = days.map((day) => totalMl(feedsOnDate(day)));
    const counts = days.map((day) => feedsOnDate(day).length);
    const max = Math.max(1, ...totals);

    statsList.replaceChildren(...days.map((day, i) => {
      const row = document.createElement("div");
      row.className = "stat-row";
      const label = document.createElement("span");
      label.className = "day";
      label.textContent = i === 6 ? "Today" : day.toLocaleDateString(undefined, { weekday: "short" });
      const track = document.createElement("div");
      track.className = "bar-track";
      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.width = `${Math.round((totals[i] / max) * 100)}%`;
      track.append(fill);
      const total = document.createElement("span");
      total.className = "count";
      total.textContent = `${totals[i]} ml`;
      total.title = `${counts[i]} feed${counts[i] === 1 ? "" : "s"}`;
      row.append(label, track, total);
      return row;
    }));
  }

  function weightItemElement(weight, birth, isBirth) {
    const date = new Date(weight.when);
    const item = document.createElement("div");
    item.className = "feed-item weight-entry";

    const time = document.createElement("div");
    time.className = "feed-time";
    time.textContent = shortDateLabel(date);

    const ageDays = birth ? daysBetween(birth.when, weight.when) : 0;
    const percentile = girlWeightPercentile(weight.kg, ageDays);

    const main = document.createElement("div");
    main.className = "feed-main";
    const badge = document.createElement("span");
    badge.className = "badge";
    if (isBirth) badge.classList.add("birth-badge");
    badge.textContent = isBirth ? "Birth" : "Weight";
    const detail = document.createElement("span");
    detail.className = "feed-detail";
    detail.textContent = weightText(weight.kg);
    const meta = document.createElement("div");
    meta.className = "weight-meta";
    meta.textContent = `${ageLabel(ageDays)} · ${percentileLabel(percentile)} (WHO girls)`;
    main.append(badge, detail, meta);

    const actions = document.createElement("div");
    actions.className = "feed-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startWeightEdit(weight.id));
    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger-link";
    del.textContent = "Delete";
    del.addEventListener("click", () => deleteWeight(weight.id));
    actions.append(edit, del);

    item.append(time, main, actions);
    return item;
  }

  function renderWeight() {
    const ascending = sortedWeights(weights, true);
    const birth = ascending[0] || null;
    const latest = ascending[ascending.length - 1] || null;
    const rates = ascending.map((_, i) => rateFor(ascending, i));
    const latestRate = rates.length ? rates[rates.length - 1] : null;
    const latestAgeDays = birth && latest ? daysBetween(birth.when, latest.when) : 0;
    const latestPercentile = latest ? girlWeightPercentile(latest.kg, latestAgeDays) : null;

    const cards = [
      { value: latest ? weightText(latest.kg) : "—", label: "latest weight" },
      { value: ascending.length > 1 ? formatRate(latestRate) : "—", label: "rate of change" },
      {
        value: latest
          ? percentileLabel(latestPercentile).replace(" percentile", " %ile")
          : "—",
        label: "girl percentile"
      }
    ];

    weightSummaryEl.replaceChildren(...cards.map((card) => {
      const el = document.createElement("div");
      el.className = "stat";
      const value = document.createElement("span");
      value.className = "stat-value";
      value.textContent = card.value;
      const label = document.createElement("span");
      label.className = "stat-label";
      label.textContent = card.label;
      el.append(value, label);
      return el;
    }));

    weightGraphEl.replaceChildren(...(ascending.length
      ? [buildWeightGraph(ascending, rates)]
      : []));
    weightGraphEmptyEl.hidden = ascending.length > 0;

    const recent = sortedWeights(weights);
    weightEmptyEl.hidden = recent.length > 0;
    weightListEl.replaceChildren(...recent.map((weight) =>
      weightItemElement(weight, birth, !!birth && weight.id === birth.id)));
  }

  function renderAll() {
    renderSummary();
    renderFeeds();
    renderWeek();
    renderStats();
    renderWeight();
  }

  // ---------- Form ----------
  function resetForm() {
    form.reset();
    editingId = null;
    formTitle.textContent = "Log a bottle feed";
    saveBtn.textContent = "Save feeding";
    editBanner.hidden = true;
    cancelEditBtn.hidden = true;
    whenInput.value = toLocalInput(new Date());
    const last = sortedFeeds(feeds)[0];
    amountInput.value = last ? String(Number(last.amount) || 70) : "70";
  }

  function startEdit(id) {
    const feed = feeds.find((item) => item.id === id);
    if (!feed) return;
    editingId = id;
    amountInput.value = feed.amount || "";
    whenInput.value = toLocalInput(new Date(feed.when));
    notesInput.value = feed.notes || "";
    formTitle.textContent = "Edit bottle feed";
    saveBtn.textContent = "Save changes";
    editBanner.hidden = false;
    cancelEditBtn.hidden = false;
    showPage("feeds");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  cancelEditBtn.addEventListener("click", resetForm);

  document.querySelectorAll("[data-amount]").forEach((button) => {
    button.addEventListener("click", () => { amountInput.value = button.dataset.amount; });
  });
  document.querySelectorAll("[data-minutes]").forEach((button) => {
    button.addEventListener("click", () => {
      const minutes = Number(button.dataset.minutes);
      whenInput.value = toLocalInput(new Date(Date.now() + minutes * 60_000));
    });
  });

  function deleteFeed(id) {
    if (!window.confirm("Delete this feed?")) return;
    AppSync.remove("feeds", id);
    if (editingId === id) resetForm();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const record = {
      type: "bottle",
      source: "Formula",
      amount: Number(amountInput.value) || 0,
      when: fromInput(whenInput.value).toISOString(),
      notes: notesInput.value.trim(),
      updatedAt: Date.now()
    };

    AppSync.upsert("feeds", editingId || newId(), record);
    resetForm();
  });

  // ---------- Week navigation ----------
  $("prev-week").addEventListener("click", () => {
    weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7);
    renderWeek();
  });
  $("next-week").addEventListener("click", () => {
    weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);
    renderWeek();
  });
  $("today-week").addEventListener("click", () => {
    const now = new Date();
    weekStart = startOfWeek(now);
    selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    renderWeek();
  });

  // ---------- Weight form ----------
  function resetWeightForm() {
    weightForm.reset();
    editingWeightId = null;
    weightSaveBtn.textContent = "Save weight";
    weightEditBanner.hidden = true;
    weightUnitSelect.value = weightUnit;
    weightDateInput.value = toDateInput(new Date());
    const latest = sortedWeights(weights)[0];
    weightAmountInput.value = latest ? String(valueFromKg(latest.kg, weightUnit)) : "";
  }

  function startWeightEdit(id) {
    const weight = weights.find((item) => item.id === id);
    if (!weight) return;
    editingWeightId = id;
    weightAmountInput.value = String(valueFromKg(weight.kg, weightUnit));
    weightDateInput.value = toDateInput(new Date(weight.when));
    weightSaveBtn.textContent = "Save changes";
    weightEditBanner.hidden = false;
    showPage("weight");
    weightForm.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteWeight(id) {
    if (!window.confirm("Delete this weight entry?")) return;
    AppSync.remove("weights", id);
    if (editingWeightId === id) resetWeightForm();
  }

  weightCancelEditBtn.addEventListener("click", resetWeightForm);

  weightUnitSelect.addEventListener("change", () => {
    const nextUnit = weightUnitSelect.value === "lb" ? "lb" : "kg";
    const raw = Number(weightAmountInput.value);
    if (raw > 0) {
      weightAmountInput.value = String(valueFromKg(kgFrom(raw, weightUnit), nextUnit));
    }
    weightUnit = nextUnit;
    try {
      localStorage.setItem(WEIGHT_UNIT_KEY, weightUnit);
    } catch {
      /* ignore */
    }
    weightUnitSelect.value = weightUnit;
    renderWeight();
  });

  weightForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = Number(weightAmountInput.value);
    const kg = kgFrom(raw, weightUnit);
    if (!(raw > 0) || !(kg > 0)) return;
    AppSync.upsert("weights", editingWeightId || newId(), {
      kg,
      when: dateFromInput(weightDateInput.value).toISOString(),
      updatedAt: Date.now()
    });
    resetWeightForm();
  });

  // ---------- Data tools ----------
  $("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ feeds, weights }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sopheed-data-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    dataNote.textContent = `Exported ${feeds.length} feed${feeds.length === 1 ? "" : "s"} and ${weights.length} weight${weights.length === 1 ? "" : "s"}.`;
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const source = parsed && typeof parsed === "object" ? parsed : {};
      const feedList = Array.isArray(parsed) ? parsed : (Array.isArray(source.feeds) ? source.feeds : []);
      const weightList = Array.isArray(parsed) ? [] : (Array.isArray(source.weights) ? source.weights : []);
      if (!Array.isArray(parsed) && !Array.isArray(source.feeds) && !Array.isArray(source.weights)) {
        throw new Error("File must contain feeds or weights.");
      }
      if (!window.confirm(`Replace this device's ${feeds.length} feeds and ${weights.length} weights with ${feedList.length} feeds and ${weightList.length} weights from the file?`)) return;

      AppSync.list("feeds").forEach((feed) => AppSync.remove("feeds", feed.id));
      AppSync.list("weights").forEach((weight) => AppSync.remove("weights", weight.id));
      feedList.filter((feed) => feed && feed.when).forEach((feed) => {
        const { id, ...patch } = feed;
        AppSync.upsert("feeds", id || newId(), { ...patch, type: "bottle", source: "Formula" });
      });
      weightList.filter((weight) => weight && weight.when).forEach((weight) => {
        const { id, kg, amount, ...patch } = weight;
        AppSync.upsert("weights", id || newId(), {
          ...patch,
          kg: Number(kg === undefined ? amount : kg) || 0,
          updatedAt: weight.updatedAt || Date.now()
        });
      });
      resetForm();
      resetWeightForm();
      dataNote.textContent = `Imported ${feedList.length} feed${feedList.length === 1 ? "" : "s"} and ${weightList.length} weight${weightList.length === 1 ? "" : "s"}.`;
    } catch (err) {
      dataNote.textContent = `Import failed: ${err.message}`;
    } finally {
      importInput.value = "";
    }
  });

  $("clear-btn").addEventListener("click", () => {
    if (!window.confirm("Delete all feeds and weights? This also removes them from Google Drive if connected.")) return;
    AppSync.list("feeds").forEach((feed) => AppSync.remove("feeds", feed.id));
    AppSync.list("weights").forEach((weight) => AppSync.remove("weights", weight.id));
    resetForm();
    resetWeightForm();
    dataNote.textContent = "All feeds and weights were deleted.";
  });

  // ---------- Drive sync UI ----------
  AppSync.onStatus((info) => {
    syncStateEl.textContent = info.message;
    syncStateEl.className = `sync-state ${info.state}`;
    syncDetailEl.textContent = info.fileLabel || "";
    openDriveLink.hidden = !info.fileId;
    if (info.fileId) openDriveLink.href = `https://drive.google.com/file/d/${encodeURIComponent(info.fileId)}/view`;
    connectBtn.hidden = !info.needsConnect;
    syncNowBtn.hidden = !info.connected;
    shareForm.hidden = !info.connected;
    openSharedBtn.hidden = !info.connected;
  });

  AppAuth.onAuthChange((info) => {
    if (info.signedIn) return;
    connectBtn.hidden = true;
    syncNowBtn.hidden = true;
    shareForm.hidden = true;
    openSharedBtn.hidden = true;
  });

  connectBtn.addEventListener("click", () => {
    inviteNote.textContent = "";
    openNote.textContent = "";
    AppSync.connect();
  });

  syncNowBtn.addEventListener("click", () => {
    AppSync.syncNow();
  });

  openSharedBtn.addEventListener("click", async () => {
    openNote.textContent = "";
    try {
      const id = await AppSync.openPicker();
      if (id) openNote.textContent = "Opened the shared feeding file. Changes now sync.";
    } catch (err) {
      openNote.textContent = err.message || String(err);
    }
  });

  shareForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = shareEmail.value.trim();
    if (!email) return;
    inviteNote.textContent = "Inviting…";
    try {
      await AppSync.share(email, "writer");
      shareEmail.value = "";
      inviteNote.textContent = `Invited ${email} as an editor.`;
    } catch (err) {
      inviteNote.textContent = err.message || String(err);
    }
  });

  // ---------- Pages ----------
  function showPage(name) {
    const page = pages[name] ? name : "feeds";
    Object.entries(pages).forEach(([key, el]) => { el.hidden = key !== page; });
    navButtons.forEach((button) => {
      const active = button.dataset.page === page;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    const titles = { feeds: "Feeds", calendar: "Calendar", stats: "Stats", weight: "Weight", data: "Data" };
    document.title = `${titles[page]} · Sopheed`;
    if (location.hash !== `#${page}`) history.replaceState(null, "", `#${page}`);
  }

  navButtons.forEach((button) => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });
  window.addEventListener("hashchange", () => showPage(location.hash.slice(1)));

  // ---------- Connectivity ----------
  function updateStatus() {
    const online = navigator.onLine;
    onlineStatus.textContent = online ? "Online" : "Offline";
    onlineStatus.className = `status ${online ? "online" : "offline"}`;
  }
  window.addEventListener("online", updateStatus);
  window.addEventListener("offline", updateStatus);

  // ---------- Service worker ----------
  let waitingWorker = null;
  let shouldReload = false;

  updateBtn.addEventListener("click", () => {
    if (!waitingWorker) return;
    shouldReload = true;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!shouldReload) return;
    shouldReload = false;
    window.location.reload();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js?v=16", { updateViaCache: "none" }).then((reg) => {
        reg.update().catch(() => {});
        const offerUpdate = (worker) => {
          waitingWorker = worker;
          updateBtn.hidden = false;
        };
        if (reg.waiting) offerUpdate(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) offerUpdate(worker);
          });
        });
      }).catch((err) => {
        console.error("Service worker registration failed:", err);
      });
    });
  }

  // ---------- Start ----------
  const cacheVersion = window.APP_CACHE_VERSION || "?";
  versionBadge.textContent = `v${cacheVersion}`;
  appVersion.textContent = `Version ${window.APP_VERSION || "unknown"} · cache v${cacheVersion}`;

  // Move feeds from the earlier local-only version into the sync document.
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const oldFeeds = JSON.parse(legacy);
      if (Array.isArray(oldFeeds)) {
        oldFeeds.forEach((feed) => {
          if (!feed || !feed.when) return;
          const { id, ...patch } = feed;
          AppSync.upsert("feeds", id || newId(), { ...patch, type: "bottle", source: "Formula" });
        });
      }
      localStorage.removeItem(LEGACY_KEY);
    }
  } catch (err) {
    console.warn("Could not migrate old feeds:", err);
  }

  AppSync.onChange((snapshot) => {
    feeds = snapshot.collections.feeds || [];
    weights = snapshot.collections.weights || [];
    renderAll();
  });

  whenInput.value = toLocalInput(new Date());
  amountInput.value = "70";
  weightUnitSelect.value = weightUnit;
  weightDateInput.value = toDateInput(new Date());
  const startingWeight = sortedWeights(weights)[0];
  weightAmountInput.value = startingWeight ? String(valueFromKg(startingWeight.kg, weightUnit)) : "";
  showPage(location.hash.slice(1));
  updateStatus();
})();
