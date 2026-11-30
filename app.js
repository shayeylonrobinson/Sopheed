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
  const weightTrendEl = $("weight-trend");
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

  function svgNode(name, attrs, text) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildWeightGraph(points) {
    const width = 320;
    const height = 190;
    const left = 36;
    const right = 12;
    const top = 14;
    const bottom = 42;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const svg = svgNode("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": `Weight graph with ${points.length} entries`
    });

    const values = points.map((item) => Number(item.kg) || 0);
    let minKg = Math.min(...values);
    let maxKg = Math.max(...values);
    const padding = Math.max(0.25, (maxKg - minKg) * 0.2);
    minKg = Math.max(0, minKg - padding);
    maxKg += padding;
    if (maxKg <= minKg) maxKg = minKg + 1;

    for (let i = 0; i <= 2; i += 1) {
      const y = top + (plotHeight / 2) * i;
      const valueKg = maxKg - ((maxKg - minKg) / 2) * i;
      svg.append(svgNode("line", {
        class: "weight-grid", x1: left, y1: y.toFixed(1), x2: width - right, y2: y.toFixed(1)
      }));
      svg.append(svgNode("text", {
        class: "weight-axis-label", x: left - 5, y: (y + 3).toFixed(1), "text-anchor": "end"
      }, String(weightNumber(valueKg))));
    }

    const coords = points.map((item, i) => {
      const x = points.length === 1
        ? left + plotWidth / 2
        : left + (i / (points.length - 1)) * plotWidth;
      const y = top + ((maxKg - (Number(item.kg) || 0)) / (maxKg - minKg)) * plotHeight;
      return { item, x, y };
    });

    if (coords.length > 1) {
      svg.append(svgNode("polyline", {
        class: "weight-line",
        points: coords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ")
      }));
    }

    coords.forEach((point) => {
      const circle = svgNode("circle", {
        class: "weight-dot", cx: point.x.toFixed(1), cy: point.y.toFixed(1), r: 4.5
      });
      circle.append(svgNode("title", {},
        `${shortDateLabel(new Date(point.item.when))}: ${weightText(point.item.kg)}`));
      svg.append(circle);
    });

    const labelIndexes = points.length <= 4
      ? points.map((_, i) => i)
      : [0, Math.floor((points.length - 1) / 2), points.length - 1];
    labelIndexes.forEach((i) => {
      const point = coords[i];
      svg.append(svgNode("text", {
        class: "weight-axis-label",
        x: point.x.toFixed(1),
        y: height - 12,
        "text-anchor": "middle"
      }, shortDateLabel(new Date(point.item.when))));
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

  function weightItemElement(weight) {
    const date = new Date(weight.when);
    const item = document.createElement("div");
    item.className = "feed-item weight-entry";

    const time = document.createElement("div");
    time.className = "feed-time";
    time.textContent = shortDateLabel(date);

    const main = document.createElement("div");
    main.className = "feed-main";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Weight";
    const detail = document.createElement("span");
    detail.className = "feed-detail";
    detail.textContent = weightText(weight.kg);
    main.append(badge, detail);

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
    const first = ascending[0];
    const latest = ascending[ascending.length - 1];
    const changeKg = first && latest ? (Number(latest.kg) || 0) - (Number(first.kg) || 0) : 0;

    const cards = [
      { value: latest ? weightText(latest.kg) : "—", label: "latest weight" },
      {
        value: first && latest && ascending.length > 1
          ? `${changeKg > 0 ? "+" : changeKg < 0 ? "−" : ""}${weightText(Math.abs(changeKg))}`
          : "—",
        label: "change since first"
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

    weightGraphEl.replaceChildren(...(ascending.length ? [buildWeightGraph(ascending)] : []));
    weightGraphEmptyEl.hidden = ascending.length > 0;
    weightTrendEl.textContent = ascending.length > 1
      ? `${changeKg > 0 ? "↑" : changeKg < 0 ? "↓" : "→"} ${weightText(Math.abs(changeKg))} since ${shortDateLabel(new Date(first.when))}`
      : "Add two or more weights to see the change";

    const recent = sortedWeights(weights);
    weightEmptyEl.hidden = recent.length > 0;
    weightListEl.replaceChildren(...recent.map(weightItemElement));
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
      navigator.serviceWorker.register("sw.js?v=15", { updateViaCache: "none" }).then((reg) => {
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
