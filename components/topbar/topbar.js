async function initTopbar(pageTitle, user) {
    const topbarSlot = document.getElementById("topbar-slot");
    if (!topbarSlot) return;

    const res = await fetch("../components/topbar/topbar.html");
    topbarSlot.innerHTML = await res.text();

    // Set judul halaman & profil user dinamis
    const titleEl = document.getElementById("pageTitle");
    const userNameEl = document.getElementById("userName");
    const userRoleEl = document.getElementById("userRole");
    const userInitialEl = document.getElementById("userInitial");

    if (titleEl) titleEl.textContent = pageTitle;
    if (userNameEl) userNameEl.textContent = user.nama_user;
    if (userRoleEl) userRoleEl.textContent = user.jabatan_user;
    if (userInitialEl) {
        userInitialEl.textContent = String(user.nama_user).charAt(0).toUpperCase();
    }

    // Aktifkan tombol buka / tutup sidebar
    const appLayout = document.getElementById("appLayout");
    const btnToggle = document.getElementById("btnToggleSidebar");
    if (appLayout && btnToggle) {
        btnToggle.addEventListener("click", () => {
            const isClosed = appLayout.classList.toggle("sidebar-closed");
            btnToggle.setAttribute("aria-expanded", String(!isClosed));
        });
    }
}