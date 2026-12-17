import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function Pengajuan() {
    const { token } = useParams();

    const API_URL =
        import.meta.env.VITE_API_URL || "http://localhost:5000/api";

    const [pengajuan, setPengajuan] = useState(null);
    const [evaluasiPakar, setEvaluasiPakar] = useState(null);
    const [detailHasilPakar, setDetailHasilPakar] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    // Daftar nama asnaf berdasarkan ID database.
    const daftarAsnaf = {
        1: "Fakir",
        2: "Miskin",
        3: "Amil",
        4: "Mualaf",
        5: "Gharim",
        6: "Ibnu Sabil",
        7: "Riqab",
        8: "Fisabilillah",
    };

    // Mengambil informasi pengajuan dan hasil evaluasi.
    useEffect(() => {
        let aktif = true;

        const ambilPengajuan = async () => {
            if (!token) {
                setErrorMessage("Token pengajuan tidak ditemukan.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setErrorMessage("");

                const response = await fetch(
                    `${API_URL}/cek-status/${encodeURIComponent(token)}`
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message ||
                        "Gagal mengambil informasi pengajuan."
                    );
                }

                if (aktif) {
                    setPengajuan(result.pengajuan || null);
                    setEvaluasiPakar(result.evaluasi_pakar || null);
                    setDetailHasilPakar(
                        result.detail_hasil_pakar || []
                    );
                }
            } catch (error) {
                if (aktif) {
                    setErrorMessage(
                        error.message ||
                        "Terjadi kesalahan saat mengambil status pengajuan."
                    );
                }
            } finally {
                if (aktif) {
                    setLoading(false);
                }
            }
        };

        ambilPengajuan();

        return () => {
            aktif = false;
        };
    }, [token]);

    // Format tanggal.
    const formatTanggal = (tanggal) => {
        if (!tanggal) return "-";

        const hasil = new Date(
            String(tanggal).replace(" ", "T")
        );

        if (Number.isNaN(hasil.getTime())) return "-";

        return hasil.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        });
    };

    const tanggalPengajuan = formatTanggal(
        pengajuan?.tanggal_pengajuan
    );

    const tanggalEvaluasi = formatTanggal(
        evaluasiPakar?.tanggal_evaluasi
    );

    // Status pengajuan.
    const informasiStatus = {
        "Menunggu Verifikasi": {
            judul: "PENGAJUAN MENUNGGU VERIFIKASI",
            pesan: "Pengajuan Anda berhasil dikirim.",
            keterangan:
                "Data Anda sedang menunggu pemeriksaan dan keputusan admin.",
            ikon: "◷",
        },
        "Diterima": {
            judul: "PENGAJUAN DITERIMA",
            pesan: "Selamat, pengajuan Anda telah diterima.",
            keterangan:
                "Admin telah menyetujui pengajuan Anda.",
            ikon: "✓",
        },
        "Ditolak": {
            judul: "PENGAJUAN DITOLAK",
            pesan: "Mohon maaf, pengajuan Anda belum dapat diterima.",
            keterangan:
                "Silakan baca catatan admin untuk informasi lebih lanjut.",
            ikon: "×",
        },
    };

    // Status evaluasi sistem pakar.
    const informasiEvaluasi = {
        "Direkomendasikan": {
            judul: "Direkomendasikan",
            keterangan:
                "Hasil evaluasi awal menunjukkan adanya indikasi kecocokan dengan kriteria asnaf. Keputusan akhir tetap melalui verifikasi admin.",
            ikon: "✓",
        },
        "Perlu Verifikasi": {
            judul: "Perlu Verifikasi",
            keterangan:
                "Sistem menemukan indikasi kondisi asnaf berdasarkan data awal. Hasil ini masih perlu diperiksa oleh admin.",
            ikon: "◷",
        },
        "Tidak Ada Rekomendasi": {
            judul: "Tidak Ada Rekomendasi",
            keterangan:
                "Berdasarkan screening awal, belum ditemukan indikasi golongan asnaf yang sesuai.",
            ikon: "!",
        },
    };

    const status = pengajuan?.status_pengajuan;
    const tampilanStatus = informasiStatus[status];

    const statusClass =
        status === "Diterima"
            ? "diterima"
            : status === "Ditolak"
                ? "ditolak"
                : "menunggu";

    const tampilanEvaluasi = evaluasiPakar
        ? informasiEvaluasi[evaluasiPakar.status_evaluasi]
        : null;

    // Tema hasil rekomendasi berdasarkan status pengajuan.
    const temaHasilPakar =
        status === "Diterima"
            ? {
                background: "#E8F8EE",
                border: "#16A34A",
                heading: "#166534",
                text: "#166534",
                label: "PENGAJUAN TELAH DISETUJUI ADMIN",
                icon: "✓",
            }
            : status === "Ditolak"
                ? {
                    background: "#FEECEC",
                    border: "#DC2626",
                    heading: "#991B1B",
                    text: "#991B1B",
                    label: "PENGAJUAN DITOLAK ADMIN",
                    icon: "!",
                }
                : {
                    background: "#FFF5DB",
                    border: "#F59E0B",
                    heading: "#92400E",
                    text: "#78350F",
                    label: "REKOMENDASI MENUNGGU VERIFIKASI",
                    icon: "◷",
                };

    return (
        <div className="pengajuan-page">
            <Navbar />

            <main className="pengajuan-container">

                {/* STATUS PENGAJUAN */}
                <section className={`pengajuan-success status-${statusClass}`}>
                    <div className="success-icon">
                        <span className="success-check">
                            {loading
                                ? "…"
                                : tampilanStatus?.ikon || "!"}
                        </span>
                    </div>

                    <h1>
                        {loading
                            ? "MEMUAT STATUS PENGAJUAN"
                            : errorMessage
                                ? "STATUS PENGAJUAN TIDAK TERSEDIA"
                                : tampilanStatus?.judul ||
                                    "STATUS PENGAJUAN TIDAK TERSEDIA"}
                    </h1>

                    <p>
                        {loading
                            ? "Sedang mengambil informasi pengajuan Anda."
                            : errorMessage
                                ? errorMessage
                                : tampilanStatus?.pesan ||
                                    "Informasi status pengajuan belum tersedia."}
                    </p>

                    {!loading && !errorMessage && tampilanStatus && (
                        <p>{tampilanStatus.keterangan}</p>
                    )}
                </section>

                {!loading && !errorMessage && pengajuan && (
                    <>

                        {/* INFORMASI PENGAJUAN */}
                        <section className="pengajuan-card">
                            <h2>INFORMASI PENGAJUAN</h2>

                            <div className="info-list">
                                <div className="info-item">
                                    <span>Nama</span>
                                    <strong>
                                        {pengajuan.nama_lengkap || "-"}
                                    </strong>
                                </div>

                                <div className="info-item">
                                    <span>Nomor Pengajuan</span>
                                    <strong>
                                        {pengajuan.nomor_pengajuan || "-"}
                                    </strong>
                                </div>

                                <div className="info-item">
                                    <span>Tanggal Pengajuan</span>
                                    <strong>{tanggalPengajuan}</strong>
                                </div>

                                <div className="info-item">
                                    <span>Status Pengajuan</span>
                                    <strong
                                        className={`status-value status-${statusClass}`}
                                    >
                                        {status || "-"}
                                    </strong>
                                </div>
                            </div>
                        </section>

                        {/* HASIL EVALUASI SISTEM PAKAR */}
                        <section className="pengajuan-card">
                            <h2>HASIL EVALUASI SISTEM PAKAR</h2>

                            {!evaluasiPakar ? (
                                <div className="catatan-admin">
                                    <h3>Evaluasi Belum Tersedia</h3>
                                    <p>
                                        Data pengajuan Anda belum memiliki
                                        hasil evaluasi sistem pakar.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="info-list">
                                        <div className="info-item">
                                            <span>Status Evaluasi</span>
                                            <strong>
                                                {tampilanEvaluasi?.judul ||
                                                    evaluasiPakar.status_evaluasi}
                                            </strong>
                                        </div>

                                        <div className="info-item">
                                            <span>Tanggal Evaluasi</span>
                                            <strong>{tanggalEvaluasi}</strong>
                                        </div>
                                    </div>

                                    <p>
                                        {tampilanEvaluasi?.keterangan ||
                                            "Hasil evaluasi memerlukan pemeriksaan lebih lanjut."}
                                    </p>

                                    {/* HASIL REKOMENDASI SISTEM PAKAR */}
                                    {detailHasilPakar.length > 0 && (
                                        <div
                                            style={{
                                                background: temaHasilPakar.background,
                                                border: `2px solid ${temaHasilPakar.border}`,
                                                borderLeft: `8px solid ${temaHasilPakar.border}`,
                                                borderRadius: "14px",
                                                padding: "24px",
                                                margin: "24px 0",
                                                boxShadow:
                                                    "0 4px 14px rgba(0,0,0,0.06)",
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    flexWrap: "wrap",
                                                    gap: "10px",
                                                    marginBottom: "18px",
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        fontSize: "28px",
                                                        color: temaHasilPakar.heading,
                                                    }}
                                                >
                                                    🧠
                                                </span>

                                                <strong
                                                    style={{
                                                        fontSize: "18px",
                                                        color: temaHasilPakar.heading,
                                                    }}
                                                >
                                                    HASIL REKOMENDASI SISTEM PAKAR
                                                </strong>
                                            </div>

                                            <div
                                                style={{
                                                    display: "inline-block",
                                                    background: temaHasilPakar.border,
                                                    color: "#FFFFFF",
                                                    padding: "7px 14px",
                                                    borderRadius: "20px",
                                                    fontSize: "12px",
                                                    fontWeight: "bold",
                                                    marginBottom: "16px",
                                                }}
                                            >
                                                {temaHasilPakar.icon}{" "}
                                                {temaHasilPakar.label}
                                            </div>

                                            {detailHasilPakar.map((item) => (
                                                <div key={item.id_hasil}>
                                                    <div
                                                        style={{
                                                            fontSize: "13px",
                                                            fontWeight: "700",
                                                            color: temaHasilPakar.text,
                                                            marginBottom: "5px",
                                                            letterSpacing: "1px",
                                                        }}
                                                    >
                                                        GOLONGAN ASNAF YANG
                                                        DIREKOMENDASIKAN
                                                    </div>

                                                    <h2
                                                        style={{
                                                            fontSize:
                                                                "clamp(32px, 5vw, 46px)",
                                                            fontWeight: "800",
                                                            color: temaHasilPakar.heading,
                                                            margin: "0 0 12px",
                                                            lineHeight: "1.2",
                                                        }}
                                                    >
                                                        {daftarAsnaf[item.id_asnaf] ||
                                                            `Asnaf ID: ${item.id_asnaf}`}
                                                    </h2>

                                                    <p
                                                        style={{
                                                            fontSize: "15px",
                                                            lineHeight: "1.8",
                                                            color: temaHasilPakar.text,
                                                            margin: "0 0 12px",
                                                        }}
                                                    >
                                                        {item.alasan ||
                                                            "Sistem menemukan indikasi berdasarkan hasil evaluasi."}
                                                    </p>

                                                    <div
                                                        style={{
                                                            borderTop: `1px solid ${temaHasilPakar.border}`,
                                                            paddingTop: "12px",
                                                            marginTop: "12px",
                                                            color: temaHasilPakar.text,
                                                            fontSize: "14px",
                                                            lineHeight: "1.7",
                                                        }}
                                                    >
                                                        <strong>Informasi:</strong>{" "}
                                                        {status === "Diterima"
                                                            ? "Admin telah menyetujui pengajuan Anda."
                                                            : status === "Ditolak"
                                                                ? "Admin telah memberikan keputusan terhadap pengajuan Anda. Silakan periksa catatan admin."
                                                                : "Sistem merekomendasikan golongan asnaf ini berdasarkan aturan IF-THEN. Rekomendasi masih menunggu pemeriksaan dan verifikasi admin."}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* KESIMPULAN EVALUASI */}
                                    {evaluasiPakar.catatan && (
                                        <div className="catatan-admin">
                                            <h3>Kesimpulan Evaluasi</h3>
                                            <p>{evaluasiPakar.catatan}</p>
                                        </div>
                                    )}
                                </>
                            )}

                            <p>
                                <strong>Perhatian:</strong> Hasil sistem pakar
                                merupakan evaluasi awal, bukan keputusan akhir
                                penerimaan zakat. Admin tetap melakukan
                                pemeriksaan data dan bukti pendukung sebelum
                                menetapkan keputusan.
                            </p>
                        </section>

                        {/* PROSES VERIFIKASI */}
                        <section className="pengajuan-card">
                            <h2 className="verification-title">
                                <span className="clock-icon">◷</span>
                                PROSES VERIFIKASI
                            </h2>

                            {status === "Menunggu Verifikasi" ? (
                                <>
                                    <p>
                                        Pengajuan Anda sedang menunggu
                                        pemeriksaan admin. Admin akan memeriksa
                                        data penerima, jawaban kuesioner,
                                        dan bukti pendukung.
                                    </p>

                                    <p>
                                        Silakan menunggu sampai proses
                                        pemeriksaan selesai.
                                    </p>
                                </>
                            ) : status === "Ditolak" ? (
                                <p>
                                    Pengajuan Anda belum dapat diterima.
                                    Silakan perhatikan catatan admin berikut.
                                </p>
                            ) : status === "Diterima" ? (
                                <p>
                                    Pengajuan Anda telah diperiksa dan
                                    dinyatakan diterima oleh admin.
                                </p>
                            ) : (
                                <p>
                                    Status proses verifikasi belum tersedia.
                                </p>
                            )}

                            {pengajuan.catatan_admin?.trim() ? (
                                <div className="catatan-admin">
                                    <h3>Catatan Admin</h3>
                                    <p>{pengajuan.catatan_admin}</p>
                                </div>
                            ) : status !== "Menunggu Verifikasi" ? (
                                <div className="catatan-admin">
                                    <h3>Catatan Admin</h3>
                                    <p>
                                        Belum ada catatan tambahan dari admin.
                                    </p>
                                </div>
                            ) : null}
                        </section>

                        {/* TOKEN PENGAJUAN */}
                        <section className="pengajuan-card token-section">
                            <h2>TOKEN PENGAJUAN</h2>

                            <p>
                                Simpan token berikut untuk mengecek status
                                pengajuan Anda kembali.
                            </p>

                            <div className="token-box">
                                {token}
                            </div>
                        </section>
                    </>
                )}
            </main>

            <Footer />
        </div>
    );
}

export default Pengajuan;
