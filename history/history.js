const filterKategori = document.getElementById("filterKategori");
const filterDari = document.getElementById("filterDari");
const filterSampai = document.getElementById("filterSampai");
const btnResetFilter = document.getElementById("btnResetFilter");
const historyTableBody = document.getElementById("historyTableBody");
const historyCount = document.getElementById("historyCount");
const historyAlert = document.getElementById("historyAlert");

const editHistoryModal = document.getElementById("editHistoryModal");
const editModalSubtitle = document.getElementById("editModalSubtitle");
const formEditHistory = document.getElementById("formEditHistory");
const editNamaBarang = document.getElementById("editNamaBarang");
const editHargaBarang = document.getElementById("editHargaBarang");
const editJumlahBarang = document.getElementById("editJumlahBarang");
const btnCloseModal = document.getElementById("btnCloseModal");
const btnCancelEdit = document.getElementById("btnCancelEdit");
const btnSaveEdit = document.getElementById("btnSaveEdit");

const photoPreviewModal = document.getElementById("photoPreviewModal");
const photoModalTitle = document.getElementById("photoModalTitle");
const photoModalSubtitle = document.getElementById("photoModalSubtitle");
const photoModalImg = document.getElementById("photoModalImg");
const btnOpenDriveLink = document.getElementById("btnOpenDriveLink");
const btnClosePhotoModal = document.getElementById("btnClosePhotoModal");
const btnDismissPhotoModal = document.getElementById("btnDismissPhotoModal");

let allHistory = [];
let editingItem = null;

const formatRupiah = (angka) => "Rp " + Number(angka || 0).toLocaleString("id-ID");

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

function toLocalDateInputString(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";

    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

function openPhotoModal(item) {
    const imgUrl = resolveImageUrl(item);
    if (!imgUrl || !photoPreviewModal) return;

    if (photoModalTitle) photoModalTitle.textContent = item.nama_barang || "Foto Barang";
    if (photoModalSubtitle) {
        photoModalSubtitle.textContent = `${item.id_barang} • Kategori: ${item.kategori}`;
    }
    if (photoModalImg) {
        photoModalImg.src = imgUrl;
        photoModalImg.alt = item.nama_barang || "Foto Barang";
    }
    if (btnOpenDriveLink) {
        btnOpenDriveLink.href = resolveDrivePageUrl(item);
    }
    photoPreviewModal.hidden = false;
}

function closePhotoModal() {
    if (photoPreviewModal) photoPreviewModal.hidden = true;
    if (photoModalImg) photoModalImg.removeAttribute("src");
}

function openEditModal(item) {
    editingItem = item;
    if (editModalSubtitle) {
        editModalSubtitle.textContent = `${item.id_barang} • Kategori: ${item.kategori}`;
    }
    if (editNamaBarang) editNamaBarang.value = item.nama_barang;
    if (editHargaBarang) editHargaBarang.value = item.harga_barang;
    if (editJumlahBarang) editJumlahBarang.value = item.jumlah_barang;
    if (editHistoryModal) editHistoryModal.hidden = false;
}

function closeEditModal() {
    editingItem = null;
    if (editHistoryModal) editHistoryModal.hidden = true;
    if (formEditHistory) formEditHistory.reset();
}

async function handleDeleteItem(item) {
    const yakin = confirm(
        `Hapus riwayat ${item.id_barang} (${item.nama_barang}) dari sheet ${item.kategori}?`
    );
    if (!yakin) return;

    try {
        const res = await fetch(API_URL, {
            method: "POST",
            body: JSON.stringify({
                action: "delete_history",
                kategori: item.kategori,
                id_barang: item.id_barang,
                row_index: item.row_index
            })
        });
        const result = await res.json();
        if (result.status !== "success") {
            throw new Error(result.message || "Gagal menghapus data.");
        }
        await loadHistory();
    } catch (err) {
        console.error(err);
        alert(err.message || "Terjadi kesalahan saat menghapus riwayat.");
    }
}

function renderHistory() {
    const kategoriVal = filterKategori ? filterKategori.value : "ALL";
    const dariVal = filterDari ? filterDari.value : "";
    const sampaiVal = filterSampai ? filterSampai.value : "";

    const filtered = allHistory
        .filter((item) => {
            if (kategoriVal !== "ALL" && item.kategori !== kategoriVal) {
                return false;
            }

            const itemDate = toLocalDateInputString(item.waktu);
            if (dariVal && (!itemDate || itemDate < dariVal)) {
                return false;
            }
            if (sampaiVal && (!itemDate || itemDate > sampaiVal)) {
                return false;
            }
            return true;
        })
        .sort((a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime());

    if (historyCount) {
        historyCount.textContent = `${filtered.length} transaksi`;
    }

    if (!historyTableBody) return;

    if (filtered.length === 0) {
        historyTableBody.innerHTML = `
      <tr>
        <td colspan="9" class="empty-state">Tidak ada riwayat yang cocok dengan filter.</td>
      </tr>
    `;
        return;
    }

    historyTableBody.innerHTML = filtered
        .map((item) => {
            const isOutput = item.kategori === "Output";
            const badgeClass = isOutput ? "badge-output" : "badge-input";
            const jumlahText = isOutput
                ? `-${item.jumlah_barang} unit`
                : `+${item.jumlah_barang} unit`;
            const totalNilai = item.harga_barang * item.jumlah_barang;
            const imgUrl = resolveImageUrl(item);

            const fotoCell = imgUrl
                ? `
          <button
            type="button"
            class="thumb-btn"
            data-action="preview-photo"
            data-id="${escapeHtml(item.id_barang)}"
            data-kategori="${escapeHtml(item.kategori)}"
            data-row="${item.row_index}"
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
                : `<span class="no-photo">-</span>`;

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
          <td>
            <div class="action-group">
              <button
                type="button"
                class="btn-edit"
                data-action="edit"
                data-id="${escapeHtml(item.id_barang)}"
                data-kategori="${escapeHtml(item.kategori)}"
                data-row="${item.row_index}"
              >
                Edit
              </button>
              <button
                type="button"
                class="btn-delete"
                data-action="delete"
                data-id="${escapeHtml(item.id_barang)}"
                data-kategori="${escapeHtml(item.kategori)}"
                data-row="${item.row_index}"
              >
                Hapus
              </button>
            </div>
          </td>
        </tr>
      `;
        })
        .join("");
}

async function loadHistory() {
    if (historyAlert) historyAlert.hidden = true;
    if (historyTableBody) {
        historyTableBody.innerHTML = `
      <tr>
        <td colspan="9" class="empty-state">Memuat riwayat transaksi...</td>
      </tr>
    `;
    }

    try {
        const res = await fetch(API_URL, {
            method: "POST",
            body: JSON.stringify({ action: "get_history" })
        });
        const result = await res.json();

        if (result.status !== "success") {
            throw new Error(result.message || "Gagal mengambil data history.");
        }

        allHistory = Array.isArray(result.data) ? result.data : [];
        renderHistory();
    } catch (err) {
        console.error(err);
        if (historyAlert) {
            historyAlert.hidden = false;
            historyAlert.className = "status-alert error";
            historyAlert.textContent = "Gagal memuat riwayat dari spreadsheet.";
        }
        if (historyTableBody) {
            historyTableBody.innerHTML = `
        <tr>
          <td colspan="9" class="empty-state">Data tidak dapat ditampilkan.</td>
        </tr>
      `;
        }
    }
}

[filterKategori, filterDari, filterSampai].forEach((el) => {
    if (el) el.addEventListener("change", renderHistory);
});

if (btnResetFilter) {
    btnResetFilter.addEventListener("click", () => {
        if (filterKategori) filterKategori.value = "ALL";
        if (filterDari) filterDari.value = "";
        if (filterSampai) filterSampai.value = "";
        renderHistory();
    });
}

if (historyTableBody) {
    historyTableBody.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const action = btn.dataset.action;
        const idBarang = btn.dataset.id;
        const kategori = btn.dataset.kategori;
        const rowIndex = Number(btn.dataset.row);

        const item =
            allHistory.find(
                (row) =>
                    row.id_barang === idBarang &&
                    row.kategori === kategori &&
                    Number(row.row_index) === rowIndex
            ) ||
            allHistory.find(
                (row) => row.id_barang === idBarang && row.kategori === kategori
            );

        if (!item) return;

        if (action === "preview-photo") {
            openPhotoModal(item);
        } else if (action === "edit") {
            openEditModal(item);
        } else if (action === "delete") {
            handleDeleteItem(item);
        }
    });
}

if (formEditHistory) {
    formEditHistory.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!editingItem) return;

        const originalText = btnSaveEdit ? btnSaveEdit.textContent : "Simpan Perubahan";
        if (btnSaveEdit) {
            btnSaveEdit.disabled = true;
            btnSaveEdit.textContent = "Menyimpan...";
        }

        try {
            const res = await fetch(API_URL, {
                method: "POST",
                body: JSON.stringify({
                    action: "update_history",
                    kategori: editingItem.kategori,
                    id_barang: editingItem.id_barang,
                    row_index: editingItem.row_index,
                    nama_barang: editNamaBarang.value.trim(),
                    harga_barang: Number(editHargaBarang.value),
                    jumlah_barang: Number(editJumlahBarang.value)
                })
            });
            const result = await res.json();
            if (result.status !== "success") {
                throw new Error(result.message || "Gagal memperbarui data.");
            }

            closeEditModal();
            await loadHistory();
        } catch (err) {
            console.error(err);
            alert(err.message || "Terjadi kesalahan saat menyimpan perubahan.");
        } finally {
            if (btnSaveEdit) {
                btnSaveEdit.disabled = false;
                btnSaveEdit.textContent = originalText;
            }
        }
    });
}

if (btnCloseModal) btnCloseModal.addEventListener("click", closeEditModal);
if (btnCancelEdit) btnCancelEdit.addEventListener("click", closeEditModal);
if (editHistoryModal) {
    editHistoryModal.addEventListener("click", (e) => {
        if (e.target === editHistoryModal) closeEditModal();
    });
}

if (btnClosePhotoModal) btnClosePhotoModal.addEventListener("click", closePhotoModal);
if (btnDismissPhotoModal) btnDismissPhotoModal.addEventListener("click", closePhotoModal);
if (photoPreviewModal) {
    photoPreviewModal.addEventListener("click", (e) => {
        if (e.target === photoPreviewModal) closePhotoModal();
    });
}

(async function startHistoryPage() {
    if (typeof initLayout === "function") {
        const user = await initLayout("history", "History");
        if (!user) return;
    }
    loadHistory();
})();