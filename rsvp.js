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

    return (
      nama.toLowerCase().includes(keyword) ||
      ucapan.toLowerCase().includes(keyword)
    );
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

  // Data terbaru ditampilkan lebih dahulu jika timestamp tersedia.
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

    if (String(kehadiran).toLowerCase() === "tidak hadir") {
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

      const parsedDate = new Date(timestamp);

      time.textContent = Number.isNaN(parsedDate.getTime())
        ? timestamp
        : parsedDate.toLocaleString("id-ID");

      card.appendChild(time);
    }

    guestList.appendChild(card);
  });
}


// =======================================
// TOMBOL DAN PENCARIAN
// =======================================

refreshButton.addEventListener("click", loadRSVP);

searchInput.addEventListener("input", renderGuests);


// =======================================
// PEMBARUAN OTOMATIS
// =======================================

loadRSVP();

// Periksa data terbaru setiap 30 detik.
setInterval(loadRSVP, 30000);
