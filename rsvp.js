// =======================================
// KONFIGURASI GOOGLE APPS SCRIPT
// =======================================

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwk3qbQfMn9XYovO0JuzbBfaQxx7UScIBKVcBfmH4Ty4NHhHpw0MsMIaBZsnnnOvQ_5LQ/exec";

const guestList = document.getElementById("guestList");
const totalCount = document.getElementById("totalCount");
const hadirCount = document.getElementById("hadirCount");
const tidakHadirCount = document.getElementById("tidakHadirCount");

const loadingMessage = document.getElementById("loadingMessage");
const errorMessage = document.getElementById("errorMessage");
const emptyMessage = document.getElementById("emptyMessage");

const lastUpdated = document.getElementById("lastUpdated");
const refreshButton = document.getElementById("refreshButton");
const searchInput = document.getElementById("searchInput");

let allGuests = [];

let activeFilter = "all";

const exportButton = document.getElementById("exportButton");
const filterButtons = document.querySelectorAll(".filter-btn");

// =======================================
// MEMUAT DATA RSVP
// =======================================

async function loadRSVP() {
  refreshButton.disabled = true;
  refreshButton.textContent = "Memuat...";

  loadingMessage.hidden = false;
  errorMessage.hidden = true;

  try {
    const url = new URL(SCRIPT_URL);
    url.searchParams.set("_refresh", Date.now());

    const response = await fetch(url, {
      method: "GET",
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Gagal mengambil data");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Format data tidak sesuai");
    }

    allGuests = data;

    updateDashboard();

    lastUpdated.textContent =
      "Terakhir diperbarui: " +
      new Date().toLocaleString("id-ID");

  } catch (error) {
    console.error("RSVP Dashboard:", error);
    errorMessage.hidden = false;

  } finally {
    loadingMessage.hidden = true;
    refreshButton.disabled = false;
    refreshButton.textContent = "↻ Perbarui";
  }
}


// =======================================
// MEMBACA DATA
// =======================================

function getField(item, field) {
  const key = Object.keys(item).find(
    key => key.toLowerCase() === field.toLowerCase()
  );

  return key ? item[key] : "";
}

// =======================================
// FORMAT TANGGAL DAN WAKTU RSVP
// =======================================

function formatTimestamp(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta"
  }).format(date);
}

function updateDashboard() {
  const total = allGuests.length;

  const hadir = allGuests.filter(item =>
    String(getField(item, "kehadiran"))
      .trim()
      .toLowerCase() === "hadir"
  ).length;

  const tidakHadir = allGuests.filter(item =>
    String(getField(item, "kehadiran"))
      .trim()
      .toLowerCase() === "tidak hadir"
  ).length;

  totalCount.textContent = total;
  hadirCount.textContent = hadir;
  tidakHadirCount.textContent = tidakHadir;

  renderGuests();
}

// =======================================
// MENAMPILKAN DAFTAR TAMU
// =======================================

function renderGuests() {
  guestList.replaceChildren();

  const keyword = searchInput.value.toLowerCase().trim();

  const filtered = allGuests.filter(item => {
    const nama = String(getField(item, "nama"));
    const ucapan = String(getField(item, "ucapan"));
    const status = String(getField(item, "kehadiran"))
      .trim()
      .toLowerCase();

    const matchKeyword =
      nama.toLowerCase().includes(keyword) ||
      ucapan.toLowerCase().includes(keyword);

    const matchFilter =
      activeFilter === "all" ||
      status === activeFilter;

    return matchKeyword && matchFilter;
  });

  if (allGuests.length === 0) {
    emptyMessage.textContent = "Belum ada data RSVP.";
    emptyMessage.hidden = false;
    return;
  }

  if (filtered.length === 0) {
    emptyMessage.textContent = "Tidak ditemukan data yang sesuai.";
    emptyMessage.hidden = false;
    return;
  }

  emptyMessage.hidden = true;

  filtered.sort((a, b) => {
    const dateA = new Date(getField(a, "timestamp")).getTime();
    const dateB = new Date(getField(b, "timestamp")).getTime();

    if (!Number.isNaN(dateA) && !Number.isNaN(dateB)) {
      return dateB - dateA;
    }

    return 0;
  });

  filtered.forEach(item => {
    const nama = getField(item, "nama") || "Tamu Undangan";
    const kehadiran = getField(item, "kehadiran") || "-";
    const ucapan = getField(item, "ucapan") || "";
    const timestamp = getField(item, "timestamp");

    const card = document.createElement("article");
    card.className = "guest-card";

    const top = document.createElement("div");
    top.className = "guest-top";

    const name = document.createElement("span");
    name.className = "guest-name";
    name.textContent = nama;

    const status = document.createElement("span");
    status.className = "guest-status";
    status.textContent = kehadiran;

    if (String(kehadiran).trim().toLowerCase() === "tidak hadir") {
      status.classList.add("absent");
    }

    const message = document.createElement("p");
    message.className = "guest-message";
    message.textContent = ucapan;

    top.append(name, status);
    card.append(top, message);

    if (timestamp) {
      const time = document.createElement("small");
      time.className = "guest-time";
      time.textContent = formatTimestamp(timestamp);
      card.appendChild(time);
    }

    guestList.appendChild(card);
  });
}

// =======================================
// UNDUH DATA RSVP
// =======================================

function exportRSVP() {
  if (allGuests.length === 0) {
    alert("Belum ada data RSVP untuk diunduh.");
    return;
  }

  const headers = [
    "Tanggal RSVP",
    "Nama",
    "Kehadiran",
    "Ucapan"
  ];

  function escapeCSV(value) {
    let text = String(value ?? "");

    // Mencegah isi sel dianggap sebagai rumus Excel.
    if (/^[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
  }

  const rows = allGuests.map(item => [
    formatTimestamp(getField(item, "timestamp")),
    getField(item, "nama"),
    getField(item, "kehadiran"),
    getField(item, "ucapan")
  ]);

  const csv = [
    headers,
    ...rows
  ].map(row => row.map(escapeCSV).join(",")).join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "Data-RSVP-Lutfi-Mia.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

// =======================================
// TOMBOL DAN PENCARIAN
// =======================================

refreshButton.addEventListener("click", loadRSVP);

searchInput.addEventListener("input", renderGuests);

exportButton.addEventListener("click", exportRSVP);

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    filterButtons.forEach(btn => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    renderGuests();
  });
});


// =======================================
// PEMBARUAN OTOMATIS
// =======================================

loadRSVP();

// Periksa data terbaru setiap 30 detik.
setInterval(loadRSVP, 30000);
