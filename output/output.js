const formOutputBarang = document.getElementById("formOutputBarang");
const idBarangInput = document.getElementById("idBarang");
const tanggalKeluarInput = document.getElementById("tanggalKeluar");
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
    const idVal = idBarangInput?.value || "Otomatis (OUT-xxx)";
    const namaVal = namaBarangInput?.value.trim() || "Belum diisi";
    const tglVal = tanggalKeluarInput?.value || "-";
    const hargaVal = Number(hargaBarangInput?.value || 0);
    const jumlahVal = Number(jumlahBarangInput?.value || 0);
    const totalVal = hargaVal * jumlahVal;

    if (prevId) prevId.textContent = idVal;
    if (prevNama) prevNama.textContent = namaVal;
    if (prevTanggal) prevTanggal.textContent = tglVal;
    if (prevHarga) prevHarga.textContent = formatRupiah(hargaVal);
    if (prevJumlah) prevJumlah.textContent = `-${jumlahVal} unit`;
    if (prevTotal) prevTotal.textContent = formatRupiah(totalVal);
}

async function loadNextOutputId() {
    try {
        const res = await fetch(API_URL, {
            method: "POST",
            body: JSON.stringify({ action: "get_next_output_id" })
        });
        const result = await res.json();
        if (result.status === "success" && result.next_id && idBarangInput) {
            idBarangInput.value = result.next_id;
            updatePreview();
        }
    } catch (err) {
        console.error("Gagal ambil ID Output otomatis:", err);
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

async function uploadGambarOutput(file, idBarang) {
    const base64DataUrl = await readFileAsDataUrl(file);
    const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
            action: "upload_image",
            id_barang: idBarang || "OUT",
            file_name: file.name,
            mime_type: file.type,
            base64: base64DataUrl
        })
    });

    const result = await res.json();
    if (result.status !== "success") {
        throw new Error(result.message || "Gagal mengupload gambar ke Drive.");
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

[namaBarangInput, tanggalKeluarInput, hargaBarangInput, jumlahBarangInput].forEach((el) => {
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

if (formOutputBarang) {
    formOutputBarang.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (statusAlert) statusAlert.hidden = true;

        const originalText = btnSimpan ? btnSimpan.textContent : "Simpan ke Data Output";
        try {
            if (btnSimpan) {
                btnSimpan.disabled = true;
                btnSimpan.textContent = "Menyiapkan data...";
            }

            let gambarUrl = "";
            const selectedFile = gambarInput && gambarInput.files ? gambarInput.files[0] : null;
            if (selectedFile) {
                if (btnSimpan) btnSimpan.textContent = "Mengupload gambar...";
                gambarUrl = await uploadGambarOutput(selectedFile, idBarangInput?.value || "OUT");
            }

            if (btnSimpan) btnSimpan.textContent = "Menyimpan ke Data Output...";
            const res = await fetch(API_URL, {
                method: "POST",
                body: JSON.stringify({
                    action: "output_barang",
                    id_barang: idBarangInput?.value || "",
                    tanggal_keluar: tanggalKeluarInput?.value || "",
                    nama_barang: namaBarangInput?.value.trim() || "",
                    harga_barang: Number(hargaBarangInput?.value || 0),
                    jumlah_barang: Number(jumlahBarangInput?.value || 0),
                    kategori: "Output",
                    waktu: new Date().toISOString(),
                    gambar_url: gambarUrl
                })
            });

            const result = await res.json();
            if (result.status !== "success") {
                throw new Error(result.message || "Gagal menyimpan data output.");
            }

            formOutputBarang.reset();
            clearImagePreview();
            if (tanggalKeluarInput && !tanggalKeluarInput.value) {
                tanggalKeluarInput.value = new Date().toISOString().slice(0, 10);
            }
            await loadNextOutputId();
            updatePreview();
            showAlert("success", result.message || "Data output berhasil disimpan!");
        } catch (err) {
            console.error(err);
            showAlert("error", err.message || "Terjadi kesalahan saat menyimpan data output.");
        } finally {
            if (btnSimpan) {
                btnSimpan.disabled = false;
                btnSimpan.textContent = originalText;
            }
        }
    });
}

(async function startOutputPage() {
    if (typeof initLayout === "function") {
        const user = await initLayout("output", "Output Barang");
        if (!user) return;
    }
    if (tanggalKeluarInput && !tanggalKeluarInput.value) {
        tanggalKeluarInput.value = new Date().toISOString().slice(0, 10);
    }
    updatePreview();
    await loadNextOutputId();
})();