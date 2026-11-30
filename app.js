(() => {
  const LEGACY_KEY = "sopheed-feeds-v1";
  const WEIGHT_UNIT_KEY = "sopheed-weight-unit";
  const $ = (id) => document.getElementById(id);

  const form = $("feed-form");
  const formTitle = $("form-title");
  const saveBtn = $("save-btn");
  const cancelEditBtn = $("cancel-edit");
  const amountInput = $("amount");
  const amountMinusBtn = $("amount-minus");
  const amountPlusBtn = $("amount-plus");
  const whenInput = $("when");
  const timePickerEl = $("time-picker");
  const wheels = {
    year: timePickerEl.querySelector('[data-part="year"]'),
    month: timePickerEl.querySelector('[data-part="month"]'),
    day: timePickerEl.querySelector('[data-part="day"]'),
    hour: timePickerEl.querySelector('[data-part="hour"]'),
    minute: timePickerEl.querySelector('[data-part="minute"]')
  };
  const WHEEL_ITEM_HEIGHT = 44;
  const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MINUTE_OPTIONS = [0, 15, 30, 45];
  let pickerDate = new Date();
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
  const versionBadge = $("version-badge");
  const updateBtn = $("update-btn");
  const lastTimeEl = $("last-time");
  const lastDetailEl = $("last-detail");
  const editBanner = $("edit-banner");
  const syncStateEl = $("sync-state");
  const syncDetailEl = $("sync-detail");
  const driveSourceEl = $("drive-source");
  const lastSyncEl = $("last-sync");
  const appVersion = $("app-version");
  const openDriveLink = $("open-in-drive");
  const connectBtn = $("connect-drive");
  const syncDialog = $("sync-dialog");
  const syncDialogConnect = $("sync-dialog-connect");
  const syncDialogLater = $("sync-dialog-later");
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
  let lastSyncValue = null;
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

  function snapMinute(minute) {
    const snapped = Math.round(Number(minute) / 15) * 15;
    return Math.min(45, Math.max(0, snapped));
  }

  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function yearOptions() {
    const year = new Date().getFullYear();
    const options = [];
    for (let y = year - 10; y <= year + 1; y += 1) options.push(y);
    return options;
  }

  function markWheelSelected(wheel, index) {
    [...wheel.children].forEach((item, i) => {
      const selected = i === index;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", selected ? "true" : "false");
    });
  }

  function renderWheel(part, values, selectedValue, format) {
    const wheel = wheels[part];
    const index = Math.max(0, values.indexOf(selectedValue));
    wheel.replaceChildren(...values.map((value) => {
      const item = document.createElement("div");
      item.className = "wheel-item";
      item.dataset.value = String(value);
      item.setAttribute("role", "option");
      item.textContent = format(value);
      return item;
    }));
    wheel.dataset.selected = String(index);
    wheel.scrollTop = index * WHEEL_ITEM_HEIGHT;
    markWheelSelected(wheel, index);
  }

  function commitPickerDate() {
    whenInput.value = toLocalInput(pickerDate);
  }

  function setPickerDate(date) {
    const source = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    pickerDate = new Date(
      source.getFullYear(), source.getMonth(), source.getDate(),
      source.getHours(), snapMinute(source.getMinutes()), 0, 0
    );
    renderWheel("year", yearOptions(), pickerDate.getFullYear(), (value) => String(value));
    renderWheel("month", MONTH_NAMES.map((_, i) => i), pickerDate.getMonth(), (value) => MONTH_NAMES[value]);
    renderWheel(
      "day",
      Array.from({ length: daysInMonth(pickerDate.getFullYear(), pickerDate.getMonth()) }, (_, i) => i + 1),
      pickerDate.getDate(),
      (value) => pad(value)
    );
    renderWheel("hour", Array.from({ length: 24 }, (_, i) => i), pickerDate.getHours(), (value) => pad(value));
    renderWheel("minute", MINUTE_OPTIONS, pickerDate.getMinutes(), (value) => pad(value));
    commitPickerDate();
  }

  Object.entries(wheels).forEach(([part, wheel]) => {
    wheel.addEventListener("scroll", () => {
      const index = Math.max(0, Math.min(
        wheel.children.length - 1,
        Math.round(wheel.scrollTop / WHEEL_ITEM_HEIGHT)
      ));
      if (wheel.dataset.selected === String(index)) return;
      const item = wheel.children[index];
      if (!item) return;
      markWheelSelected(wheel, index);
      wheel.dataset.selected = String(index);
      const value = Number(item.dataset.value);

      if (part === "year" || part === "month") {
        const year = part === "year" ? value : pickerDate.getFullYear();
        const month = part === "month" ? value : pickerDate.getMonth();
        const day = Math.min(pickerDate.getDate(), daysInMonth(year, month));
        pickerDate = new Date(year, month, day, pickerDate.getHours(), pickerDate.getMinutes());
        renderWheel(
          "day",
          Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1),
          day,
          (v) => pad(v)
        );
      } else if (part === "day") {
        pickerDate.setDate(value);
      } else if (part === "hour") {
        pickerDate.setHours(value);
      } else if (part === "minute") {
        pickerDate.setMinutes(value);
      }
      commitPickerDate();
    });

    wheel.addEventListener("click", (event) => {
      const item = event.target.closest(".wheel-item");
      if (!item) return;
      const index = [...wheel.children].indexOf(item);
      wheel.scrollTo({ top: index * WHEEL_ITEM_HEIGHT, behavior: "smooth" });
    });

    timePickerEl.querySelectorAll(`[data-step-part="${part}"]`).forEach((button) => {
      button.addEventListener("click", () => {
        const index = Math.max(0, Math.min(
          wheel.children.length - 1,
          Number(wheel.dataset.selected) + Number(button.dataset.delta)
        ));
        wheel.scrollTop = index * WHEEL_ITEM_HEIGHT;
        wheel.dispatchEvent(new Event("scroll"));
      });
    });
  });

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

  function feedAmountClass(amount) {
    const ml = Number(amount) || 0;
    if (ml >= 120) return "amount-high";
    if (ml >= 80) return "amount-mid";
    return "amount-low";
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

  function compactWeightText(kg) {
    return `${Number(valueFromKg(kg, weightUnit).toFixed(2))} ${weightUnit}`;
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

  function elapsedDays(from, to) {
    const diff = new Date(to) - new Date(from);
    return diff > 0 ? diff / 86_400_000 : 0;
  }

  function rateFor(list, index) {
    if (index <= 0) return null;
    const days = elapsedDays(list[index - 1].when, list[index].when);
    if (!(days > 0)) return null;
    return ((Number(list[index].kg) || 0) - (Number(list[index - 1].kg) || 0)) * 1000 / days;
  }

  function formatRate(rate) {
    if (rate === null || !Number.isFinite(rate)) return "—";
    const amount = Math.abs(rate) >= 100 ? Math.round(Math.abs(rate)) : Number(Math.abs(rate).toFixed(1));
    return `${rate > 0 ? "+" : rate < 0 ? "−" : ""}${amount} g/day`;
  }

  function formatWeightDelta(kg) {
    const rounded = Number(valueFromKg(kg, weightUnit).toFixed(3));
    const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
    return `${sign}${Math.abs(rounded)} ${weightUnit}`;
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

  const WHO_GIRL_Z_P10 = -1.281552;
  const WHO_GIRL_Z_P50 = 0;
  const WHO_GIRL_Z_P90 = 1.281552;
  const WHO_GIRL_PERCENTILES = [
    { z: WHO_GIRL_Z_P10, label: "10th" },
    { z: WHO_GIRL_Z_P50, label: "50th" },
    { z: WHO_GIRL_Z_P90, label: "90th" }
  ];

  function whoGirlLms(ageDays) {
    const months = Math.min(24, Math.max(0, ageDays / DAYS_PER_MONTH));
    let i = 0;
    while (i < WHO_GIRLS_WFA.length - 2 && WHO_GIRLS_WFA[i + 1][0] < months) i += 1;
    const a = WHO_GIRLS_WFA[i];
    const b = WHO_GIRLS_WFA[i + 1];
    const t = b[0] === a[0] ? 0 : (months - a[0]) / (b[0] - a[0]);
    return {
      l: a[1] + (b[1] - a[1]) * t,
      m: a[2] + (b[2] - a[2]) * t,
      s: a[3] + (b[3] - a[3]) * t
    };
  }

  function girlWeightZ(kg, ageDays) {
    const weight = Number(kg);
    if (!(weight > 0)) return null;
    const { l, m, s } = whoGirlLms(ageDays);
    const z = Math.abs(l) < 1e-6
      ? Math.log(weight / m) / s
      : (Math.pow(weight / m, l) - 1) / (l * s);
    return Number.isFinite(z) ? z : null;
  }

  function percentileFromZ(z) {
    if (z === null || !Number.isFinite(z)) return null;
    return Math.max(0.135, Math.min(99.865, normalCdf(z) * 100));
  }

  function girlWeightPercentile(kg, ageDays) {
    return percentileFromZ(girlWeightZ(kg, ageDays));
  }

  function whoGirlWeightAtZ(ageDays, z) {
    const { l, m, s } = whoGirlLms(ageDays);
    return Math.abs(l) < 1e-6
      ? m * Math.exp(s * z)
      : m * Math.pow(1 + l * s * z, 1 / l);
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

  function buildWeightGraph(points, babyZ = null) {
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
      "aria-label": `Weight graph with WHO 10th, 50th, and 90th percentiles plus your baby's closest track`
    });

    const birth = points[0];
    const ages = points.map((item) => daysBetween(birth.when, item.when));
    const minAge = Math.min(...ages);
    const maxAge = Math.max(...ages);
    const ageRange = maxAge - minAge;
    const xForAge = (age) => (ageRange > 0
      ? left + ((age - minAge) / ageRange) * plotWidth
      : left + plotWidth / 2);

    const shownValues = points.map((item) => valueFromKg(Number(item.kg) || 0, weightUnit));
    const steps = Math.max(24, Math.min(120, ageRange));
    const samplesForZ = (z) => {
      const samples = [];
      for (let i = 0; i <= steps; i += 1) {
        const age = minAge + (ageRange * i) / steps;
        const kg = whoGirlWeightAtZ(age, z);
        samples.push({ age, value: valueFromKg(kg, weightUnit) });
      }
      return samples;
    };
    const percentileSamples = WHO_GIRL_PERCENTILES.map((percentile, index) => ({
      ...percentile,
      key: `percentile-${index}`,
      samples: samplesForZ(percentile.z)
    }));
    if (babyZ !== null && Number.isFinite(babyZ)) {
      percentileSamples.push({
        z: babyZ,
        key: "percentile-baby",
        label: `Baby ~${percentileLabel(percentileFromZ(babyZ)).replace(" percentile", "")}`,
        baby: true,
        samples: samplesForZ(babyZ)
      });
    }
    const referenceValues = percentileSamples.flatMap((series) =>
      series.samples.map((sample) => sample.value));
    const weightDomain = niceDomain(
      Math.min(...shownValues, ...referenceValues),
      Math.max(...shownValues, ...referenceValues),
      6
    );

    const yWeight = (value) => top
      + ((weightDomain.max - value) / (weightDomain.max - weightDomain.min)) * plotHeight;

    weightDomain.ticks.forEach((value) => {
      const y = yWeight(value);
      svg.append(svgNode("line", {
        class: "weight-grid", x1: left, y1: y.toFixed(1), x2: width - right, y2: y.toFixed(1)
      }));
      svg.append(svgNode("text", {
        class: "weight-axis-label", x: left - 5, y: (y + 3).toFixed(1), "text-anchor": "end"
      }, axisNumber(value)));
    });

    svg.append(svgNode("text", {
      class: "weight-axis-title", x: left - 5, y: 9, "text-anchor": "end"
    }, weightUnit));

    percentileSamples.forEach((series) => {
      const path = svgNode("polyline", {
        class: `percentile-curve ${series.key}`,
        points: series.samples.map((sample) =>
          `${xForAge(sample.age).toFixed(1)},${yWeight(sample.value).toFixed(1)}`).join(" ")
      });
      path.append(svgNode("title", {}, series.baby
        ? `Your baby's closest percentile track (${series.label})`
        : `${series.label} percentile (WHO girls)`));
      svg.append(path);
    });

    const labelItems = percentileSamples.map((series) => {
      const last = series.samples[series.samples.length - 1];
      return {
        series,
        y: Math.max(top + 7, Math.min(top + plotHeight, yWeight(last.value) + 3))
      };
    }).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labelItems.length; i += 1) {
      if (labelItems[i].y - labelItems[i - 1].y < 10) {
        labelItems[i].y = labelItems[i - 1].y + 10;
      }
    }
    const overflow = labelItems.length
      ? labelItems[labelItems.length - 1].y - (top + plotHeight)
      : 0;
    if (overflow > 0) {
      labelItems.forEach((item) => { item.y = Math.max(top + 7, item.y - overflow); });
    }
    labelItems.forEach(({ series, y }) => {
      svg.append(svgNode("text", {
        class: `percentile-label ${series.key}`,
        x: width - right + 7,
        y: y.toFixed(1),
        "text-anchor": "start"
      }, series.label));
    });

    const coords = points.map((item, i) => ({
      item,
      age: ages[i],
      x: xForAge(ages[i])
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
    item.className = `feed-item ${feedAmountClass(feed.amount)}`;

    const time = document.createElement("div");
    time.className = "feed-time";
    time.textContent = timeLabel(date);

    const main = document.createElement("div");
    main.className = "feed-main";
    const icon = document.createElement("span");
    icon.className = "feed-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "🍼";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Formula";
    const detail = document.createElement("span");
    detail.className = "feed-detail";
    detail.textContent = `${Number(feed.amount) || 0} ml`;
    main.append(icon, badge, detail);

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
        marker.className = `feed-marker ${feedAmountClass(feed.amount)}`;
        marker.style.top = `${Math.min(Math.round((minutes / 60) * HOUR_HEIGHT), 24 * HOUR_HEIGHT - 24)}px`;
        const icon = document.createElement("span");
        icon.className = "feed-marker-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "🍼";
        const label = document.createElement("span");
        label.className = "feed-marker-label";
        label.textContent = `${Number(feed.amount) || 0} ml`;
        marker.append(icon, label);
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
    const maxMl = Math.max(1, ...totals);
    const maxCount = Math.max(1, ...counts);

    statsList.replaceChildren(...days.map((day, i) => {
      const row = document.createElement("div");
      row.className = "stat-row";
      const dayLabel = i === 6 ? "Today" : day.toLocaleDateString(undefined, { weekday: "short" });
      row.setAttribute("aria-label", `${dayLabel}: ${totals[i]} ml, ${counts[i]} bottle${counts[i] === 1 ? "" : "s"}`);

      const label = document.createElement("span");
      label.className = "day";
      label.textContent = dayLabel;

      const bars = document.createElement("div");
      bars.className = "stat-bars";
      const mlTrack = document.createElement("div");
      mlTrack.className = "bar-track";
      const mlFill = document.createElement("div");
      mlFill.className = "bar-fill";
      mlFill.style.width = `${Math.round((totals[i] / maxMl) * 100)}%`;
      mlTrack.append(mlFill);
      const bottleTrack = document.createElement("div");
      bottleTrack.className = "bar-track bottle-track";
      const bottleFill = document.createElement("div");
      bottleFill.className = "bar-fill bottle-fill";
      bottleFill.style.width = `${Math.round((counts[i] / maxCount) * 100)}%`;
      bottleTrack.append(bottleFill);
      bars.append(mlTrack, bottleTrack);

      const values = document.createElement("div");
      values.className = "stat-values";
      const total = document.createElement("span");
      total.className = "count";
      total.textContent = `${totals[i]} ml`;
      const bottles = document.createElement("span");
      bottles.className = "bottle-count";
      bottles.textContent = `🍼 ${counts[i]}`;
      values.append(total, bottles);

      row.append(label, bars, values);
      return row;
    }));
  }

  function weightItemElement(weight, birth, isBirth, deltaInfo) {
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
    const refs = document.createElement("div");
    refs.className = "weight-percentile-values";
    refs.textContent = [
      `10th ${compactWeightText(whoGirlWeightAtZ(ageDays, WHO_GIRL_Z_P10))}`,
      `50th ${compactWeightText(whoGirlWeightAtZ(ageDays, WHO_GIRL_Z_P50))}`,
      `90th ${compactWeightText(whoGirlWeightAtZ(ageDays, WHO_GIRL_Z_P90))}`
    ].join(" · ");

    const change = document.createElement("div");
    change.className = "weight-change";
    if (deltaInfo) {
      const parts = [formatWeightDelta(deltaInfo.kg), formatRate(deltaInfo.rate)];
      if (deltaInfo.fromBirth !== null && Number.isFinite(deltaInfo.fromBirth)) {
        parts.push(`${formatRate(deltaInfo.fromBirth)} from birth`);
      }
      change.textContent = parts.join(" · ");
    } else {
      change.classList.add("no-previous");
      change.textContent = "First entry";
    }
    main.append(badge, detail, meta, refs, change);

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
    const babyZ = latest ? girlWeightZ(latest.kg, latestAgeDays) : null;
    const latestPercentile = percentileFromZ(babyZ);

    const cards = [
      { value: latest ? weightText(latest.kg) : "—", label: "latest weight" },
      { value: ascending.length > 1 ? formatRate(latestRate) : "—", label: "latest weight of change" },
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
      ? [buildWeightGraph(ascending, babyZ)]
      : []));
    weightGraphEmptyEl.hidden = ascending.length > 0;

    const recent = sortedWeights(weights);
    const deltas = new Map();
    ascending.forEach((weight, i) => {
      if (i === 0) return;
      const previous = ascending[i - 1];
      const birthDays = elapsedDays(birth.when, weight.when);
      const kgFromBirth = (Number(weight.kg) || 0) - (Number(birth.kg) || 0);
      deltas.set(weight.id, {
        kg: (Number(weight.kg) || 0) - (Number(previous.kg) || 0),
        rate: rateFor(ascending, i),
        fromBirth: birthDays > 0 ? kgFromBirth * 1000 / birthDays : null
      });
    });
    weightEmptyEl.hidden = recent.length > 0;
    weightListEl.replaceChildren(...recent.map((weight) =>
      weightItemElement(weight, birth, !!birth && weight.id === birth.id, deltas.get(weight.id))));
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
    setPickerDate(new Date());
    amountInput.value = "100";
  }

  function startEdit(id) {
    const feed = feeds.find((item) => item.id === id);
    if (!feed) return;
    editingId = id;
    amountInput.value = feed.amount || "";
    setPickerDate(new Date(feed.when));
    formTitle.textContent = "Edit bottle feed";
    saveBtn.textContent = "Save changes";
    editBanner.hidden = false;
    cancelEditBtn.hidden = false;
    showPage("feeds");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  cancelEditBtn.addEventListener("click", resetForm);

  function stepAmount(delta) {
    const current = Number(amountInput.value);
    const base = Number.isFinite(current) ? current : 100;
    amountInput.value = String(Math.max(0, Math.round((base + delta) * 100) / 100));
  }

  amountMinusBtn.addEventListener("click", () => stepAmount(-5));
  amountPlusBtn.addEventListener("click", () => stepAmount(5));

  function deleteFeed(id) {
    if (!window.confirm("Delete this feed?")) return;
    AppSync.remove("feeds", id);
    if (editingId === id) resetForm();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const existing = editingId ? feeds.find((item) => item.id === editingId) : null;
    const record = {
      type: "bottle",
      source: "Formula",
      amount: Number(amountInput.value) || 0,
      when: fromInput(whenInput.value).toISOString(),
      updatedAt: Date.now()
    };
    if (existing && existing.notes) record.notes = existing.notes;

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

  // ---------- Last sync display ----------
  function formatLastSync(timestamp) {
    const date = new Date(timestamp);
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function renderLastSync(timestamp) {
    lastSyncEl.hidden = !timestamp;
    if (!timestamp) return;
    const label = formatLastSync(timestamp);
    lastSyncEl.textContent = `Last synced: ${label}`;
    lastSyncEl.title = label;
  }

  setInterval(() => renderLastSync(lastSyncValue), 60000);

  // ---------- Drive sync UI ----------
  let syncAttentionHandled = false;

  function closeSyncDialog() {
    if (typeof syncDialog.close === "function" && syncDialog.open) syncDialog.close();
    else syncDialog.removeAttribute("open");
  }

  function showSyncDialog() {
    if (syncDialog.open) return;
    if (typeof syncDialog.showModal === "function") syncDialog.showModal();
    else syncDialog.setAttribute("open", "");
  }

  function connectDrive() {
    inviteNote.textContent = "";
    openNote.textContent = "";
    AppSync.connect();
  }

  AppSync.onStatus((info) => {
    syncStateEl.textContent = info.message;
    syncStateEl.className = `sync-state ${info.state}`;
    syncDetailEl.textContent = info.fileLabel || "";
    const sourceText = info.source === "shared"
      ? "Syncing to: Shared file"
      : info.source === "own" ? "Syncing to: My Drive" : "";
    driveSourceEl.hidden = !sourceText;
    driveSourceEl.textContent = sourceText;
    driveSourceEl.title = info.fileLabel || "";
    lastSyncValue = info.lastSyncAt || null;
    renderLastSync(lastSyncValue);
    openDriveLink.hidden = !info.fileId;
    if (info.fileId) openDriveLink.href = `https://drive.google.com/file/d/${encodeURIComponent(info.fileId)}/view`;
    connectBtn.hidden = !info.needsConnect;
    shareForm.hidden = !info.connected;
    openSharedBtn.hidden = !info.connected;

    if (info.connected) {
      syncAttentionHandled = false;
      closeSyncDialog();
    }
    if (info.needsConnect && !syncAttentionHandled) {
      syncAttentionHandled = true;
      showSyncDialog();
    }
  });

  AppAuth.onAuthChange((info) => {
    if (info.signedIn) return;
    syncAttentionHandled = false;
    closeSyncDialog();
    connectBtn.hidden = true;
    shareForm.hidden = true;
    openSharedBtn.hidden = true;
    driveSourceEl.hidden = true;
    lastSyncEl.hidden = true;
  });

  connectBtn.addEventListener("click", connectDrive);
  syncDialogConnect.addEventListener("click", () => {
    closeSyncDialog();
    connectDrive();
  });
  syncDialogLater.addEventListener("click", closeSyncDialog);
  syncDialog.addEventListener("click", (event) => {
    if (event.target === syncDialog) closeSyncDialog();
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
    const titles = { feeds: "Feeds", calendar: "History", stats: "Stats", weight: "Weight", data: "Settings" };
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
      navigator.serviceWorker.register("sw.js?v=37", { updateViaCache: "none" }).then((reg) => {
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
  appVersion.textContent = `Version: ${window.APP_VERSION || "unknown"} · v${cacheVersion}`;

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

  setPickerDate(new Date());
  amountInput.value = "100";
  weightUnitSelect.value = weightUnit;
  weightDateInput.value = toDateInput(new Date());
  const startingWeight = sortedWeights(weights)[0];
  weightAmountInput.value = startingWeight ? String(valueFromKg(startingWeight.kg, weightUnit)) : "";
  showPage(location.hash.slice(1));
  updateStatus();
})();
