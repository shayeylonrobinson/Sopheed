(() => {
  const LEGACY_KEY = "sopheed-feeds-v1";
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

  const pages = {
    feeds: $("page-feeds"),
    calendar: $("page-calendar"),
    stats: $("page-stats"),
    data: $("page-data")
  };
  const navButtons = document.querySelectorAll(".bottom-nav button");

  let feeds = [];
  let editingId = null;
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
    const date = new Date(value);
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

    const children = [];
    const gutter = document.createElement("div");
    gutter.className = "week-gutter";
    for (let hour = 0; hour < 24; hour += 1) {
      const label = document.createElement("span");
      label.className = "hour-label";
      label.style.top = `${hour * HOUR_HEIGHT}px`;
      label.textContent = `${pad(hour)}:00`;
      gutter.append(label);
    }
    children.push(gutter);

    days.forEach((date) => {
      const dayFeeds = feedsOnDate(date);
      const column = document.createElement("div");
      column.className = "week-day";
      if (sameDay(date, new Date())) column.classList.add("today");
      if (sameDay(date, selectedDate)) column.classList.add("selected");

      const header = document.createElement("button");
      header.type = "button";
      header.className = "week-day-header";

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

      column.append(header, track);
      children.push(column);
    });
    weekGrid.replaceChildren(...children);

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

  function renderAll() {
    renderSummary();
    renderFeeds();
    renderWeek();
    renderStats();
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

  // ---------- Data tools ----------
  $("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(feeds, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sopheed-feeds-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    dataNote.textContent = `Exported ${feeds.length} feed${feeds.length === 1 ? "" : "s"}.`;
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) throw new Error("File must contain a list of feeds.");
      if (!window.confirm(`Replace the ${feeds.length} feeds on this device with ${parsed.length} from the file?`)) return;
      AppSync.list("feeds").forEach((feed) => AppSync.remove("feeds", feed.id));
      parsed.filter((feed) => feed && feed.when).forEach((feed) => {
        const { id, ...patch } = feed;
        AppSync.upsert("feeds", id || newId(), { ...patch, type: "bottle", source: "Formula" });
      });
      resetForm();
      dataNote.textContent = `Imported ${parsed.length} feed${parsed.length === 1 ? "" : "s"}.`;
    } catch (err) {
      dataNote.textContent = `Import failed: ${err.message}`;
    } finally {
      importInput.value = "";
    }
  });

  $("clear-btn").addEventListener("click", () => {
    if (!window.confirm("Delete all feeds? This also removes them from Google Drive if connected.")) return;
    AppSync.list("feeds").forEach((feed) => AppSync.remove("feeds", feed.id));
    resetForm();
    dataNote.textContent = "All feeds were deleted.";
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
    const titles = { feeds: "Feeds", calendar: "Calendar", stats: "Stats", data: "Data" };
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
      navigator.serviceWorker.register("sw.js").then((reg) => {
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
    renderAll();
  });

  whenInput.value = toLocalInput(new Date());
  amountInput.value = "70";
  showPage(location.hash.slice(1));
  updateStatus();
})();
