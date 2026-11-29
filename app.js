(() => {
  const STORAGE_KEY = "sopheed-feeds-v1";
  const $ = (id) => document.getElementById(id);

  const form = $("feed-form");
  const formTitle = $("form-title");
  const saveBtn = $("save-btn");
  const cancelEditBtn = $("cancel-edit");
  const whenInput = $("when");
  const notesInput = $("notes");
  const amountInput = $("amount");
  const sourceInput = $("source");
  const sideInput = $("side");
  const durationInput = $("duration");
  const foodInput = $("food");
  const timerBtn = $("timer-btn");
  const timerDisplay = $("timer-display");
  const summaryEl = $("summary");
  const feedList = $("feed-list");
  const emptyEl = $("empty");
  const statsList = $("stats-list");
  const onlineStatus = $("online-status");
  const dataNote = $("data-note");
  const importInput = $("import-input");
  const appVersion = $("app-version");
  const versionBadge = $("version-badge");
  const updateBtn = $("update-btn");

  const pages = {
    feeds: $("page-feeds"),
    stats: $("page-stats"),
    data: $("page-data")
  };
  const navButtons = document.querySelectorAll(".bottom-nav button");
  const typeButtons = document.querySelectorAll(".segmented button");

  let feeds = loadFeeds();
  let editingId = null;
  let selectedType = "bottle";
  let timerStart = null;
  let timerHandle = null;

  // ---------- Storage ----------
  function loadFeeds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((f) => f && f.when) : [];
    } catch (err) {
      console.warn("Could not load saved feeds:", err);
      return [];
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(feeds));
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
    const yesterday = new Date(Date.now() - 86_400_000);
    if (sameDay(date, yesterday)) return "Yesterday";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function dateLabel(date) {
    if (sameDay(date, new Date())) return "Today";
    if (sameDay(date, new Date(Date.now() - 86_400_000))) return "Yesterday";
    return date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  }

  function detailText(feed) {
    if (feed.type === "bottle") {
      return [feed.amount ? `${feed.amount} ml` : null, feed.source].filter(Boolean).join(" · ") || "Bottle feed";
    }
    if (feed.type === "breast") {
      return [feed.side, feed.duration ? `${feed.duration} min` : null].filter(Boolean).join(" · ") || "Breastfeed";
    }
    return feed.food || "Solid food";
  }

  // ---------- Rendering ----------
  function renderSummary() {
    const today = new Date();
    const todaysFeeds = feeds.filter((f) => sameDay(new Date(f.when), today));
    const ml = todaysFeeds
      .filter((f) => f.type === "bottle")
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    const minutes = todaysFeeds
      .filter((f) => f.type === "breast")
      .reduce((sum, f) => sum + (Number(f.duration) || 0), 0);
    const last = feeds.slice().sort((a, b) => new Date(b.when) - new Date(a.when))[0];

    const cards = [
      { label: "Feeds today", value: String(todaysFeeds.length), sub: "all types" },
      { label: "Milk today", value: `${ml} ml`, sub: "bottle feeds" },
      { label: "Nursing today", value: `${minutes} min`, sub: "breast feeds" },
      {
        label: "Last feed",
        value: last ? relativeTime(new Date(last.when)) : "—",
        sub: last ? timeLabel(new Date(last.when)) : "nothing logged yet"
      }
    ];

    summaryEl.replaceChildren(...cards.map((card) => {
      const el = document.createElement("div");
      el.className = "stat";
      const label = document.createElement("span");
      label.className = "stat-label";
      label.textContent = card.label;
      const value = document.createElement("span");
      value.className = "stat-value";
      value.textContent = card.value;
      const sub = document.createElement("span");
      sub.className = "stat-sub";
      sub.textContent = card.sub;
      el.append(label, value, sub);
      return el;
    }));
  }

  function renderFeeds() {
    const sorted = feeds.slice().sort((a, b) => new Date(b.when) - new Date(a.when));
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

      const item = document.createElement("div");
      item.className = "feed-item";

      const time = document.createElement("div");
      time.className = "feed-time";
      time.textContent = timeLabel(date);

      const main = document.createElement("div");
      main.className = "feed-main";
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = feed.type || "feed";
      const detail = document.createElement("span");
      detail.className = "feed-detail";
      detail.textContent = detailText(feed);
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
      feedList.append(item);
    });
  }

  function renderStats() {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      days.push(day);
    }
    const counts = days.map((day) => feeds.filter((f) => sameDay(new Date(f.when), day)).length);
    const max = Math.max(1, ...counts);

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
      fill.style.width = `${Math.round((counts[i] / max) * 100)}%`;
      track.append(fill);
      const count = document.createElement("span");
      count.className = "count";
      count.textContent = `${counts[i]} feed${counts[i] === 1 ? "" : "s"}`;
      row.append(label, track, count);
      return row;
    }));
  }

  function renderAll() {
    renderSummary();
    renderFeeds();
    renderStats();
  }

  // ---------- Form ----------
  function selectType(type) {
    selectedType = type;
    typeButtons.forEach((button) => button.classList.toggle("active", button.dataset.type === type));
    $("bottle-fields").hidden = type !== "bottle";
    $("breast-fields").hidden = type !== "breast";
    $("solid-fields").hidden = type !== "solid";
    if (type !== "breast") stopTimer(false);
  }

  typeButtons.forEach((button) => {
    button.addEventListener("click", () => selectType(button.dataset.type));
  });

  function resetForm() {
    form.reset();
    editingId = null;
    formTitle.textContent = "Log a feed";
    saveBtn.textContent = "Save feed";
    cancelEditBtn.hidden = true;
    whenInput.value = toLocalInput(new Date());
    selectType("bottle");
  }

  function startEdit(id) {
    const feed = feeds.find((f) => f.id === id);
    if (!feed) return;
    editingId = id;
    selectType(feed.type || "bottle");
    amountInput.value = feed.amount || "";
    sourceInput.value = feed.source || "Breast milk";
    sideInput.value = feed.side || "Left";
    durationInput.value = feed.duration || "";
    foodInput.value = feed.food || "";
    whenInput.value = toLocalInput(new Date(feed.when));
    notesInput.value = feed.notes || "";
    formTitle.textContent = "Edit feed";
    saveBtn.textContent = "Save changes";
    cancelEditBtn.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  cancelEditBtn.addEventListener("click", resetForm);

  function deleteFeed(id) {
    if (!window.confirm("Delete this feed?")) return;
    feeds = feeds.filter((f) => f.id !== id);
    persist();
    if (editingId === id) resetForm();
    renderAll();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const base = {
      type: selectedType,
      when: fromInput(whenInput.value).toISOString(),
      notes: notesInput.value.trim(),
      updatedAt: Date.now()
    };

    let record;
    if (selectedType === "bottle") {
      record = { ...base, amount: Number(amountInput.value) || 0, source: sourceInput.value };
    } else if (selectedType === "breast") {
      record = { ...base, side: sideInput.value, duration: Number(durationInput.value) || 0 };
    } else {
      record = { ...base, food: foodInput.value.trim() };
    }

    if (editingId) {
      const index = feeds.findIndex((f) => f.id === editingId);
      if (index >= 0) feeds[index] = { ...feeds[index], ...record };
    } else {
      feeds.push({ ...record, id: newId(), createdAt: Date.now() });
    }

    persist();
    resetForm();
    renderAll();
  });

  // ---------- Breastfeeding timer ----------
  function formatTimer(ms) {
    const total = Math.floor(ms / 1000);
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  }

  function updateTimer() {
    if (timerStart) timerDisplay.textContent = formatTimer(Date.now() - timerStart);
  }

  function startTimer() {
    timerStart = Date.now();
    timerBtn.textContent = "Stop & use";
    timerBtn.classList.add("running");
    timerDisplay.hidden = false;
    updateTimer();
    timerHandle = window.setInterval(updateTimer, 1000);
  }

  function stopTimer(apply) {
    if (timerHandle) {
      window.clearInterval(timerHandle);
      timerHandle = null;
    }
    const elapsed = timerStart ? Date.now() - timerStart : 0;
    timerStart = null;
    timerBtn.textContent = "Start timer";
    timerBtn.classList.remove("running");
    timerDisplay.hidden = true;
    if (apply && elapsed > 0) {
      durationInput.value = String(Math.max(1, Math.round(elapsed / 60_000)));
    }
  }

  timerBtn.addEventListener("click", () => {
    if (timerStart) stopTimer(true);
    else startTimer();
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
      feeds = parsed.filter((f) => f && f.when).map((f) => ({ ...f, id: f.id || newId() }));
      persist();
      resetForm();
      renderAll();
      dataNote.textContent = `Imported ${feeds.length} feed${feeds.length === 1 ? "" : "s"}.`;
    } catch (err) {
      dataNote.textContent = `Import failed: ${err.message}`;
    } finally {
      importInput.value = "";
    }
  });

  $("clear-btn").addEventListener("click", () => {
    if (!window.confirm("Delete all feeds on this device? This cannot be undone.")) return;
    feeds = [];
    persist();
    resetForm();
    renderAll();
    dataNote.textContent = "All feeds were deleted.";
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
    const titles = { feeds: "Feeds", stats: "Stats", data: "Data" };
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
  whenInput.value = toLocalInput(new Date());
  selectType("bottle");
  renderAll();
  showPage(location.hash.slice(1));
  updateStatus();
})();
