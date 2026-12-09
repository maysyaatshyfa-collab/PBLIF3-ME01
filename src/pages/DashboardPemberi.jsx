import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ChevronLeft,
    ChevronRight,
    HandCoins,
    Wallet,
    UserRound,
    ArrowRight,
    Mail,
    CalendarDays,
    MapPin,
    HandHeart,
} from "lucide-react";

import "../index.css";

// ========================================
// KONFIGURASI API
// ========================================

const API_URL = import.meta.env.VITE_API_URL;
const SERVER_URL =
    import.meta.env.VITE_SERVER_URL || API_URL.replace("/api", "");

// ========================================
// DATA SLIDER (GAMBAR LOKAL)
// ========================================

const slides = [
    {
        gambar: "/images/slide1.png",
        judul: "Berbagi Kebaikan, Tebarkan Kepedulian",
        deskripsi: "Mari salurkan zakat dan bantu sesama melalui ZAKATARA.",
    },
    {
        gambar: "/images/slide2.png",
        judul: "Bersama Membantu Sesama",
        deskripsi: "Setiap kebaikan membawa manfaat bagi orang lain.",
    },
    {
        gambar: "/images/slide3.png",
        judul: "Zakat untuk Masa Depan Lebih Baik",
        deskripsi: "Wujudkan kepedulian melalui zakat, infak, dan sedekah.",
    },
];

// ========================================
// FORMAT RUPIAH
// ========================================

const formatRupiah = (angka) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(angka) || 0);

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
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

// ========================================
// FORMAT STATUS TRANSAKSI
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
// KOMPONEN DASHBOARD PEMBERI
// ========================================

function DashboardPemberi() {
    const [slideAktif, setSlideAktif] = useState(0);

    // DATA DARI DATABASE
    const [dataDonasi, setDataDonasi] = useState([]);
    const [dataEvent, setDataEvent] = useState([]);

    const [loadingDonasi, setLoadingDonasi] = useState(true);
    const [loadingEvent, setLoadingEvent] = useState(true);

    const [errorDonasi, setErrorDonasi] = useState("");
    const [errorEvent, setErrorEvent] = useState("");

    // ========================================
    // DATA AKUN LOGIN
    // ========================================

    const akun = (() => {
        try {
            return JSON.parse(
                sessionStorage.getItem("akun") || "{}"
            );
        } catch (error) {
            console.error("Gagal membaca data akun:", error);
            return {};
        }
    })();

    const namaPemberi =
        akun.nama_lengkap ||
        akun.nama ||
        akun.username ||
        "Pemberi Zakat";

    const emailPemberi = akun.email || "-";

    // ========================================
    // AMBIL RIWAYAT DONASI DARI DATABASE
    // ========================================

    useEffect(() => {
        let aktif = true;

        async function ambilDonasi() {
            try {
                setLoadingDonasi(true);
                setErrorDonasi("");

                if (!akun.id_pemberi) {
                    throw new Error(
                        "Data akun pemberi tidak ditemukan. Silakan login kembali."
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

                const dataFormat = data.map((item) => ({
                    id: item.id_transaksi,
                    nama: item.id_event
                        ? item.nama_event || "Donasi Event"
                        : item.jenis_dana || "Donasi",
                    tanggal: item.tanggal_bayar,
                    nominal: Number(item.nominal) || 0,
                    status: formatStatus(item.status_pembayaran),
                }));

                if (aktif) {
                    setDataDonasi(dataFormat);
                }
            } catch (error) {
                console.error("Gagal mengambil donasi:", error);

                if (aktif) {
                    setErrorDonasi(error.message);
                }
            } finally {
                if (aktif) {
                    setLoadingDonasi(false);
                }
            }
        }

        ambilDonasi();

        return () => {
            aktif = false;
        };
    }, []);

    // ========================================
    // AMBIL EVENT DARI DATABASE
    // ========================================

    useEffect(() => {
        let aktif = true;

        async function ambilEvent() {
            try {
                setLoadingEvent(true);
                setErrorEvent("");

                const response = await fetch(`${API_URL}/event`);

                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message || "Gagal mengambil kegiatan."
                    );
                }

                const data = Array.isArray(hasil)
                    ? hasil
                    : Array.isArray(hasil.data)
                    ? hasil.data
                    : Array.isArray(hasil.events)
                    ? hasil.events
                    : [];

                if (aktif) {
                    setDataEvent(data);
                }
            } catch (error) {
                console.error("Gagal mengambil event:", error);

                if (aktif) {
                    setErrorEvent(error.message);
                }
            } finally {
                if (aktif) {
                    setLoadingEvent(false);
                }
            }
        }

        ambilEvent();

        return () => {
            aktif = false;
        };
    }, []);

    // ========================================
    // HITUNG TOTAL DONASI BERHASIL
    // ========================================

    const totalDonasi = dataDonasi
        .filter((item) => item.status === "Berhasil")
        .reduce(
            (total, item) => total + item.nominal,
            0
        );

    const jumlahTransaksi = dataDonasi.length;

    // ========================================
    // AKTIVITAS DONASI TERAKHIR
    // ========================================

    const donasiTerakhir = [...dataDonasi]
        .sort((a, b) => {
            return new Date(b.tanggal) - new Date(a.tanggal);
        })
        .slice(0, 3);

    // ========================================
    // SLIDER OTOMATIS
    // ========================================

    useEffect(() => {
        const interval = setInterval(() => {
            setSlideAktif((sebelumnya) =>
                (sebelumnya + 1) % slides.length
            );
        }, 4000);

        return () => clearInterval(interval);
    }, []);

    const slideSebelumnya = () => {
        setSlideAktif((sebelumnya) =>
            (sebelumnya - 1 + slides.length) % slides.length
        );
    };

    const slideBerikutnya = () => {
        setSlideAktif((sebelumnya) =>
            (sebelumnya + 1) % slides.length
        );
    };

    // ========================================
    // GAMBAR KEGIATAN
    // ========================================

    const getGambarEvent = (event) => {
        const daftarGambar = {
            "Bantuan Pendidikan Anak Indonesia":
                "/images/Bantuan Pendidikan Anak Indonesia.jpg",

            "Program Bantuan Air Bersih":
                "/images/Program Bantuan Air Bersih.jpg",

            "Bantuan Korban Bencana Alam":
                "/images/Bantuan Korban Bencana Alam.jpg",
        };

        const namaEvent = String(
            event?.nama_event || ""
        ).trim();

        // Utamakan gambar lokal berdasarkan nama kegiatan
        if (daftarGambar[namaEvent]) {
            return daftarGambar[namaEvent];
        }

        // Jika tidak ada di daftar, gunakan gambar dari database
        const gambar = event?.gambar;

        if (!gambar) {
            return "/images/Zakatara-banner.png";
        }

        const nilaiGambar = String(gambar)
            .trim()
            .replace(/\\/g, "/");

        if (
            nilaiGambar.startsWith("http://") ||
            nilaiGambar.startsWith("https://")
        ) {
            return nilaiGambar;
        }

        if (nilaiGambar.startsWith("/uploads/")) {
            return `${SERVER_URL}${nilaiGambar}`;
        }

        if (nilaiGambar.startsWith("uploads/")) {
            return `${SERVER_URL}/${nilaiGambar}`;
        }

        if (nilaiGambar.startsWith("/")) {
            return nilaiGambar;
        }

        return `${SERVER_URL}/uploads/event/${nilaiGambar}`;
    };

    // ========================================
    // TAMPILAN
    // ========================================

    return (
        <div className="dashboard-pemberi">

            {/* SAPAAN */}
            <section className="pemberi-welcome">
                <h1>Selamat Datang, {namaPemberi}!</h1>
                <p>
                    Terima kasih telah menjadi bagian dari kebaikan.
                    Mari terus berbagi dan membantu sesama.
                </p>
            </section>

            {/* FOTO SLIDER */}
            <section className="pemberi-slider">
                <img
                    key={slideAktif}
                    src={slides[slideAktif].gambar}
                    alt="Kegiatan ZAKATARA"
                    className="pemberi-slider-image"
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                            "/images/Zakatara-banner.png";
                    }}
                />

                <div className="pemberi-slider-overlay">
                    <h2>{slides[slideAktif].judul}</h2>
                    <p>{slides[slideAktif].deskripsi}</p>
                </div>

                <button
                    type="button"
                    className="pemberi-slider-arrow kiri"
                    onClick={slideSebelumnya}
                    aria-label="Slide sebelumnya"
                >
                    <ChevronLeft size={23} />
                </button>

                <button
                    type="button"
                    className="pemberi-slider-arrow kanan"
                    onClick={slideBerikutnya}
                    aria-label="Slide berikutnya"
                >
                    <ChevronRight size={23} />
                </button>

                <div className="pemberi-slider-indikator">
                    {slides.map((slide, index) => (
                        <button
                            key={index}
                            type="button"
                            className={
                                slideAktif === index
                                    ? "indikator aktif"
                                    : "indikator"
                            }
                            onClick={() => setSlideAktif(index)}
                            aria-label={`Pilih slide ${index + 1}`}
                        />
                    ))}
                </div>
            </section>

            {/* RINGKASAN DAN PROFIL */}
            <section className="pemberi-ringkasan-profil">

                {/* RINGKASAN DONASI */}
                <div className="pemberi-ringkasan">

                    <div className="pemberi-section-title">
                        <div>
                            <h2>Ringkasan Donasi</h2>
                            <p>Informasi aktivitas donasi Anda.</p>
                        </div>
                    </div>

                    <div className="pemberi-statistik">

                        {/* TOTAL DONASI */}
                        <div className="pemberi-stat-card">
                            <div className="pemberi-stat-icon">
                                <HandCoins size={23} />
                            </div>

                            <div>
                                <span>Total Donasi</span>
                                <h3>
                                    {loadingDonasi
                                        ? "Memuat..."
                                        : formatRupiah(totalDonasi)}
                                </h3>
                            </div>
                        </div>

                        {/* JUMLAH TRANSAKSI */}
                        <div className="pemberi-stat-card">
                            <div className="pemberi-stat-icon">
                                <Wallet size={23} />
                            </div>

                            <div>
                                <span>Jumlah Transaksi</span>
                                <h3>
                                    {loadingDonasi
                                        ? "Memuat..."
                                        : jumlahTransaksi}
                                </h3>
                            </div>
                        </div>

                    </div>

                    {/* AKTIVITAS DONASI TERAKHIR */}
                    <div className="pemberi-aktivitas">

                        <div className="pemberi-aktivitas-header">
                            <div>
                                <h3>Aktivitas Donasi Terakhir</h3>
                                <p>Riwayat aktivitas donasi Anda.</p>
                            </div>

                            <Link to="/riwayatdonasi">
                                Lihat Riwayat
                                <ArrowRight size={15} />
                            </Link>
                        </div>

                        <div className="pemberi-aktivitas-list">

                            {loadingDonasi ? (
                                <p>Memuat aktivitas donasi...</p>
                            ) : errorDonasi ? (
                                <p>{errorDonasi}</p>
                            ) : donasiTerakhir.length === 0 ? (
                                <div className="pemberi-aktivitas-kosong">
                                    <div className="pemberi-aktivitas-icon">
                                        <HandHeart size={25} />
                                    </div>

                                    <h4>Belum Ada Aktivitas Donasi</h4>

                                    <p>
                                        Riwayat donasi Anda akan ditampilkan
                                        di bagian ini.
                                    </p>
                                </div>
                            ) : (
                                donasiTerakhir.map((item) => (
                                    <div key={item.id}>
                                        <div>
                                            <h4>{item.nama}</h4>
                                            <p>
                                                {formatTanggal(item.tanggal)}
                                            </p>
                                        </div>

                                        <strong>
                                            {formatRupiah(item.nominal)}
                                        </strong>
                                    </div>
                                ))
                            )}

                        </div>

                    </div>

                </div>

                {/* PROFIL SAYA */}
                <div className="pemberi-profil">

                    <div className="pemberi-profil-heading">

                        <div className="pemberi-profil-icon">
                            <UserRound size={30} />
                        </div>

                        <div>
                            <h2>Profil Saya</h2>
                            <p>Informasi akun pemberi zakat Anda.</p>
                        </div>

                    </div>

                    <div className="pemberi-profil-detail">

                        <div className="pemberi-profil-item">
                            <span>Nama Lengkap</span>
                            <strong>{namaPemberi}</strong>
                        </div>

                        <div className="pemberi-profil-item">
                            <span>
                                <Mail size={15} />
                                Email
                            </span>

                            <strong>{emailPemberi}</strong>
                        </div>

                    </div>

                    <Link
                        to="/profilpemberi"
                        className="pemberi-profil-link"
                    >
                        Lihat Profil
                        <ArrowRight size={16} />
                    </Link>

                </div>

            </section>

            {/* SHORTCUT TUNAIKAN ZAKAT */}
            <section className="pemberi-zakat-shortcut">

                <div className="pemberi-zakat-shortcut-icon">
                    <HandHeart size={30} />
                </div>

                <div className="pemberi-zakat-shortcut-content">
                    <h2>Tunaikan Zakat Anda</h2>

                    <p>
                        Hitung dan tunaikan zakat penghasilan, zakat mal,
                        maupun zakat fitrah dengan mudah melalui ZAKATARA.
                    </p>
                </div>

                <Link
                    to="/informasizakat#kalkulator-zakat"
                    className="pemberi-zakat-shortcut-button"
                >
                    Tunaikan Zakat Sekarang
                    <ArrowRight size={17} />
                </Link>

            </section>

            {/* KEGIATAN DAN PROGRAM */}
            <section className="pemberi-kegiatan">

                <div className="pemberi-section-title">

                    <div>
                        <h2>Kegiatan dan Program Kebaikan</h2>

                        <p>
                            Ikuti berbagai kegiatan sosial dan program
                            donasi yang sedang berlangsung.
                        </p>
                    </div>

                    <Link to="/daftarevent">
                        Lihat Semua
                        <ArrowRight size={16} />
                    </Link>

                </div>

                <div className="pemberi-kegiatan-grid">

                    {loadingEvent ? (
                        <p>Memuat kegiatan dan program...</p>
                    ) : errorEvent ? (
                        <p>{errorEvent}</p>
                    ) : dataEvent.length === 0 ? (
                        <p>Belum ada kegiatan yang tersedia.</p>
                    ) : (
                        dataEvent.slice(0, 3).map((event) => (
                            <Link
                                to={`/detailevent/${event.id_event}`}
                                className="pemberi-event-card"
                                key={event.id_event}
                            >

                                <img
                                    src={encodeURI(
                                        getGambarEvent(event)
                                    )}
                                    alt={
                                        event.nama_event ||
                                        "Gambar kegiatan ZAKATARA"
                                    }
                                    loading="lazy"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src =
                                            "/images/Zakatara-banner.png";
                                    }}
                                />

                                <div>
                                    <span>
                                        {event.kategori || "Kegiatan"}
                                    </span>

                                    <h3>{event.nama_event}</h3>

                                    <small>
                                        <CalendarDays size={14} />
                                        {formatTanggal(event.tanggal_event)}
                                    </small>

                                    <small>
                                        <MapPin size={14} />
                                        {event.lokasi || "-"}
                                    </small>
                                </div>

                            </Link>
                        ))
                    )}

                </div>

            </section>

            {/* FOOTER */}
            <footer className="pemberi-footer">
                <p>
                    © 2026 ZAKATARA. Berbagi Kebaikan, Raih Keberkahan.
                </p>
            </footer>

        </div>
    );
}

export default DashboardPemberi;
