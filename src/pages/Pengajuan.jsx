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

    // AMBIL DATA PENGAJUAN DAN HASIL EVALUASI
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
                        Array.isArray(result.detail_hasil_pakar)
                            ? result.detail_hasil_pakar
                            : []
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

    // FORMAT TANGGAL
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

    // STATUS PENGAJUAN ADMIN
    const informasiStatus = {
        "Menunggu Verifikasi": {
            judul: "PENGAJUAN BERHASIL DIKIRIM",
            pesan: "Data pengajuan Anda berhasil disimpan dan sedang menunggu pemeriksaan admin.",
            ikon: "◷",
        },
        "Diterima": {
            judul: "PENGAJUAN DISETUJUI ADMIN",
            pesan: "Selamat, pengajuan Anda telah diperiksa dan disetujui oleh admin.",
            ikon: "✓",
        },
        "Ditolak": {
            judul: "PENGAJUAN DITOLAK ADMIN",
            pesan: "Mohon maaf, pengajuan Anda belum dapat diterima. Silakan periksa catatan admin.",
            ikon: "×",
        },
    };

    // STATUS EVALUASI SISTEM PAKAR
    const informasiEvaluasi = {
        "Direkomendasikan": {
            judul: "Direkomendasikan",
            keterangan:
                "Hasil evaluasi awal menunjukkan adanya indikasi kecocokan dengan kriteria asnaf. Keputusan akhir tetap melalui verifikasi admin.",
        },
        "Perlu Verifikasi": {
            judul: "Perlu Verifikasi",
            keterangan:
                "Sistem menemukan indikasi kondisi asnaf berdasarkan data awal. Hasil ini masih perlu diperiksa oleh admin.",
        },
        "Tidak Ada Rekomendasi": {
            judul: "Tidak Ada Rekomendasi",
            keterangan:
                "Berdasarkan screening awal, belum ditemukan indikasi golongan asnaf yang sesuai.",
        },
    };

    const status = pengajuan?.status_pengajuan;
    const tampilanStatus = informasiStatus[status];

    // CLASS WARNA BERDASARKAN STATUS ADMIN
    const statusClass =
        status === "Diterima"
            ? "diterima"
            : status === "Ditolak"
                ? "ditolak"
                : "menunggu";

    const tampilanEvaluasi = evaluasiPakar
        ? informasiEvaluasi[evaluasiPakar.status_evaluasi]
        : null;

    return (
        <div className="pengajuan-page">
            <Navbar />

            <main className="pengajuan-container">

                {loading ? (
                    <section className="pengajuan-success status-menunggu">
                        <div className="success-icon">
                            <span className="success-check">…</span>
                        </div>

                        <h1>MEMUAT INFORMASI PENGAJUAN</h1>
                        <p>Sedang mengambil informasi pengajuan Anda.</p>
                    </section>
                ) : errorMessage ? (
                    <section className="pengajuan-success status-menunggu">
                        <div className="success-icon">
                            <span className="success-check">!</span>
                        </div>

                        <h1>INFORMASI PENGAJUAN TIDAK TERSEDIA</h1>
                        <p>{errorMessage}</p>
                    </section>
                ) : pengajuan ? (
                    <>
                        {/* BANNER STATUS PENGAJUAN */}
                        <section
                            className={`pengajuan-success status-${statusClass}`}
                        >
                            <div className="success-icon">
                                <span className="success-check">
                                    {tampilanStatus?.ikon || "!"}
                                </span>
                            </div>

                            <h1>
                                {tampilanStatus?.judul ||
                                    "STATUS PENGAJUAN TIDAK TERSEDIA"}
                            </h1>

                            <p>
                                {tampilanStatus?.pesan ||
                                    "Informasi status pengajuan belum tersedia."}
                            </p>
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

                                    {/* HASIL REKOMENDASI */}
                                    {detailHasilPakar.length > 0 && (
                                        <div
                                            className={`hasil-pakar-card status-${statusClass}`}
                                        >
                                            <div className="hasil-pakar-header">
                                                <h2>
                                                    HASIL REKOMENDASI SISTEM PAKAR
                                                </h2>

                                                <span className="hasil-pakar-status">
                                                    {status === "Diterima"
                                                        ? "✓ PENGAJUAN DISETUJUI ADMIN"
                                                        : status === "Ditolak"
                                                            ? "! PENGAJUAN DITOLAK ADMIN"
                                                            : "◷ MENUNGGU VERIFIKASI ADMIN"}
                                                </span>
                                            </div>

                                            {detailHasilPakar.map((item) => (
                                                <div key={item.id_hasil}>
                                                    <div className="hasil-pakar-label">
                                                        GOLONGAN ASNAF YANG DIREKOMENDASIKAN
                                                    </div>

                                                    <div className="hasil-pakar-nama">
                                                        {daftarAsnaf[item.id_asnaf] ||
                                                            `Asnaf ID: ${item.id_asnaf}`}
                                                    </div>

                                                    <div className="hasil-pakar-alasan">
                                                        {item.alasan ||
                                                            "Sistem menemukan indikasi berdasarkan hasil evaluasi."}
                                                    </div>
                                                </div>
                                            ))}

                                            <div className="hasil-pakar-info">
                                                <strong>Informasi:</strong>{" "}
                                                {status === "Diterima"
                                                    ? "Admin telah menyetujui pengajuan Anda."
                                                    : status === "Ditolak"
                                                        ? "Admin telah memberikan keputusan terhadap pengajuan Anda. Silakan periksa catatan admin."
                                                        : "Sistem merekomendasikan golongan asnaf ini berdasarkan aturan IF-THEN. Rekomendasi masih menunggu pemeriksaan dan verifikasi admin."}
                                            </div>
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

                        {/* PROSES VERIFIKASI ADMIN */}
                        <section className="pengajuan-card">
                            <h2 className="verification-title">
                                <span className="clock-icon">◷</span>
                                PROSES VERIFIKASI ADMIN
                            </h2>

                            {status === "Menunggu Verifikasi" ? (
                                <>
                                    <p>
                                        Pengajuan Anda sedang menunggu pemeriksaan
                                        admin. Admin akan memeriksa data penerima,
                                        jawaban kuesioner, dan bukti pendukung.
                                    </p>

                                    <p>
                                        Silakan menunggu sampai proses pemeriksaan
                                        selesai.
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
                ) : (
                    <section className="pengajuan-success status-menunggu">
                        <h1>DATA PENGAJUAN TIDAK DITEMUKAN</h1>
                        <p>Data pengajuan tidak tersedia untuk token ini.</p>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
}

export default Pengajuan;
