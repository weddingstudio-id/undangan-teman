
/* =========================================================
   LUTFI & MIA — WEDDING INVITATION
   File: script.js
   ========================================================= */

(() => {
  "use strict";

  // Masukkan URL Google Apps Script milik Lutfi & Mia
  // setelah Google Sheets selesai disiapkan.
  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwk3qbQfMn9XYovO0JuzbBfaQxx7UScIBKVcBfmH4Ty4NHhHpw0MsMIaBZsnnnOvQ_5LQ/exec";

  // Tanggal akad: 27 Desember 2026 pukul 08.00 WIB
  const WEDDING_DATE = new Date(2026, 11, 27, 8, 0, 0).getTime();

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  document.addEventListener("DOMContentLoaded", () => {
    setGuestName();
    startCountdown();
    setupInvitationOpening();
    setupMusic();
    setupCopyButtons();
    setupRSVP();
  });

  // =========================================================
  // NAMA TAMU DARI URL (?to=Nama+Tamu)
  // =========================================================

 function setGuestName() {
  const guestBox = $(".guest-box");
  if (!guestBox) return;

  const params = new URLSearchParams(window.location.search);
  const guestName = params.get("to");

  const nameTarget =
    $("#guest-name") ||
    $(".guest-name", guestBox);

  if (nameTarget) {
    nameTarget.textContent =
      guestName && guestName.trim()
        ? guestName.trim()
        : "Bapak/Ibu/Saudara/i";
  }
}
   
  // =========================================================
  // COUNTDOWN
  // =========================================================

  function startCountdown() {
    const fields = {
      days: $("#days"),
      hours: $("#hours"),
      minutes: $("#minutes"),
      seconds: $("#seconds")
    };

    if (!Object.values(fields).some(Boolean)) return;

    function update() {
      const distance = WEDDING_DATE - Date.now();

      if (distance <= 0) {
        Object.values(fields).forEach(field => {
          if (field) field.textContent = "0";
        });
        return;
      }

      const values = {
        days: Math.floor(distance / 86400000),
        hours: Math.floor(
          (distance % 86400000) / 3600000
        ),
        minutes: Math.floor(
          (distance % 3600000) / 60000
        ),
        seconds: Math.floor(
          (distance % 60000) / 1000
        )
      };

      Object.entries(values).forEach(([key, value]) => {
        if (fields[key]) {
          fields[key].textContent =
            String(value).padStart(2, "0");
        }
      });
    }

    update();
    window.setInterval(update, 1000);
  }

  // =========================================================
  // BUKA UNDANGAN
  // =========================================================

  function setupInvitationOpening() {
    const openButton = $("#openInvitation");
    if (!openButton) return;

    openButton.addEventListener("click", () => {
      document.body.classList.add("opened");

      const mainContent = $("#main-content");
      if (mainContent) {
        mainContent.setAttribute("aria-hidden", "false");
      }

      const cover = $("#cover");
      if (cover) {
        cover.setAttribute("aria-hidden", "true");
      }

      // Musik dimulai setelah interaksi pengguna.
      playMusic();

      window.setTimeout(() => {
        const firstSection = $("#main-content");

        if (firstSection) {
          firstSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }
      }, 100);
    });
  }

  // =========================================================
  // MUSIK LATAR
  // =========================================================

  function audioElement() {
    return (
      $("#weddingMusic") ||
      $("#bgMusic") ||
      $("#music") ||
      $("audio")
    );
  }

  function musicButton() {
    return (
      $("#musicToggle") ||
      $("#musicButton") ||
      $(".music-btn")
    );
  }

  function setupMusic() {
    const button = musicButton();
    const audio = audioElement();

    if (!button || !audio) return;

    button.addEventListener("click", async () => {
      if (audio.paused) {
        await playMusic();
      } else {
        audio.pause();
        updateMusicButton(false);
      }
    });

    audio.addEventListener("play", () => {
      updateMusicButton(true);
    });

    audio.addEventListener("pause", () => {
      updateMusicButton(false);
    });
  }

async function playMusic() {
  const audio = audioElement();
  if (!audio) return;

  try {
    audio.volume = 1;
    await audio.play();
    updateMusicButton(true);
  } catch (error) {
    console.error("Musik gagal diputar:", error);
    updateMusicButton(false);
  }
}

function updateMusicButton(isPlaying) {
  const button = musicButton();
  if (!button) return;

  button.classList.toggle("is-playing", isPlaying);

  button.textContent = "♫";

  button.setAttribute(
    "aria-label",
    isPlaying ? "Matikan musik" : "Putar musik"
  );

  button.setAttribute(
    "aria-pressed",
    String(isPlaying)
  );

  button.title = isPlaying
    ? "Musik sedang menyala"
    : "Musik sedang mati";
}

  // Jeda musik saat pengguna meninggalkan tab.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      const audio = audioElement();

      if (audio && !audio.paused) {
        audio.pause();
      }
    }
  });

  // =========================================================
  // SALIN NOMOR REKENING
  // Mendukung data-copy dan data-message.
  // =========================================================

  function setupCopyButtons() {
    document.addEventListener("click", async event => {
      const button = event.target.closest(
        "[data-copy], [data-message]"
      );

      if (!button) return;

      const value =
        button.getAttribute("data-copy") ||
        button.getAttribute("data-message");

      if (!value) return;

      const originalText = button.textContent;

      try {
        await copyText(value);
        button.textContent = "Berhasil disalin!";
      } catch (error) {
        button.textContent = "Gagal menyalin";
      }

      window.setTimeout(() => {
        button.textContent = originalText;
      }, 1800);
    });
  }

  async function copyText(value) {
    if (
      navigator.clipboard &&
      window.isSecureContext
    ) {
      return navigator.clipboard.writeText(value);
    }

    const temporary = document.createElement("textarea");

    temporary.value = value;
    temporary.setAttribute("readonly", "");

    temporary.style.position = "fixed";
    temporary.style.opacity = "0";

    document.body.appendChild(temporary);
    temporary.select();

    const successful = document.execCommand("copy");

    temporary.remove();

    if (!successful) {
      throw new Error("Clipboard tidak tersedia");
    }
  }

  // =========================================================
  // RSVP GOOGLE SHEETS
  // Field: nama, kehadiran, ucapan.
  // =========================================================

  function setupRSVP() {
    const form = $("#wishForm");
    const list = $("#wishList");
    const count = $("#wishCount");
    const message = $("#rsvpMessage");

    if (!form) return;

    const nameInput = $("#nama", form);
    const attendanceInput = $("#kehadiran", form);
    const wishInput = $("#ucapan", form);

    loadWishes();

    form.addEventListener("submit", async event => {
      event.preventDefault();

      if (
        !nameInput ||
        !attendanceInput ||
        !wishInput
      ) {
        showRSVPMessage(
          "Formulir belum lengkap. Silakan periksa kembali.",
          "error"
        );
        return;
      }

      const data = {
        nama: nameInput.value.trim(),
        kehadiran: attendanceInput.value.trim(),
        ucapan: wishInput.value.trim()
      };

      if (
        !data.nama ||
        !data.kehadiran ||
        !data.ucapan
      ) {
        showRSVPMessage(
          "Mohon lengkapi nama, kehadiran, dan ucapan.",
          "error"
        );
        return;
      }

      if (!SCRIPT_URL) {
        showRSVPMessage(
          "Form RSVP belum diaktifkan. Tautan Google Sheets akan disambungkan setelah disiapkan.",
          "error"
        );
        return;
      }

      const submitButton = $(
        'button[type="submit"]',
        form
      );

      const oldButtonText = submitButton
        ? submitButton.textContent
        : "";

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Mengirim...";
      }

      try {
        const response = await fetch(SCRIPT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8"
          },
          body: JSON.stringify(data),
          redirect: "follow"
        });

        if (!response.ok) {
          throw new Error("Server RSVP bermasalah");
        }

        const result = await response.json();

        if (result && result.success === false) {
          throw new Error(
            result.message || "Data RSVP belum tersimpan"
          );
        }

        form.reset();

        showRSVPMessage(
          "Terima kasih! RSVP dan ucapan berhasil dikirim.",
          "success"
        );

        await loadWishes();

      } catch (error) {
        console.error("RSVP error:", error);

        showRSVPMessage(
          "Maaf, RSVP belum berhasil dikirim. Silakan coba lagi.",
          "error"
        );

      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = oldButtonText;
        }
      }
    });

    // Memuat daftar ucapan dari Google Sheets.
    async function loadWishes() {
      if (!SCRIPT_URL || !list) return;

      try {
        const response = await fetch(SCRIPT_URL, {
          method: "GET",
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error("Gagal memuat ucapan");
        }

        const wishes = await response.json();

        if (!Array.isArray(wishes)) return;

        renderWishes(wishes);

      } catch (error) {
        console.warn(
          "Daftar ucapan belum dapat dimuat:",
          error
        );
      }
    }

    // Menampilkan ucapan dengan textContent
    // agar teks tamu tidak dieksekusi sebagai HTML.
    function renderWishes(wishes) {
      if (!list) return;

      list.replaceChildren();

      wishes.forEach(wish => {
        const card = document.createElement("article");
        card.className = "wish-card";

        const guest = document.createElement("h4");
        guest.textContent = wish.nama || "Tamu Undangan";

        const attendance = document.createElement("p");
        attendance.className = "wish-attendance";
        attendance.textContent = wish.kehadiran || "";

        const text = document.createElement("p");
        text.className = "wish-text";
        text.textContent = wish.ucapan || "";

        card.append(guest, attendance, text);
        list.appendChild(card);
      });

      if (count) {
        count.textContent = String(wishes.length);
      }
    }

    function showRSVPMessage(text, type) {
      if (!message) return;

      message.textContent = text;
      message.className = `rsvp-message ${type}`;
      message.setAttribute("role", "status");
    }
  }

})();
