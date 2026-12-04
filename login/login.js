// ===== Kecepatan video latar =====
// 1 = normal, 0.5 = setengah kecepatan
const SPEED_PAGE = 2;
const SPEED_HERO = 2;

function setSpeed(selector, speed) {
  const video = document.querySelector(selector);
  if (!video) return;
  video.defaultPlaybackRate = speed;
  video.playbackRate = speed;
  // Tambahan: tandai siap agar video tidak berkedip
  video.addEventListener("loadeddata", () => {
    video.classList.add("is-ready");
  });
}

setSpeed(".bg-page", SPEED_PAGE);
setSpeed(".bg-hero", SPEED_HERO);

// ===== Login lewat Google Spreadsheet =====
const form = document.querySelector("form");

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = form.querySelector("button");
    const teksAsli = button.innerHTML;
    button.disabled = true;
    button.textContent = "Memeriksa...";

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
          nama_user: document.getElementById("nama").value.trim(),
          gmail_user: document.getElementById("gmail").value.trim(),
          password_user: document.getElementById("password").value,
        }),
      });
      const data = await res.json();
      if (data.status !== "success") {
        alert(data.message);
        return;
      }
      sessionStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "../dasboard/dashboard.html";
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke spreadsheet. Cek API_URL.");
    } finally {
      button.disabled = false;
      button.innerHTML = teksAsli;
    }
  });
}

// Tambahan: hanya jalankan cek sesi jika bukan di halaman login (mencegah reload berulang)
const isLoginPage = window.location.pathname.includes("login.html");

if (!isLoginPage) {
  // Cek sesi user yang disimpan dari login.js
  const userRaw = sessionStorage.getItem("user");

  if (!userRaw) {
    // Jika belum login, kembalikan ke halaman login
    window.location.href = "../login/login.html";
  } else {
    const user = JSON.parse(userRaw);

    // Tampilkan nama & jabatan user di navbar dan teks sambutan
    const userInfoEl = document.getElementById("userInfo");
    const welcomeNameEl = document.getElementById("welcomeName");

    if (userInfoEl) {
      userInfoEl.textContent = `${user.nama_user} • ${user.jabatan_user}`;
    }
    if (welcomeNameEl) {
      welcomeNameEl.textContent = user.nama_user;
    }
  }

  // Hapus elemen splash dari DOM setelah animasi tirai selesai (2.1 detik)
  setTimeout(() => {
    const splash = document.getElementById("introSplash");
    if (splash) splash.remove();
  }, 2100);

  // Tombol Logout
  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      sessionStorage.removeItem("user");
      window.location.href = "../login/login.html";
    });
  }
}

setTimeout(() => {
  const splash = document.getElementById("loginIntroSplash");
  if (splash) splash.remove();
}, 1900);