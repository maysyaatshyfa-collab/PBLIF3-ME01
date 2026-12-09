import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;
const SERVER_URL =
    import.meta.env.VITE_SERVER_URL ||
    (API_URL ? API_URL.replace(/\/api\/?$/, "") : "");

// Mengatur alamat gambar kegiatan
const getGambarEvent = (gambar) => {
    if (!gambar) return "";

    if (gambar.startsWith("http")) {
        return gambar;
    }

    if (gambar.startsWith("/uploads/")) {
        return `${SERVER_URL}${gambar}`;
    }

    return gambar.startsWith("/")
        ? gambar
        : `/images/${gambar}`;
};

function KelolaKegiatan() {
    const [kegiatan, setKegiatan] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pencarian, setPencarian] = useState("");
    const [filterStatus, setFilterStatus] = useState("Semua");

    const [modalTerbuka, setModalTerbuka] = useState(false);
    const [modeEdit, setModeEdit] = useState(false);
    const [idEdit, setIdEdit] = useState(null);
    const [menyimpan, setMenyimpan] = useState(false);

    const [form, setForm] = useState({
        nama_event: "",
        deskripsi: "",
        kategori: "Sosial",
        tanggal_event: "",
        lokasi: "",
        target_dana: "",
        gambar: null,
    });

    const [previewGambar, setPreviewGambar] = useState("");

    // Mengambil ID admin dari sessionStorage
    const ambilIdAdmin = () => {
        try {
            const akun = JSON.parse(
                sessionStorage.getItem("akun") || "{}"
            );

            return akun.id;
        } catch {
            return null;
        }
    };

    // Mengambil semua kegiatan dari database
    const ambilKegiatan = async () => {
        try {
            setLoading(true);
            setError("");

            if (!API_URL) {
                throw new Error(
                    "VITE_API_URL belum dikonfigurasi."
                );
            }

            const response = await fetch(
                `${API_URL}/admin/event`
            );

            const hasil = await response.json();

            if (!response.ok) {
                throw new Error(
                    hasil.message || "Gagal mengambil data kegiatan."
                );
            }

            setKegiatan(hasil.data || []);

        } catch (error) {
            console.error("Gagal mengambil kegiatan:", error);
            setError(error.message);

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        ambilKegiatan();
    }, []);

    // Mengatur input form
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Memilih foto kegiatan
    const handleGambar = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        const formatDiizinkan = [
            "image/jpeg",
            "image/png",
            "image/jpg",
            "image/webp",
        ];

        if (!formatDiizinkan.includes(file.type)) {
            alert("Format foto harus JPG, JPEG, PNG, atau WEBP.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Ukuran foto maksimal 5 MB.");
            e.target.value = "";
            return;
        }

        setForm((prev) => ({
            ...prev,
            gambar: file,
        }));

        setPreviewGambar(URL.createObjectURL(file));
    };

    // Membuka form tambah
    const bukaTambah = () => {
        setModeEdit(false);
        setIdEdit(null);

        setForm({
            nama_event: "",
            deskripsi: "",
            kategori: "Sosial",
            tanggal_event: "",
            lokasi: "",
            target_dana: "",
            gambar: null,
        });

        setPreviewGambar("");
        setModalTerbuka(true);
    };

    // Membuka form edit
    const bukaEdit = (item) => {
        setModeEdit(true);
        setIdEdit(item.id_event);

        setForm({
            nama_event: item.nama_event || "",
            deskripsi: item.deskripsi || "",
            kategori: item.kategori || "Sosial",
            tanggal_event: item.tanggal_event
                ? String(item.tanggal_event).slice(0, 10)
                : "",
            lokasi: item.lokasi || "",
            target_dana: item.target_dana || "",
            gambar: null,
        });

        setPreviewGambar(getGambarEvent(item.gambar));

        setModalTerbuka(true);
    };

    // Menutup form
    const tutupModal = () => {
        if (menyimpan) return;

        setModalTerbuka(false);
        setPreviewGambar("");
    };

    // Menyimpan kegiatan baru atau hasil edit
    const handleSubmit = async (e) => {
        e.preventDefault();

        const idAdmin = ambilIdAdmin();

        if (!modeEdit && !idAdmin) {
            alert("ID admin tidak ditemukan. Silakan login kembali.");
            return;
        }

        if (
            !form.nama_event.trim() ||
            !form.kategori ||
            !form.target_dana ||
            Number(form.target_dana) <= 0
        ) {
            alert("Nama kegiatan, kategori, dan target dana wajib diisi.");
            return;
        }

        try {
            setMenyimpan(true);

            if (!API_URL) {
                throw new Error(
                    "VITE_API_URL belum dikonfigurasi."
                );
            }

            let response;

            if (modeEdit) {
                // EDIT KEGIATAN
                const dataForm = new FormData();

                dataForm.append("nama_event", form.nama_event);
                dataForm.append("deskripsi", form.deskripsi);
                dataForm.append("kategori", form.kategori);
                dataForm.append("tanggal_event", form.tanggal_event);
                dataForm.append("lokasi", form.lokasi);
                dataForm.append("target_dana", form.target_dana);

                if (form.gambar) {
                    dataForm.append("gambar", form.gambar);
                }

                response = await fetch(
                    `${API_URL}/admin/event/${idEdit}`,
                    {
                        method: "PUT",
                        body: dataForm,
                    }
                );

            } else if (form.gambar) {
                // TAMBAH KEGIATAN DENGAN FOTO
                const dataForm = new FormData();

                dataForm.append("nama_event", form.nama_event);
                dataForm.append("deskripsi", form.deskripsi);
                dataForm.append("kategori", form.kategori);
                dataForm.append("tanggal_event", form.tanggal_event);
                dataForm.append("lokasi", form.lokasi);
                dataForm.append("target_dana", form.target_dana);
                dataForm.append("id_admin", idAdmin);
                dataForm.append("gambar", form.gambar);

                response = await fetch(
                    `${API_URL}/admin/event/upload`,
                    {
                        method: "POST",
                        body: dataForm,
                    }
                );

            } else {
                // TAMBAH KEGIATAN TANPA FOTO
                response = await fetch(
                    `${API_URL}/admin/event`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            nama_event: form.nama_event,
                            deskripsi: form.deskripsi,
                            kategori: form.kategori,
                            tanggal_event: form.tanggal_event || null,
                            lokasi: form.lokasi,
                            target_dana: Number(form.target_dana),
                            id_admin: idAdmin,
                        }),
                    }
                );
            }

            const hasil = await response.json();

            if (!response.ok) {
                throw new Error(
                    hasil.message || "Gagal menyimpan kegiatan."
                );
            }

            alert(hasil.message || "Kegiatan berhasil disimpan.");

            setModalTerbuka(false);
            setPreviewGambar("");

            await ambilKegiatan();

        } catch (error) {
            console.error("Gagal menyimpan kegiatan:", error);
            alert(error.message);

        } finally {
            setMenyimpan(false);
        }
    };

    // Mengubah status kegiatan
    const ubahStatus = async (item) => {
        const statusBaru =
            item.status_event === "Aktif"
                ? "Nonaktif"
                : "Aktif";

        const konfirmasi = window.confirm(
            `Apakah kamu yakin ingin ${
                statusBaru === "Aktif"
                    ? "mengaktifkan"
                    : "menonaktifkan"
            } kegiatan "${item.nama_event}"?`
        );

        if (!konfirmasi) return;

        try {
            const response = await fetch(
                `${API_URL}/admin/event/${item.id_event}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        status_event: statusBaru,
                    }),
                }
            );

            const hasil = await response.json();

            if (!response.ok) {
                throw new Error(
                    hasil.message || "Gagal mengubah status kegiatan."
                );
            }

            alert(hasil.message);
            await ambilKegiatan();

        } catch (error) {
            console.error("Gagal mengubah status:", error);
            alert(error.message);
        }
    };

    // Format rupiah
    const formatRupiah = (nominal) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(Number(nominal || 0));
    };

    // Format tanggal
    const formatTanggal = (tanggal) => {
        if (!tanggal) return "-";

        return new Date(`${String(tanggal).slice(0, 10)}T00:00:00`)
            .toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
            });
    };

    // Filter kegiatan
    const kegiatanFilter = kegiatan.filter((item) => {
        const cocokPencarian =
            item.nama_event
                ?.toLowerCase()
                .includes(pencarian.toLowerCase()) ||
            item.lokasi
                ?.toLowerCase()
                .includes(pencarian.toLowerCase());

        const cocokStatus =
            filterStatus === "Semua" ||
            item.status_event === filterStatus;

        return cocokPencarian && cocokStatus;
    });

    return (
        <div className="admin-kegiatan">
            <div className="kegiatan-header">
                <h1>Kelola Kegiatan</h1>
                <p>
                    Kelola kegiatan dan pantau pelaksanaan
                    pengumpulan dana zakat.
                </p>
            </div>

            <div className="kegiatan-info-card">
                <div className="kegiatan-icon">K</div>
                <div>
                    <h3>Manajemen Kegiatan</h3>
                    <p>
                        Tambahkan, perbarui, dan pantau kegiatan
                        yang ditampilkan kepada pemberi zakat.
                    </p>
                </div>
            </div>

            <div className="kegiatan-content-card">
                <div className="kegiatan-content-header kegiatan-toolbar">
                    <div>
                        <h2>Daftar Kegiatan</h2>
                        <p>
                            Terdapat {kegiatan.length} kegiatan terdaftar.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="kegiatan-btn-tambah"
                        onClick={bukaTambah}
                    >
                        + Tambah Kegiatan
                    </button>
                </div>

                <div className="kegiatan-filter">
                    <input
                        type="text"
                        placeholder="Cari nama atau lokasi kegiatan..."
                        value={pencarian}
                        onChange={(e) => setPencarian(e.target.value)}
                    />

                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="Semua">Semua Status</option>
                        <option value="Aktif">Aktif</option>
                        <option value="Nonaktif">Nonaktif</option>
                    </select>
                </div>

                {loading ? (
                    <div className="kegiatan-empty">
                        <p>Memuat data kegiatan...</p>
                    </div>
                ) : error ? (
                    <div className="kegiatan-empty">
                        <h3>Gagal Mengambil Data</h3>
                        <p>{error}</p>
                        <button
                            type="button"
                            className="kegiatan-btn-tambah"
                            onClick={ambilKegiatan}
                        >
                            Coba Lagi
                        </button>
                    </div>
                ) : kegiatanFilter.length === 0 ? (
                    <div className="kegiatan-empty">
                        <div className="kegiatan-empty-icon">K</div>
                        <h3>Belum Ada Data Kegiatan</h3>
                        <p>
                            Belum ada kegiatan yang sesuai dengan pencarian.
                        </p>
                    </div>
                ) : (
                    <div className="kegiatan-table-wrapper">
                        <table className="kegiatan-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>Kegiatan</th>
                                    <th>Kategori</th>
                                    <th>Tanggal</th>
                                    <th>Target Dana</th>
                                    <th>Dana Terkumpul</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {kegiatanFilter.map((item, index) => {
                                    const target = Number(item.target_dana || 0);
                                    const terkumpul = Number(item.dana_terkumpul || 0);

                                    const persentase = target > 0
                                        ? Math.min(
                                            (terkumpul / target) * 100,
                                            100
                                        )
                                        : 0;

                                    const gambar = getGambarEvent(item.gambar);

                                    return (
                                        <tr key={item.id_event}>
                                            <td>{index + 1}</td>

                                            <td>
                                                <div className="kegiatan-nama-cell">
                                                    {gambar ? (
                                                        <img
                                                            src={gambar}
                                                            alt={item.nama_event}
                                                        />
                                                    ) : (
                                                        <div className="kegiatan-no-image">
                                                            K
                                                        </div>
                                                    )}

                                                    <div>
                                                        <strong>{item.nama_event}</strong>
                                                        <small>{item.lokasi || "-"}</small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>{item.kategori}</td>

                                            <td>
                                                {formatTanggal(item.tanggal_event)}
                                            </td>

                                            <td>{formatRupiah(target)}</td>

                                            <td>
                                                <div className="kegiatan-dana-cell">
                                                    <strong>
                                                        {formatRupiah(terkumpul)}
                                                    </strong>
                                                    <div className="kegiatan-progress">
                                                        <span
                                                            style={{
                                                                width: `${persentase}%`,
                                                            }}
                                                        />
                                                    </div>
                                                    <small>
                                                        {persentase.toFixed(1)}%
                                                    </small>
                                                </div>
                                            </td>

                                            <td>
                                                <span
                                                    className={`kegiatan-status ${
                                                        item.status_event === "Aktif"
                                                            ? "aktif"
                                                            : "nonaktif"
                                                    }`}
                                                >
                                                    {item.status_event}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="kegiatan-aksi">
                                                    <button
                                                        type="button"
                                                        className="kegiatan-btn-edit"
                                                        onClick={() => bukaEdit(item)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={
                                                            item.status_event === "Aktif"
                                                                ? "kegiatan-btn-nonaktif"
                                                                : "kegiatan-btn-aktif"
                                                        }
                                                        onClick={() => ubahStatus(item)}
                                                    >
                                                        {item.status_event === "Aktif"
                                                            ? "Nonaktifkan"
                                                            : "Aktifkan"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* MODAL TAMBAH DAN EDIT */}
            {modalTerbuka && (
                <div className="kegiatan-modal-overlay">
                    <div className="kegiatan-modal">
                        <div className="kegiatan-modal-header">
                            <div>
                                <h2>
                                    {modeEdit
                                        ? "Edit Kegiatan"
                                        : "Tambah Kegiatan"}
                                </h2>
                                <p>
                                    Lengkapi informasi kegiatan di bawah ini.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={tutupModal}
                                disabled={menyimpan}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="kegiatan-form-group">
                                <label>Nama Kegiatan *</label>
                                <input
                                    type="text"
                                    name="nama_event"
                                    value={form.nama_event}
                                    onChange={handleChange}
                                    placeholder="Masukkan nama kegiatan"
                                    required
                                />
                            </div>

                            <div className="kegiatan-form-group">
                                <label>Kategori *</label>
                                <select
                                    name="kategori"
                                    value={form.kategori}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="Sosial">Sosial</option>
                                    <option value="Pendidikan">Pendidikan</option>
                                    <option value="Kemanusiaan">Kemanusiaan</option>
                                    <option value="Keagamaan">Keagamaan</option>
                                </select>
                            </div>

                            <div className="kegiatan-form-group">
                                <label>Deskripsi Kegiatan</label>
                                <textarea
                                    name="deskripsi"
                                    value={form.deskripsi}
                                    onChange={handleChange}
                                    rows="4"
                                    placeholder="Jelaskan kegiatan..."
                                />
                            </div>

                            <div className="kegiatan-form-row">
                                <div className="kegiatan-form-group">
                                    <label>Tanggal Kegiatan</label>
                                    <input
                                        type="date"
                                        name="tanggal_event"
                                        value={form.tanggal_event}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="kegiatan-form-group">
                                    <label>Target Dana (Rp) *</label>
                                    <input
                                        type="number"
                                        name="target_dana"
                                        min="1"
                                        value={form.target_dana}
                                        onChange={handleChange}
                                        placeholder="Contoh: 10000000"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="kegiatan-form-group">
                                <label>Lokasi Kegiatan</label>
                                <input
                                    type="text"
                                    name="lokasi"
                                    value={form.lokasi}
                                    onChange={handleChange}
                                    placeholder="Masukkan lokasi kegiatan"
                                />
                            </div>

                            <div className="kegiatan-form-group">
                                <label>Foto Kegiatan</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleGambar}
                                />
                                <small>
                                    Format JPG, JPEG, PNG, atau WEBP. Maksimal 5 MB.
                                    {modeEdit && " Kosongkan jika tidak ingin mengganti foto."}
                                </small>

                                {previewGambar && (
                                    <img
                                        src={previewGambar}
                                        alt="Preview kegiatan"
                                        className="kegiatan-preview"
                                    />
                                )}
                            </div>

                            <div className="kegiatan-modal-actions">
                                <button
                                    type="button"
                                    className="kegiatan-btn-batal"
                                    onClick={tutupModal}
                                    disabled={menyimpan}
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    className="kegiatan-btn-simpan"
                                    disabled={menyimpan}
                                >
                                    {menyimpan
                                        ? "Menyimpan..."
                                        : modeEdit
                                            ? "Simpan Perubahan"
                                            : "Tambah Kegiatan"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default KelolaKegiatan;
