const formInputBarang = document.getElementById("formInputBarang");
const idBarangInput = document.getElementById("idBarang");
const tanggalMasukInput = document.getElementById("tanggalMasuk");
const namaBarangInput = document.getElementById("namaBarang");
const hargaBarangInput = document.getElementById("hargaBarang");
const jumlahBarangInput = document.getElementById("jumlahBarang");
const gambarInput = document.getElementById("gambarBarang");
const btnReset = document.getElementById("btnReset");
const btnSimpan = document.getElementById("btnSimpan");
const statusAlert = document.getElementById("statusAlert");

const prevId = document.getElementById("prevId");
const prevNama = document.getElementById("prevNama");
const prevTanggal = document.getElementById("prevTanggal");
const prevHarga = document.getElementById("prevHarga");
const prevJumlah = document.getElementById("prevJumlah");
const prevTotal = document.getElementById("prevTotal");
const prevImageWrap = document.getElementById("prevImageWrap");
const prevGambar = document.getElementById("prevGambar");

const formatRupiah = (angka) => "Rp " + Number(angka || 0).toLocaleString("id-ID");

function showAlert(type, message) {
    if (!statusAlert) return;
    statusAlert.hidden = false;
    statusAlert.className = `status-alert ${type}`;
    statusAlert.textContent = message;
}

function clearImagePreview() {
    if (gambarInput) gambarInput.value = "";
    if (prevImageWrap) prevImageWrap.hidden = true;
    if (prevGambar) prevGambar.removeAttribute("src");
}

function updatePreview() {
    const idVal = idBarangInput?.value || "Otomatis (BRG-xxx)";
    const namaVal = namaBarangInput?.value.trim() || "Belum diisi";
    const tglVal = tanggalMasukInput?.value || "-";
    const hargaVal = Number(hargaBarangInput?.value || 0);
    const jumlahVal = Number(jumlahBarangInput?.value || 0);
    const totalVal = hargaVal * jumlahVal;

    if (prevId) prevId.textContent = idVal;
    if (prevNama) prevNama.textContent = namaVal;
    if (prevTanggal) prevTanggal.textContent = tglVal;
    if (prevHarga) prevHarga.textContent = formatRupiah(hargaVal);
    if (prevJumlah) prevJumlah.textContent = `+${jumlahVal} unit`;
    if (prevTotal) prevTotal.textContent = formatRupiah(totalVal);
}

async function loadNextId() {
    try {
        const res = await fetch(API_URL, {
            method: "POST",
            body: JSON.stringify({ action: "get_next_id" })
        });
        const result = await res.json();
        if (result.status === "success" && result.next_id && idBarangInput) {
            idBarangInput.value = result.next_id;
            updatePreview();
        }
    } catch (err) {
        console.error("Gagal ambil ID otomatis:", err);
    }
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
        reader.readAsDataURL(file);
    });
}

async function uploadGambarToDrive(file, idBarang) {
    const base64DataUrl = await readFileAsDataUrl(file);
    const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
            action: "upload_image",
            id_barang: idBarang || "BRG",
            file_name: file.name,
            mime_type: file.type,
            base64: base64DataUrl
        })
    });

    const result = await res.json();
    if (result.status !== "success") {
        throw new Error(result.message || "Gagal mengupload gambar ke Google Drive.");
    }
    return result.data.view_url;
}

if (gambarInput) {
    gambarInput.addEventListener("change", () => {
        const file = gambarInput.files && gambarInput.files[0];
        if (!file) {
            clearImagePreview();
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Ukuran gambar maksimal 2 MB.");
            clearImagePreview();
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            if (prevGambar) prevGambar.src = e.target.result;
            if (prevImageWrap) prevImageWrap.hidden = false;
        };
        reader.readAsDataURL(file);
    });
}

[namaBarangInput, tanggalMasukInput, hargaBarangInput, jumlahBarangInput].forEach((el) => {
    if (el) el.addEventListener("input", updatePreview);
});

if (btnReset) {
    btnReset.addEventListener("click", () => {
        setTimeout(() => {
            clearImagePreview();
            if (statusAlert) statusAlert.hidden = true;
            updatePreview();
        }, 0);
    });
}

if (formInputBarang) {
    formInputBarang.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (statusAlert) statusAlert.hidden = true;

        const originalText = btnSimpan ? btnSimpan.textContent : "Simpan ke Data Input";
        try {
            if (btnSimpan) {
                btnSimpan.disabled = true;
                btnSimpan.textContent = "Menyiapkan data...";
            }

            let gambarUrl = "";
            const selectedFile = gambarInput && gambarInput.files ? gambarInput.files[0] : null;
            if (selectedFile) {
                if (btnSimpan) btnSimpan.textContent = "Mengupload gambar...";
                gambarUrl = await uploadGambarToDrive(selectedFile, idBarangInput?.value || "BRG");
            }

            if (btnSimpan) btnSimpan.textContent = "Menyimpan ke Data Input...";
            const res = await fetch(API_URL, {
                method: "POST",
                body: JSON.stringify({
                    action: "input_barang",
                    id_barang: idBarangInput?.value || "",
                    tanggal_masuk: tanggalMasukInput?.value || "",
                    nama_barang: namaBarangInput?.value.trim() || "",
                    harga_barang: Number(hargaBarangInput?.value || 0),
                    jumlah_barang: Number(jumlahBarangInput?.value || 0),
                    kategori: "Input",
                    waktu: new Date().toISOString(),
                    gambar_url: gambarUrl
                })
            });

            const result = await res.json();
            if (result.status !== "success") {
                throw new Error(result.message || "Gagal menyimpan data input.");
            }

            formInputBarang.reset();
            clearImagePreview();
            if (tanggalMasukInput && !tanggalMasukInput.value) {
                tanggalMasukInput.value = new Date().toISOString().slice(0, 10);
            }
            await loadNextId();
            updatePreview();
            showAlert("success", result.message || "Data input berhasil disimpan!");
        } catch (err) {
            console.error(err);
            showAlert("error", err.message || "Terjadi kesalahan saat menyimpan data input.");
        } finally {
            if (btnSimpan) {
                btnSimpan.disabled = false;
                btnSimpan.textContent = originalText;
            }
        }
    });
}

(async function startInputPage() {
    if (typeof initLayout === "function") {
        const user = await initLayout("input", "Input Barang");
        if (!user) return;
    }
    if (tanggalMasukInput && !tanggalMasukInput.value) {
        tanggalMasukInput.value = new Date().toISOString().slice(0, 10);
    }
    updatePreview();
    await loadNextId();
})();