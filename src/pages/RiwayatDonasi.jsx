import { useEffect, useMemo, useState } from "react";
import {
    Search,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Heart,
    Wallet,
    CheckCircle2,
} from "lucide-react";

import "../index.css";

// ========================================
// KONFIGURASI API
// ========================================

const API_URL = import.meta.env.VITE_API_URL;
const SERVER_URL =
    import.meta.env.VITE_SERVER_URL || API_URL.replace("/api", "");

// ========================================
// FORMAT RUPIAH
// ========================================

function formatRupiah(nominal) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(nominal) || 0);
}

// ========================================
// FORMAT TANGGAL
// ========================================

function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const nilaiTanggal = String(tanggal).substring(0, 10);
    const [tahun, bulan, hari] = nilaiTanggal.split("-");

    if (!tahun || !bulan || !hari) return "-";

    return new Date(
        Number(tahun),
        Number(bulan) - 1,
        Number(hari)
    ).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

// ========================================
// NORMALISASI STATUS PEMBAYARAN
// ========================================

function formatStatus(status) {
    const nilai = String(status || "").toLowerCase();

    if (["success", "settlement", "capture"].includes(nilai)) {
        return "Berhasil";
    }

    if (["pending", "authorize"].includes(nilai)) {
        return "Menunggu";
    }

    return "Gagal";
}

// ========================================
// FORMAT METODE PEMBAYARAN
// ========================================

function formatMetode(metode, paymentType) {
    const tipe = String(paymentType || "").toLowerCase();

    if (tipe === "qris") return "QRIS";
    if (tipe === "gopay") return "GoPay";
    if (tipe === "shopeepay") return "ShopeePay";
    if (tipe === "bank_transfer") return "Transfer Bank";
    if (tipe === "echannel") return "Mandiri Bill";
    if (tipe === "cstore") return "Gerai Retail";
    if (tipe === "credit_card") return "Kartu Kredit";

    if (metode) return metode;

    return "-";
}

// ========================================
// KOMPONEN RIWAYAT DONASI
// ========================================

function RiwayatDonasi() {
    const [kataKunci, setKataKunci] = useState("");
    const [jenis, setJenis] = useState("Semua jenis");
    const [tanggal, setTanggal] = useState("");
    const [halaman, setHalaman] = useState(1);

    const [riwayat, setRiwayat] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ========================================
    // AMBIL DATA DARI DATABASE
    // ========================================

    useEffect(() => {
        let aktif = true;

        async function ambilRiwayatDonasi() {
            try {
                setLoading(true);
                setError("");

                if (!API_URL) {
                    throw new Error(
                        "Konfigurasi API belum ditemukan. Periksa VITE_API_URL di Vercel."
                    );
                }

                const akun = JSON.parse(
                    sessionStorage.getItem("akun") || "null"
                );

                const role = sessionStorage.getItem("role");

                if (
                    !akun ||
                    !akun.id_pemberi ||
                    (role && role !== "pemberi")
                ) {
                    throw new Error(
                        "Silakan login menggunakan akun pemberi terlebih dahulu."
                    );
                }

                const response = await fetch(
                    `${API_URL}/pemberi/${akun.id_pemberi}/riwayat-donasi`
                );

                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message || "Gagal mengambil riwayat donasi."
                    );
                }

                const data = Array.isArray(hasil.data)
                    ? hasil.data
                    : [];

                // UBAH FORMAT DATABASE MENJADI FORMAT TAMPILAN
                const dataFormat = data.map((item) => {
                    const jenisDana = item.jenis_dana;

                    const namaJenis = item.id_event
                        ? item.nama_event || "Donasi Event"
                        : jenisDana || "Donasi";

                    return {
                        id: item.id_transaksi,

                        // Gunakan tanggal bayar jika tersedia.
                        // Jika belum dibayar, gunakan tanggal dibuat.
                        tanggal: item.tanggal_bayar || item.tanggal_dibuat
                            ? String(
                                item.tanggal_bayar || item.tanggal_dibuat
                            ).substring(0, 10)
                            : "",

                        jenis: namaJenis,

                        metode: formatMetode(
                            item.metode_pembayaran,
                            item.payment_type
                        ),

                        nominal: Number(item.nominal) || 0,

                        status: formatStatus(
                            item.status_pembayaran
                        ),
                    };
                });

                if (aktif) {
                    setRiwayat(dataFormat);
                }
            } catch (err) {
                console.error(
                    "Gagal mengambil riwayat donasi:",
                    err
                );

                if (aktif) {
                    setError(
                        err.message ||
                        "Terjadi kesalahan saat mengambil data."
                    );
                }
            } finally {
                if (aktif) {
                    setLoading(false);
                }
            }
        }

        ambilRiwayatDonasi();

        return () => {
            aktif = false;
        };
    }, []);

    // ========================================
    // DAFTAR JENIS DONASI
    // ========================================

    const jenisDonasi = [
        "Semua jenis",
        "Zakat Penghasilan",
        "Zakat Maal",
        "Zakat Fitrah",
        "Donasi Event",
    ];

    // ========================================
    // FILTER DATA DONASI
    // ========================================

    const dataFilter = useMemo(() => {
        return riwayat.filter((item) => {
            const cocokKata = item.jenis
                .toLowerCase()
                .includes(kataKunci.toLowerCase());

            const cocokJenis =
                jenis === "Semua jenis" ||
                (
                    jenis === "Donasi Event"
                        ? item.jenis !== "Zakat Penghasilan" &&
                          item.jenis !== "Zakat Maal" &&
                          item.jenis !== "Zakat Fitrah"
                        : item.jenis === jenis
                );

            const cocokTanggal =
                !tanggal || item.tanggal === tanggal;

            return cocokKata && cocokJenis && cocokTanggal;
        });
    }, [riwayat, kataKunci, jenis, tanggal]);

    // ========================================
    // PAGINATION
    // ========================================

    const perHalaman = 5;

    const totalHalaman = Math.max(
        1,
        Math.ceil(dataFilter.length / perHalaman)
    );

    const halamanAktif = Math.min(halaman, totalHalaman);

    const dataTampil = dataFilter.slice(
        (halamanAktif - 1) * perHalaman,
        halamanAktif * perHalaman
    );

    // ========================================
    // PERHITUNGAN RINGKASAN
    // ========================================

    // Total nominal hanya menghitung transaksi berhasil.
    const totalDonasi = riwayat
        .filter((item) => item.status === "Berhasil")
        .reduce(
            (total, item) => total + item.nominal,
            0
        );

    const jumlahTransaksi = riwayat.length;

    const pembayaranBerhasil = riwayat.filter(
        (item) => item.status === "Berhasil"
    ).length;

    // ========================================
    // TAMPILAN
    // ========================================

    return (
        <div className="riwayat-donasi-page">

            {/* HEADER */}
            <header className="riwayat-donasi-header">
                <div>
                    <h1>Riwayat Donasi</h1>
                    <p>
                        Pantau seluruh donasi yang telah Anda berikan
                        melalui ZAKATARA.
                    </p>
                </div>
            </header>

            {/* RINGKASAN */}
            <section className="donasi-summary">

                <div className="donasi-summary-card">
                    <div className="donasi-summary-icon orange">
                        <Wallet size={23} />
                    </div>

                    <div>
                        <p>Total Donasi Berhasil</p>
                        <h3>{formatRupiah(totalDonasi)}</h3>
                    </div>
                </div>

                <div className="donasi-summary-card">
                    <div className="donasi-summary-icon green">
                        <Heart size={23} />
                    </div>

                    <div>
                        <p>Jumlah Transaksi</p>
                        <h3>{jumlahTransaksi} Transaksi</h3>
                    </div>
                </div>

                <div className="donasi-summary-card">
                    <div className="donasi-summary-icon blue">
                        <CheckCircle2 size={23} />
                    </div>

                    <div>
                        <p>Pembayaran Berhasil</p>
                        <h3>{pembayaranBerhasil} Berhasil</h3>
                    </div>
                </div>

            </section>

            {/* TABEL RIWAYAT */}
            <section className="riwayat-donasi-card">

                <div className="riwayat-donasi-title">
                    <h2>Daftar Riwayat Donasi</h2>
                    <p>
                        Informasi transaksi donasi yang telah Anda lakukan.
                    </p>
                </div>

                {/* FILTER */}
                <div className="riwayat-donasi-filter">

                    <label className="donasi-filter-tanggal">
                        <CalendarDays size={17} />

                        <input
                            type="date"
                            value={tanggal}
                            onChange={(e) => {
                                setTanggal(e.target.value);
                                setHalaman(1);
                            }}
                            aria-label="Filter tanggal"
                        />
                    </label>

                    <select
                        value={jenis}
                        onChange={(e) => {
                            setJenis(e.target.value);
                            setHalaman(1);
                        }}
                        aria-label="Filter jenis donasi"
                    >
                        {jenisDonasi.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

                    <label className="donasi-filter-cari">
                        <Search size={17} />

                        <input
                            type="search"
                            placeholder="Cari jenis donasi..."
                            value={kataKunci}
                            onChange={(e) => {
                                setKataKunci(e.target.value);
                                setHalaman(1);
                            }}
                        />
                    </label>

                </div>

                {/* TABEL */}
                <div className="riwayat-donasi-table-wrapper">
                    <table className="riwayat-donasi-table">

                        <thead>
                            <tr>
                                <th>No.</th>
                                <th>Tanggal</th>
                                <th>Jenis Donasi</th>
                                <th>Metode Pembayaran</th>
                                <th>Nominal</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="donasi-data-kosong"
                                    >
                                        Memuat riwayat donasi...
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="donasi-data-kosong"
                                    >
                                        {error}
                                    </td>
                                </tr>
                            ) : dataTampil.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="donasi-data-kosong"
                                    >
                                        <div>
                                            <div className="donasi-empty-icon">
                                                <Heart size={30} />
                                            </div>

                                            <h3>
                                                Belum Ada Riwayat Donasi
                                            </h3>

                                            <p>
                                                Tidak ada data donasi
                                                yang sesuai dengan pencarian.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                dataTampil.map((item, index) => (
                                    <tr key={item.id}>
                                        <td>
                                            {(halamanAktif - 1) * perHalaman
                                                + index + 1}
                                        </td>

                                        <td>
                                            {formatTanggal(item.tanggal)}
                                        </td>

                                        <td>{item.jenis}</td>

                                        <td>{item.metode}</td>

                                        <td>
                                            {formatRupiah(item.nominal)}
                                        </td>

                                        <td>
                                            <span
                                                className={`donasi-status ${
                                                    item.status === "Berhasil"
                                                        ? "berhasil"
                                                        : item.status === "Menunggu"
                                                        ? "menunggu"
                                                        : "gagal"
                                                }`}
                                            >
                                                {item.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}

                        </tbody>

                    </table>
                </div>

                {/* FOOTER PAGINATION */}
                <div className="riwayat-donasi-footer">

                    <span>
                        Menampilkan{" "}
                        {dataFilter.length
                            ? (halamanAktif - 1) * perHalaman + 1
                            : 0}
                        {" - "}
                        {Math.min(
                            halamanAktif * perHalaman,
                            dataFilter.length
                        )}
                        {" dari "}
                        {dataFilter.length} data
                    </span>

                    <div className="donasi-pagination">

                        <button
                            type="button"
                            disabled={halamanAktif <= 1}
                            onClick={() =>
                                setHalaman((h) => Math.max(1, h - 1))
                            }
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <span>{halamanAktif}</span>

                        <button
                            type="button"
                            disabled={halamanAktif >= totalHalaman}
                            onClick={() =>
                                setHalaman((h) =>
                                    Math.min(totalHalaman, h + 1)
                                )
                            }
                        >
                            <ChevronRight size={18} />
                        </button>

                    </div>

                </div>

            </section>

        </div>
    );
}

export default RiwayatDonasi;
