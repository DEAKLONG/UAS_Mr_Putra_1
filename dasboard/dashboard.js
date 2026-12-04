initLayout("dashboard", "Dashboard");

setTimeout(() => {
  const splash = document.getElementById("introSplash");
  if (splash) splash.remove();
}, 1900);

const statTotalTrx = document.getElementById("statTotalTrx");
const statBreakdown = document.getElementById("statBreakdown");
const statTotalInput = document.getElementById("statTotalInput");
const statUnitInput = document.getElementById("statUnitInput");
const statTotalOutput = document.getElementById("statTotalOutput");
const statUnitOutput = document.getElementById("statUnitOutput");
const statNetValue = document.getElementById("statNetValue");

const searchDashboard = document.getElementById("searchDashboard");
const dashboardAlert = document.getElementById("dashboardAlert");
const dashboardTableBody = document.getElementById("dashboardTableBody");

const dashPhotoModal = document.getElementById("dashPhotoModal");
const dashPhotoTitle = document.getElementById("dashPhotoTitle");
const dashPhotoSubtitle = document.getElementById("dashPhotoSubtitle");
const dashPhotoImg = document.getElementById("dashPhotoImg");
const btnDashDriveLink = document.getElementById("btnDashDriveLink");
const btnCloseDashPhoto = document.getElementById("btnCloseDashPhoto");
const btnCloseDashPhotoFooter = document.getElementById("btnCloseDashPhotoFooter");

let allDashboardRows = [];

const formatRupiah = (angka) => "Rp " + Number(angka || 0).toLocaleString("id-ID");

function getApiUrl() {
  if (typeof API_URL === "string" && API_URL.trim()) return API_URL.trim();
  if (window.APP_CONFIG && window.APP_CONFIG.API_URL) return window.APP_CONFIG.API_URL;
  return "";
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveImageUrl(item) {
  const raw = String(item.gambar_url || item.gambar_raw_url || "").trim();
  if (!raw) return "";
  const idMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/) || raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w800`;
  }
  return raw;
}

function resolveDrivePageUrl(item) {
  const raw = String(item.gambar_raw_url || item.gambar_url || "").trim();
  if (!raw) return "#";
  const idMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/) || raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) {
    return `https://drive.google.com/file/d/${idMatch[1]}/view`;
  }
  return raw;
}

function formatDateTime(isoString) {
  if (!isoString) return "-";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;

  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function renderSummary(rows) {
  let inputCount = 0;
  let outputCount = 0;
  let inputNilai = 0;
  let outputNilai = 0;
  let inputUnit = 0;
  let outputUnit = 0;

  rows.forEach((item) => {
    const jumlah = Number(item.jumlah_barang) || 0;
    const harga = Number(item.harga_barang) || 0;
    const subtotal = jumlah * harga;

    if (item.kategori === "Output") {
      outputCount += 1;
      outputNilai += subtotal;
      outputUnit += jumlah;
    } else {
      inputCount += 1;
      inputNilai += subtotal;
      inputUnit += jumlah;
    }
  });

  if (statTotalTrx) statTotalTrx.textContent = String(rows.length);
  if (statBreakdown) statBreakdown.textContent = `${inputCount} Input • ${outputCount} Output`;
  if (statTotalInput) statTotalInput.textContent = formatRupiah(inputNilai);
  if (statUnitInput) statUnitInput.textContent = `${inputUnit} unit masuk`;
  if (statTotalOutput) statTotalOutput.textContent = formatRupiah(outputNilai);
  if (statUnitOutput) statUnitOutput.textContent = `${outputUnit} unit keluar`;
  if (statNetValue) statNetValue.textContent = formatRupiah(inputNilai - outputNilai);
}

function openDashPhoto(item) {
  const url = resolveImageUrl(item);
  if (!url || !dashPhotoModal) return;

  if (dashPhotoTitle) dashPhotoTitle.textContent = item.nama_barang || "Foto Barang";
  if (dashPhotoSubtitle) {
    dashPhotoSubtitle.textContent = `${item.id_barang} • ${item.kategori}`;
  }
  if (dashPhotoImg) {
    dashPhotoImg.src = url;
    dashPhotoImg.alt = item.nama_barang || "Foto Barang";
  }
  if (btnDashDriveLink) {
    btnDashDriveLink.href = resolveDrivePageUrl(item);
  }
  dashPhotoModal.hidden = false;
}

function closeDashPhoto() {
  if (dashPhotoModal) dashPhotoModal.hidden = true;
  if (dashPhotoImg) dashPhotoImg.removeAttribute("src");
}

function renderDashboardTable() {
  if (!dashboardTableBody) return;

  const query = (searchDashboard?.value || "").trim().toLowerCase();
  const rows = query
    ? allDashboardRows.filter((item) => {
      const idMatch = String(item.id_barang || "").toLowerCase().includes(query);
      const nameMatch = String(item.nama_barang || "").toLowerCase().includes(query);
      const catMatch = String(item.kategori || "").toLowerCase().includes(query);
      return idMatch || nameMatch || catMatch;
    })
    : allDashboardRows;

  if (rows.length === 0) {
    dashboardTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">Tidak ada data yang ditampilkan.</td>
      </tr>
    `;
    return;
  }

  dashboardTableBody.innerHTML = rows
    .map((item, idx) => {
      const isOutput = item.kategori === "Output";
      const badgeClass = isOutput ? "badge-output" : "badge-input";
      const jumlahText = isOutput
        ? `-${item.jumlah_barang} unit`
        : `+${item.jumlah_barang} unit`;
      const totalNilai = (Number(item.harga_barang) || 0) * (Number(item.jumlah_barang) || 0);
      const imgUrl = resolveImageUrl(item);

      const fotoCell = imgUrl
        ? `
          <button
            type="button"
            class="thumb-btn"
            data-index="${idx}"
            title="Klik untuk memperbesar foto"
          >
            <img
              class="thumb-img"
              src="${escapeHtml(imgUrl)}"
              alt="${escapeHtml(item.nama_barang)}"
              loading="lazy"
            />
          </button>
        `
        : `<span class="no-photo">Tidak ada foto</span>`;

      return `
        <tr>
          <td>${formatDateTime(item.waktu)}</td>
          <td><strong>${escapeHtml(item.id_barang)}</strong></td>
          <td>${fotoCell}</td>
          <td>${escapeHtml(item.nama_barang)}</td>
          <td><span class="badge ${badgeClass}">${escapeHtml(item.kategori)}</span></td>
          <td>${jumlahText}</td>
          <td>${formatRupiah(item.harga_barang)}</td>
          <td><strong>${formatRupiah(totalNilai)}</strong></td>
        </tr>
      `;
    })
    .join("");

  dashboardTableBody.querySelectorAll(".thumb-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.index);
      if (rows[idx]) openDashPhoto(rows[idx]);
    });
  });
}

async function loadDashboardData() {
  if (dashboardAlert) dashboardAlert.hidden = true;
  if (dashboardTableBody) {
    dashboardTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">Memuat seluruh data...</td>
      </tr>
    `;
  }

  const endpoint = getApiUrl();
  if (!endpoint) {
    if (dashboardAlert) {
      dashboardAlert.hidden = false;
      dashboardAlert.className = "status-alert error";
      dashboardAlert.textContent = "API_URL tidak ditemukan. Cek components/layout/config.js.";
    }
    if (dashboardTableBody) {
      dashboardTableBody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-state">Konfigurasi API belum terbaca.</td>
        </tr>
      `;
    }
    return;
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      body: JSON.stringify({ action: "get_history" })
    });
    const result = await res.json();

    if (result.status !== "success") {
      throw new Error(result.message || "Gagal memuat data dashboard.");
    }

    allDashboardRows = Array.isArray(result.data) ? result.data : [];
    renderSummary(allDashboardRows);
    renderDashboardTable();
  } catch (err) {
    console.error(err);
    if (dashboardAlert) {
      dashboardAlert.hidden = false;
      dashboardAlert.className = "status-alert error";
      dashboardAlert.textContent = `Gagal mengambil data: ${err.message || "Cek koneksi/API."}`;
    }
    if (dashboardTableBody) {
      dashboardTableBody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-state">Data tidak dapat dimuat.</td>
        </tr>
      `;
    }
  }
}

if (searchDashboard) {
  searchDashboard.addEventListener("input", renderDashboardTable);
}

if (btnCloseDashPhoto) btnCloseDashPhoto.addEventListener("click", closeDashPhoto);
if (btnCloseDashPhotoFooter) btnCloseDashPhotoFooter.addEventListener("click", closeDashPhoto);
if (dashPhotoModal) {
  dashPhotoModal.addEventListener("click", (e) => {
    if (e.target === dashPhotoModal) closeDashPhoto();
  });
}

loadDashboardData();