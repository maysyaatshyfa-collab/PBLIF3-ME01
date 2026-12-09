import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;
const SERVER_URL = import.meta.env.VITE_SERVER_URL || API_URL.replace("/api", "");

const daftarGolongan = [
    "Fakir",
    "Miskin",
    "Amil",
    "Muallaf",
    "Riqab",
    "Gharim",
    "Fisabilillah",
    "Ibnu Sabil",
];

function DetailPengajuan() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [pengajuan, setPengajuan] = useState(null);
    const [jawabanKuesioner, setJawabanKuesioner] = useState([]);
    const [dokumenPendukung, setDokumenPendukung] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [hasil, setHasil] = useState("");
    const [golongan, setGolongan] = useState("Fakir");
    const [catatan, setCatatan] = useState("");

    const [isSaving, setIsSaving] = useState(false);

    const [notification, setNotification] = useState({
        message: "",
        type: "",
    });

    // =========================================
    // NOTIFIKASI OTOMATIS HILANG
    // =========================================

    useEffect(() => {
        if (!notification.message) return;

        const timer = setTimeout(() => {
            setNotification({
                message: "",
                type: "",
            });
        }, 3000);

        return () => clearTimeout(timer);
    }, [notification]);

    // =========================================
    // AMBIL DETAIL PENGAJUAN
    // =========================================

    useEffect(() => {
        let isMounted = true;

        async function ambilDetail() {
            try {
                setLoading(true);
                setError("");

                if (!id) {
                    throw new Error(
                        "NIK pengajuan tidak ditemukan."
                    );
                }

                const response = await fetch(
                    `${API_URL}/admin/pengajuan/${encodeURIComponent(id)}`
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message ||
                        "Gagal mengambil detail pengajuan."
                    );
                }

                const dataPengajuan = result.pengajuan;

                if (!dataPengajuan) {
                    throw new Error(
                        "Data pengajuan tidak ditemukan."
                    );
                }

                if (!isMounted) return;

                setPengajuan(dataPengajuan);

                setJawabanKuesioner(
                    Array.isArray(result.jawaban)
                        ? result.jawaban
                        : []
                );

                setDokumenPendukung(
                    Array.isArray(result.dokumen)
                        ? result.dokumen
                        : []
                );

                setGolongan(
                    dataPengajuan.golongan_mustahik ||
                    "Fakir"
                );

                setHasil(
                    ["Diterima", "Ditolak"].includes(
                        dataPengajuan.status_pengajuan
                    )
                        ? dataPengajuan.status_pengajuan
                        : ""
                );

                setCatatan(
                    dataPengajuan.catatan_admin || ""
                );

            } catch (err) {
                console.error(
                    "Gagal mengambil detail pengajuan:",
                    err
                );

                if (isMounted) {
                    setError(
                        err.message ||
                        "Terjadi kesalahan saat mengambil data."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        ambilDetail();

        return () => {
            isMounted = false;
        };
    }, [id]);

    // =========================================
    // FORMAT TANGGAL
    // =========================================

    function formatTanggal(tanggal) {
        if (!tanggal) return "-";

        const date = new Date(tanggal);

        if (Number.isNaN(date.getTime())) {
            return "-";
        }

        return date.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        });
    }

    // =========================================
    // FORMAT STATUS
    // =========================================

    function formatStatus(nilai) {
        if (!nilai) return "Belum ditentukan";

        return String(nilai)
            .replaceAll("_", " ")
            .replace(/\b\w/g, (huruf) =>
                huruf.toUpperCase()
            );
    }

    // =========================================
    // FORMAT JAWABAN
    // =========================================

    function formatJawaban(nilai) {
        if (
            nilai === null ||
            nilai === undefined ||
            nilai === ""
        ) {
            return "-";
        }

        if (Array.isArray(nilai)) {
            return nilai.join(", ");
        }

        if (typeof nilai === "object") {
            return JSON.stringify(nilai);
        }

        return String(nilai);
    }

    // =========================================
    // URL DOKUMEN
    // =========================================

    function getUrlDokumen(pathFile) {
        if (!pathFile) return "";

        if (
            pathFile.startsWith("http://") ||
            pathFile.startsWith("https://")
        ) {
            return pathFile;
        }

        const pathBersih = pathFile.replace(/^\/+/, "");

        return `${SERVER_URL}/${pathBersih}`;
    }

    // =========================================
    // HASIL SISTEM PAKAR
    // =========================================

    const hasilSistem =
        pengajuan?.hasil_sistem_pakar || "-";

    // =========================================
    // SIMPAN HASIL VERIFIKASI
    // =========================================

    async function simpanVerifikasi() {
        if (isSaving) return;

        setNotification({
            message: "",
            type: "",
        });

        if (!hasil) {
            setNotification({
                message:
                    "Silakan pilih hasil verifikasi terlebih dahulu.",
                type: "error",
            });
            return;
        }

        if (!golongan) {
            setNotification({
                message:
                    "Silakan pilih golongan mustahik.",
                type: "error",
            });
            return;
        }

        if (!pengajuan?.nik) {
            setNotification({
                message:
                    "NIK pengajuan tidak ditemukan.",
                type: "error",
            });
            return;
        }

        try {
            setIsSaving(true);

            const url =
                `${API_URL}/admin/pengajuan/${encodeURIComponent(
                    pengajuan.nik
                )}/verifikasi`;

            const response = await fetch(url, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    hasil,
                    golongan,
                    catatan,
                }),
            });

            const responseText = await response.text();

            let result = {};

            try {
                result = responseText
                    ? JSON.parse(responseText)
                    : {};
            } catch {
                throw new Error(
                    "Response backend bukan JSON yang valid."
                );
            }

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    "Gagal menyimpan hasil verifikasi."
                );
            }

            // =========================================
            // UPDATE DATA PENGAJUAN
            // =========================================

            setPengajuan((previous) => ({
                ...previous,
                status_pengajuan:
                    result.status_pengajuan || hasil,
                status_akun:
                    result.status_akun ||
                    previous.status_akun,
                golongan_mustahik:
                    result.golongan_mustahik ||
                    golongan,
                catatan_admin:
                    result.catatan_admin ?? catatan,
                tanggal_verifikasi:
                    result.tanggal_verifikasi ||
                    previous.tanggal_verifikasi,
            }));

            setHasil(
                result.status_pengajuan || hasil
            );

            setGolongan(
                result.golongan_mustahik || golongan
            );

            setCatatan(
                result.catatan_admin ?? catatan
            );

            // =========================================
            // NOTIFIKASI BERHASIL
            // =========================================

            setNotification({
                message:
                    result.message ||
                    "Hasil verifikasi berhasil disimpan!",
                type: "success",
            });

            // =========================================
            // PINDAH KE DAFTAR PENGAJUAN
            // SETELAH NOTIFIKASI MUNCUL 2 DETIK
            // =========================================

            setTimeout(() => {
                navigate("/admin/pengajuan");
            }, 2000);

        } catch (err) {
            console.error(
                "Gagal menyimpan verifikasi:",
                err
            );

            setNotification({
                message:
                    err.message ||
                    "Terjadi kesalahan saat menyimpan verifikasi.",
                type: "error",
            });

        } finally {
            setIsSaving(false);
        }
    }

    // =========================================
    // LOADING
    // =========================================

    if (loading) {
        return (
            <div className="detail-pengajuan">
                <p>Memuat detail pengajuan...</p>
            </div>
        );
    }

    // =========================================
    // ERROR
    // =========================================

    if (error || !pengajuan) {
        return (
            <>
                <div className="detail-pengajuan">
                    <div className="detail-breadcrumb">
                        <Link to="/admin/pengajuan">
                            Daftar Pengajuan
                        </Link>

                        <span>/</span>

                        <span>Detail Pemeriksaan</span>
                    </div>

                    <div className="pengajuan-empty">
                        <h3>Data pengajuan tidak ditemukan</h3>

                        <p>
                            {error || "Data tidak tersedia."}
                        </p>

                        <Link to="/admin/pengajuan">
                            Kembali ke Daftar Pengajuan
                        </Link>
                    </div>
                </div>

                {notification.message && (
                    <div
                        className={`detail-notification ${notification.type}`}
                        role="alert"
                    >
                        <div className="detail-notification-content">
                            <span className="detail-notification-icon">
                                {notification.type === "success"
                                    ? "✓"
                                    : "!"}
                            </span>

                            <span>{notification.message}</span>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setNotification({
                                    message: "",
                                    type: "",
                                })
                            }
                            aria-label="Tutup notifikasi"
                        >
                            ×
                        </button>
                    </div>
                )}
            </>
        );
    }

    // =========================================
    // TAMPILAN UTAMA
    // =========================================

    return (
        <>
            <div className="detail-pengajuan">

                {/* BREADCRUMB */}

                <div className="detail-breadcrumb">
                    <Link to="/admin/pengajuan">
                        Daftar Pengajuan
                    </Link>

                    <span>/</span>

                    <span>Detail Pemeriksaan</span>
                </div>

                {/* HEADER */}

                <header className="detail-page-header">
                    <h1>Pemeriksaan Pengajuan</h1>

                    <p>
                        Periksa jawaban dan dokumen calon mustahik
                        sebelum menentukan hasil verifikasi.
                    </p>
                </header>

                {/* INFORMASI CALON MUSTAHIK */}

                <section className="detail-section">
                    <div className="detail-section-heading">
                        <span className="detail-step">i</span>

                        <div>
                            <h2>Informasi Calon Mustahik</h2>

                            <p>
                                Informasi dasar calon penerima zakat.
                            </p>
                        </div>
                    </div>

                    <div className="detail-info-grid">
                        <div className="detail-info-item">
                            <span>Nomor Pengajuan</span>
                            <strong>
                                {pengajuan.nomor_pengajuan || "-"}
                            </strong>
                        </div>

                        <div className="detail-info-item">
                            <span>Nama Calon Mustahik</span>
                            <strong>
                                {pengajuan.nama_lengkap || "-"}
                            </strong>
                        </div>

                        <div className="detail-info-item">
                            <span>NIK</span>
                            <strong>
                                {pengajuan.nik || "-"}
                            </strong>
                        </div>

                        <div className="detail-info-item">
                            <span>Tanggal Pengajuan</span>
                            <strong>
                                {formatTanggal(
                                    pengajuan.created_at
                                )}
                            </strong>
                        </div>

                        <div className="detail-info-item">
                            <span>Status Pengajuan</span>
                            <strong className="detail-status">
                                {formatStatus(
                                    pengajuan.status_pengajuan
                                )}
                            </strong>
                        </div>
                    </div>
                </section>

                {/* JAWABAN KUESIONER */}

                <section className="detail-section">
                    <div className="detail-section-heading">
                        <span className="detail-step">1</span>

                        <div>
                            <h2>Pemeriksaan Jawaban Kuesioner</h2>
                            <p>
                                Periksa jawaban yang telah diberikan
                                oleh calon mustahik.
                            </p>
                        </div>
                    </div>

                    <div className="detail-question-list">
                        {jawabanKuesioner.length > 0 ? (
                            jawabanKuesioner.map((item, index) => (
                                <div
                                    className="detail-question"
                                    key={`jawaban-${item.id_jawaban ?? item.id_pertanyaan ?? item.id_kriteria ?? "item"}-${index}`}
                                >
                                    <p>
                                        {item.nama_kriteria ||
                                            item.pertanyaan ||
                                            `Kriteria ${index + 1}`}
                                    </p>

                                    <strong className="detail-answer">
                                        {formatJawaban(
                                            item.nilai_jawaban
                                        )}
                                    </strong>
                                </div>
                            ))
                        ) : (
                            <p>
                                Belum ada jawaban kuesioner
                                yang tersimpan di database.
                            </p>
                        )}
                    </div>
                </section>

                {/* DOKUMEN PENDUKUNG */}

                <section className="detail-section">
                    <div className="detail-section-heading">
                        <span className="detail-step">2</span>

                        <div>
                            <h2>Dokumen Calon Mustahik</h2>
                            <p>
                                Periksa dokumen pendukung yang telah
                                diunggah.
                            </p>
                        </div>
                    </div>

                    <div className="detail-document-list">
                        {dokumenPendukung.length > 0 ? (
                            dokumenPendukung.map((item, index) => {
                                const namaDokumen =
                                    item.nama_file ||
                                    item.filename ||
                                    "Dokumen pendukung";

                                const urlDokumen =
                                    getUrlDokumen(item.path_file);

                                const pertanyaanDokumen =
                                    jawabanKuesioner.find(
                                        (jawaban) =>
                                            Number(
                                                jawaban.id_pertanyaan
                                            ) === Number(
                                                item.id_pertanyaan
                                            )
                                    );

                                return (
                                    <div
                                        className="detail-document"
                                        key={`dokumen-${item.id_bukti ?? "item"}-${index}`}
                                    >
                                        <div className="detail-document-icon">
                                            FILE
                                        </div>

                                        <div className="detail-document-info">
                                            <strong>
                                                {namaDokumen}
                                            </strong>

                                            <span>
                                                {pertanyaanDokumen?.pertanyaan ||
                                                    "Dokumen pendukung calon mustahik"}
                                            </span>
                                        </div>

                                        {urlDokumen ? (
                                            <a
                                                href={urlDokumen}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="detail-button-secondary"
                                            >
                                                Lihat Dokumen
                                            </a>
                                        ) : (
                                            <span>
                                                File belum tersedia
                                            </span>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <p>
                                Belum ada dokumen pendukung
                                yang tersimpan di database.
                            </p>
                        )}
                    </div>
                </section>

                {/* PENENTUAN GOLONGAN */}

                <section className="detail-section">
                    <div className="detail-section-heading">
                        <span className="detail-step">3</span>

                        <div>
                            <h2>Penentuan Golongan Mustahik</h2>
                            <p>
                                Periksa hasil sistem pakar dan tentukan
                                golongan yang sesuai.
                            </p>
                        </div>
                    </div>

                    <div className="detail-system-result">
                        <span>Hasil Sistem Pakar</span>
                        <strong>{hasilSistem}</strong>

                        <p>
                            Hasil ini merupakan rekomendasi sistem
                            berdasarkan jawaban kuesioner.
                        </p>
                    </div>

                    <div className="detail-form-field">
                        <label htmlFor="golongan">
                            Golongan Mustahik
                        </label>

                        <select
                            id="golongan"
                            value={golongan}
                            onChange={(e) =>
                                setGolongan(e.target.value)
                            }
                        >
                            {daftarGolongan.map((nama) => (
                                <option key={nama} value={nama}>
                                    {nama}
                                </option>
                            ))}
                        </select>

                        <small>
                            Admin dapat menyesuaikan golongan
                            berdasarkan hasil pemeriksaan.
                        </small>
                    </div>
                </section>

                {/* HASIL VERIFIKASI ADMIN */}

                <section className="detail-section">
                    <div className="detail-section-heading">
                        <span className="detail-step">4</span>

                        <div>
                            <h2>Hasil Verifikasi Admin</h2>
                            <p>
                                Tentukan keputusan akhir berdasarkan
                                hasil pemeriksaan.
                            </p>
                        </div>
                    </div>

                    <div className="detail-form-field">
                        <label>Keputusan Verifikasi</label>

                        <div className="detail-radio-group">
                            <label
                                className={`detail-radio-option ${
                                    hasil === "Diterima"
                                        ? "selected accepted"
                                        : ""
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="hasil"
                                    value="Diterima"
                                    checked={hasil === "Diterima"}
                                    onChange={(e) =>
                                        setHasil(e.target.value)
                                    }
                                />

                                <span>
                                    <strong>Diterima</strong>
                                    <small>
                                        Pengajuan memenuhi hasil pemeriksaan.
                                    </small>
                                </span>
                            </label>

                            <label
                                className={`detail-radio-option ${
                                    hasil === "Ditolak"
                                        ? "selected rejected"
                                        : ""
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="hasil"
                                    value="Ditolak"
                                    checked={hasil === "Ditolak"}
                                    onChange={(e) =>
                                        setHasil(e.target.value)
                                    }
                                />

                                <span>
                                    <strong>Ditolak</strong>
                                    <small>
                                        Pengajuan belum memenuhi persyaratan.
                                    </small>
                                </span>
                            </label>
                        </div>
                    </div>

                    <div className="detail-form-field">
                        <label htmlFor="catatan">
                            Catatan Admin
                        </label>

                        <textarea
                            id="catatan"
                            value={catatan}
                            onChange={(e) =>
                                setCatatan(e.target.value)
                            }
                            rows={4}
                            placeholder="Tuliskan alasan atau catatan hasil pemeriksaan..."
                        />
                    </div>
                </section>

                {/* TOMBOL AKSI */}

                <div className="detail-footer-actions">
                    <Link
                        to="/admin/pengajuan"
                        className="detail-button-secondary"
                    >
                        Kembali
                    </Link>

                    <button
                        type="button"
                        className="detail-button-primary"
                        onClick={simpanVerifikasi}
                        disabled={isSaving}
                    >
                        {isSaving
                            ? "Menyimpan..."
                            : "Simpan Hasil Verifikasi"}
                    </button>
                </div>
            </div>

            {/* NOTIFIKASI TOAST */}

            {notification.message && (
                <div
                    className={`detail-notification ${notification.type}`}
                    role="alert"
                >
                    <div className="detail-notification-content">
                        <span className="detail-notification-icon">
                            {notification.type === "success"
                                ? "✓"
                                : "!"}
                        </span>

                        <span>{notification.message}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setNotification({
                                message: "",
                                type: "",
                            })
                        }
                        aria-label="Tutup notifikasi"
                    >
                        ×
                    </button>
                </div>
            )}
        </>
    );
}

export default DetailPengajuan;
