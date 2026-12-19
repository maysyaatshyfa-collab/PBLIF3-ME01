import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    BookOpen,
    Heart,
    Users,
    CheckCircle2,
    HandHeart,
    Calculator,
    Wallet,
    Coins,
    RotateCcw,
    X,
    ShieldCheck,
} from "lucide-react";

import zakataraLogo from "../assets/zakatara-logo.png";
import "../index.css";

const daftarAsnaf = [
    {
        nomor: "01",
        nama: "Fakir",
        deskripsi: "Orang yang hampir tidak memiliki harta maupun penghasilan untuk memenuhi kebutuhan pokoknya."
    },
    {
        nomor: "02",
        nama: "Miskin",
        deskripsi: "Orang yang memiliki penghasilan, tetapi belum cukup untuk memenuhi kebutuhan hidupnya."
    },
    {
        nomor: "03",
        nama: "Amil",
        deskripsi: "Orang yang bertugas mengelola, mengumpulkan, dan menyalurkan zakat."
    },
    {
        nomor: "04",
        nama: "Muallaf",
        deskripsi: "Orang yang baru masuk Islam atau yang perlu dikuatkan hatinya."
    },
    {
        nomor: "05",
        nama: "Riqab",
        deskripsi: "Orang yang membutuhkan bantuan untuk memerdekakan dirinya dari perbudakan."
    },
    {
        nomor: "06",
        nama: "Gharim",
        deskripsi: "Orang yang memiliki utang untuk kebutuhan yang dibenarkan dan tidak mampu melunasinya."
    },
    {
        nomor: "07",
        nama: "Fisabilillah",
        deskripsi: "Orang yang berjuang di jalan Allah untuk kepentingan dan kemaslahatan umat."
    },
    {
        nomor: "08",
        nama: "Ibnu Sabil",
        deskripsi: "Orang yang sedang dalam perjalanan dan kehabisan bekal."
    },
];

function InformasiZakat() {
    const navigate = useNavigate();

    const [jenisHitung, setJenisHitung] = useState("penghasilan");

    const [penghasilan, setPenghasilan] = useState("");
    const [harta, setHarta] = useState("");
    const [hargaEmas, setHargaEmas] = useState("");
    const [jumlahJiwa, setJumlahJiwa] = useState("1");
    const [nominalFitrah, setNominalFitrah] = useState("50000");

    const [hasilZakat, setHasilZakat] = useState(null);

    // STATE PEMBAYARAN
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const [paymentMessage, setPaymentMessage] = useState("");
    const [paymentError, setPaymentError] = useState("");

    const NISAB_PENGHASILAN = 7640144;
    const NISAB_EMAS = 85;

    // KONFIGURASI API DAN MIDTRANS
    const API_URL = import.meta.env.VITE_API_URL;
    const CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY;

    // OTOMATIS MENUJU KALKULATOR DARI SHORTCUT DASHBOARD
    useEffect(() => {
        if (window.location.hash === "#kalkulator-zakat") {
            const kalkulator = document.getElementById("kalkulator-zakat");

            if (kalkulator) {
                setTimeout(() => {
                    kalkulator.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                    });
                }, 100);
            }
        }
    }, []);

    // MEMUAT MIDTRANS SNAP SANDBOX
    useEffect(() => {
        if (!CLIENT_KEY) {
            console.error("VITE_MIDTRANS_CLIENT_KEY belum diatur.");
            return;
        }

        if (document.getElementById("midtrans-snap-script")) {
            return;
        }

        const script = document.createElement("script");

        script.id = "midtrans-snap-script";
        script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
        script.setAttribute("data-client-key", CLIENT_KEY);
        script.setAttribute("data-environment", "sandbox");
        script.async = true;

        script.onerror = () => {
            console.error("Gagal memuat Midtrans Snap.");
        };

        document.body.appendChild(script);

        return () => {
            // Script tidak dihapus agar dapat digunakan kembali
            // ketika halaman dibuka ulang.
        };
    }, [CLIENT_KEY]);

    const formatRupiah = (angka) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(angka || 0);
    };

    const hitungZakat = () => {
        let nominal = 0;
        let wajib = false;
        let keterangan = "";

        if (jenisHitung === "penghasilan") {
            const nilai = Number(penghasilan) || 0;

            if (!penghasilan || nilai <= 0) {
                alert("Masukkan penghasilan bulanan terlebih dahulu.");
                return;
            }

            wajib = nilai >= NISAB_PENGHASILAN;
            nominal = wajib ? nilai * 0.025 : 0;

            keterangan = wajib
                ? "Penghasilan mencapai nisab bulanan yang digunakan dalam kalkulator ini."
                : "Penghasilan belum mencapai nisab bulanan yang digunakan dalam kalkulator ini.";
        }

        if (jenisHitung === "mal") {
            const nilai = Number(harta) || 0;
            const emas = Number(hargaEmas) || 0;

            if (!harta || nilai <= 0 || !hargaEmas || emas <= 0) {
                alert("Masukkan total harta dan harga emas terlebih dahulu.");
                return;
            }

            const nisab = NISAB_EMAS * emas;

            wajib = nilai >= nisab;
            nominal = wajib ? nilai * 0.025 : 0;

            keterangan = wajib
                ? "Harta mencapai nisab 85 gram emas. Pastikan juga telah memenuhi haul apabila disyaratkan."
                : `Harta belum mencapai nisab sebesar ${formatRupiah(nisab)}.`;
        }

        if (jenisHitung === "fitrah") {
            const jiwa = Number(jumlahJiwa) || 0;
            const perOrang = Number(nominalFitrah) || 0;

            if (jiwa <= 0 || perOrang <= 0) {
                alert("Masukkan jumlah jiwa dan nominal zakat dengan benar.");
                return;
            }

            wajib = true;
            nominal = jiwa * perOrang;

            keterangan =
                "Estimasi berdasarkan nominal zakat fitrah per orang yang kamu masukkan.";
        }

        setHasilZakat({
            nominal: Math.round(nominal),
            wajib,
            keterangan,
        });

        setPaymentError("");
        setPaymentMessage("");
    };

    const resetKalkulator = () => {
        setPenghasilan("");
        setHarta("");
        setHargaEmas("");
        setJumlahJiwa("1");
        setNominalFitrah("50000");
        setHasilZakat(null);
        setPaymentError("");
        setPaymentMessage("");
        setShowPaymentModal(false);
    };

    // MENENTUKAN JENIS ZAKAT UNTUK DATABASE
    const getJenisZakat = () => {
        if (jenisHitung === "penghasilan") {
            return "Zakat Penghasilan";
        }

        if (jenisHitung === "mal") {
            return "Zakat Maal";
        }

        return "Zakat Fitrah";
    };

    // MEMBUKA POPUP KONFIRMASI
    const bukaKonfirmasiPembayaran = () => {
        const akun = JSON.parse(
            sessionStorage.getItem("akun") || "{}"
        );

        const role = sessionStorage.getItem("role");

        if (role !== "pemberi" || !akun.id_pemberi) {
            alert("Silakan login menggunakan akun pemberi zakat terlebih dahulu.");
            return;
        }

        if (!hasilZakat || !hasilZakat.wajib || hasilZakat.nominal < 1000) {
            alert("Hasil perhitungan zakat belum memenuhi ketentuan pembayaran.");
            return;
        }

        setPaymentError("");
        setPaymentMessage("");
        setShowPaymentModal(true);
    };

    // MEMBUAT TRANSAKSI DAN MEMBUKA MIDTRANS
    const handleKonfirmasiPembayaran = async () => {
        if (isPaying) return;

        setIsPaying(true);
        setPaymentError("");

        try {
            const akun = JSON.parse(
                sessionStorage.getItem("akun") || "{}"
            );

            const idPemberi = akun.id_pemberi;

            if (!idPemberi) {
                throw new Error("ID akun pemberi tidak ditemukan. Silakan login kembali.");
            }

            if (!API_URL) {
                throw new Error("URL API belum diatur. Periksa VITE_API_URL di environment frontend.");
            }

            if (!CLIENT_KEY) {
                throw new Error("Client Key Midtrans belum diatur di file .env frontend.");
            }

            const response = await fetch(
                `${API_URL}/zakat/create`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        id_pemberi: idPemberi,
                        jenis_zakat: getJenisZakat(),
                        nominal: hasilZakat.nominal,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Gagal membuat transaksi zakat."
                );
            }

            if (!result.snap_token) {
                throw new Error("Token pembayaran Midtrans tidak ditemukan.");
            }

            if (!window.snap) {
                throw new Error("Midtrans belum siap. Silakan coba kembali.");
            }

            setShowPaymentModal(false);
            setIsPaying(false);

            // MEMBUKA PEMBAYARAN MIDTRANS
            window.snap.pay(result.snap_token, {

                // PEMBAYARAN BERHASIL
                onSuccess: function (hasilMidtrans) {
                    navigate("/pembayaran-berhasil", {
                        state: {
                            jenisZakat: getJenisZakat(),
                            nominal: hasilZakat.nominal,
                            orderId: result.order_id,
                            tanggal: new Date().toISOString(),
                            metodePembayaran:
                                hasilMidtrans?.payment_type || "Midtrans",
                            status: "Success",
                        },
                    });
                },

                // PEMBAYARAN MASIH MENUNGGU
                onPending: function () {
                    setPaymentMessage(
                        "Pembayaran masih menunggu penyelesaian. Silakan selesaikan pembayaran sesuai instruksi Midtrans."
                    );
                },

                // PEMBAYARAN GAGAL
                onError: function () {
                    setPaymentError(
                        "Pembayaran mengalami kendala. Silakan coba kembali."
                    );
                },

                // POPUP MIDTRANS DITUTUP
                onClose: function () {
                    console.log(
                        "Popup pembayaran ditutup. Status transaksi menunggu notifikasi Midtrans."
                    );
                },
            });

        } catch (error) {
            console.error("Pembayaran zakat gagal:", error);

            setPaymentError(
                error.message || "Terjadi kesalahan saat membuat pembayaran."
            );

            setIsPaying(false);
        }
    };

    return (
        <div className="informasi-zakat-page">

            {/* HEADER */}
            <section className="informasi-zakat-header">
                <span className="informasi-zakat-label">
                    <BookOpen size={16} />
                    PUSAT INFORMASI
                </span>

                <h1>Informasi Zakat</h1>

                <p>
                    Kenali zakat lebih dekat dan pahami bagaimana zakat
                    dapat membantu sesama melalui penyaluran yang tepat.
                </p>
            </section>

            {/* BANNER GAMBAR */}
            <section className="zakat-hero-image">
                <img
                    src="/images/Zakatara-banner.png"
                    alt="Ilustrasi kegiatan berbagi dan penyaluran zakat"
                />

                <div className="zakat-hero-overlay">
                    <span>MARI BERBAGI KEBAIKAN</span>
                    <h2>
                        Zakat Lebih Terarah,
                        <br />
                        Manfaat Lebih Luas
                    </h2>
                    <p>
                        Salurkan zakat untuk membantu mereka yang membutuhkan.
                    </p>
                </div>
            </section>

            {/* PENGERTIAN ZAKAT */}
            <section className="informasi-zakat-intro">
                <div className="informasi-zakat-intro-icon">
                    <HandHeart size={35} />
                </div>

                <div>
                    <h2>Apa Itu Zakat?</h2>
                    <p>
                        Zakat adalah bagian tertentu dari harta yang wajib
                        dikeluarkan oleh seorang muslim yang telah memenuhi
                        syarat tertentu untuk diberikan kepada golongan
                        yang berhak menerimanya.
                    </p>
                </div>
            </section>

            {/* JENIS ZAKAT */}
            <section className="informasi-zakat-section">
                <div className="informasi-zakat-section-title">
                    <span className="informasi-zakat-icon">
                        <Heart size={21} />
                    </span>
                    <div>
                        <h2>Jenis-Jenis Zakat</h2>
                        <p>Secara umum, zakat terbagi menjadi dua jenis, yaitu zakat fitrah dan zakat mal.</p>
                    </div>
                </div>

                <p className="detail-description">
                    Sebagai instrumen yang termasuk dalam salah satu Rukun Islam,
                    zakat memiliki aturan yang mengikat dari segi ilmu fikih,
                    salah satunya mengenai pihak yang berhak menerima zakat.
                    Secara umum, zakat terbagi menjadi dua jenis, yakni zakat
                    fitrah dan zakat mal.
                </p>

                <div className="jenis-zakat-grid">
                    <div className="jenis-zakat-card">
                        <h3>Zakat Fitrah</h3>
                        <p>
                            Zakat fitrah (zakat al-fitr) adalah zakat yang
                            diwajibkan atas setiap jiwa, baik laki-laki maupun
                            perempuan muslim, yang dilaksanakan pada bulan Ramadan.
                        </p>
                    </div>

                    <div className="jenis-zakat-card">
                        <h3>Zakat Mal</h3>
                        <p>
                            Zakat mal adalah zakat yang dikenakan atas segala
                            jenis harta, baik dari segi zat maupun substansi
                            perolehannya, selama tidak bertentangan dengan
                            ketentuan agama. Contohnya meliputi uang, emas,
                            surat berharga, dan penghasilan profesi.
                        </p>
                    </div>
                </div>

                <h3 className="subjudul-zakat">Macam-Macam Zakat Mal</h3>

                <div className="macam-zakat-list">
                    {[
                        ["01", "Zakat Emas, Perak, dan Logam Mulia Lainnya", "Zakat yang dikenakan atas emas, perak, dan logam mulia lainnya yang telah mencapai nisab dan haul."],
                        ["02", "Zakat Uang dan Surat Berharga Lainnya", "Zakat yang dikenakan atas uang, harta yang disetarakan dengan uang, dan surat berharga lainnya yang telah mencapai nisab dan haul."],
                        ["03", "Zakat Perniagaan", "Zakat yang dikenakan atas usaha perniagaan yang telah mencapai nisab dan haul."],
                        ["04", "Zakat Pertanian, Perkebunan, dan Kehutanan", "Zakat yang dikenakan atas hasil pertanian, perkebunan, dan hasil hutan pada saat panen."],
                        ["05", "Zakat Peternakan dan Perikanan", "Zakat yang dikenakan atas binatang ternak dan hasil perikanan yang telah mencapai nisab dan haul."],
                        ["06", "Zakat Pertambangan", "Zakat yang dikenakan atas hasil usaha pertambangan yang telah mencapai nisab dan haul."],
                        ["07", "Zakat Perindustrian", "Zakat atas usaha yang bergerak dalam bidang produksi barang dan jasa."],
                        ["08", "Zakat Pendapatan dan Jasa", "Zakat yang dikeluarkan dari penghasilan yang diperoleh dari hasil profesi pada saat menerima pembayaran. Zakat ini dikenal juga sebagai zakat profesi atau zakat penghasilan."],
                        ["09", "Zakat Rikaz", "Zakat yang dikenakan atas harta temuan, dengan kadar zakat sebesar 20%."]
                    ].map((item) => (
                        <div className="macam-zakat-item" key={item[0]}>
                            <span>{item[0]}</span>
                            <div>
                                <h4>{item[1]}</h4>
                                <p>{item[2]}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* SYARAT ZAKAT MAL DAN ZAKAT FITRAH */}
            <section className="informasi-zakat-section">
                <div className="informasi-zakat-section-title">
                    <span className="informasi-zakat-icon">
                        <CheckCircle2 size={21} />
                    </span>
                    <div>
                        <h2>Syarat Zakat Mal dan Zakat Fitrah</h2>
                        <p>Ketentuan yang harus diperhatikan dalam mengeluarkan zakat.</p>
                    </div>
                </div>

                <div className="syarat-zakat-content">
                    <h3>Syarat Zakat Mal</h3>
                    <p>
                        Zakat mal wajib dikeluarkan atas harta yang dimiliki
                        seseorang jika memenuhi syarat tertentu sesuai syariat Islam.
                    </p>

                    <div className="syarat-zakat-list">
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Harta yang dikenai zakat harus memenuhi syarat sesuai dengan ketentuan syariat Islam.</span>
                        </div>
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Harta merupakan milik penuh.</span>
                        </div>
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Harta diperoleh dengan cara yang halal.</span>
                        </div>
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Harta telah mencapai nisab.</span>
                        </div>
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Harta telah mencapai haul apabila disyaratkan.</span>
                        </div>
                    </div>

                    <p className="detail-description">
                        Syarat haul tidak berlaku untuk zakat pertanian,
                        perkebunan dan kehutanan, perikanan, pendapatan dan jasa,
                        serta zakat rikaz.
                    </p>

                    <h3>Syarat Zakat Fitrah</h3>
                    <div className="syarat-zakat-list">
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Beragama Islam.</span>
                        </div>
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Hidup pada saat bulan Ramadan.</span>
                        </div>
                        <div>
                            <CheckCircle2 size={18} />
                            <span>Memiliki kelebihan kebutuhan pokok untuk malam dan hari raya Idulfitri.</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* KALKULATOR ZAKAT */}
            <section
                id="kalkulator-zakat"
                className="kalkulator-zakat-section"
            >
                <div className="informasi-zakat-section-title">
                    <span className="informasi-zakat-icon">
                        <Calculator size={21} />
                    </span>
                    <div>
                        <h2>Kalkulator Zakat</h2>
                        <p>
                            Hitung perkiraan zakat yang perlu kamu tunaikan.
                        </p>
                    </div>
                </div>

                <div className="kalkulator-zakat-card">

                    {/* PILIH JENIS */}
                    <div className="kalkulator-zakat-tabs">
                        <button
                            type="button"
                            className={jenisHitung === "penghasilan" ? "aktif" : ""}
                            onClick={() => {
                                setJenisHitung("penghasilan");
                                setHasilZakat(null);
                            }}
                        >
                            <Wallet size={17} />
                            Penghasilan
                        </button>

                        <button
                            type="button"
                            className={jenisHitung === "mal" ? "aktif" : ""}
                            onClick={() => {
                                setJenisHitung("mal");
                                setHasilZakat(null);
                            }}
                        >
                            <Coins size={17} />
                            Zakat Mal
                        </button>

                        <button
                            type="button"
                            className={jenisHitung === "fitrah" ? "aktif" : ""}
                            onClick={() => {
                                setJenisHitung("fitrah");
                                setHasilZakat(null);
                            }}
                        >
                            <Users size={17} />
                            Zakat Fitrah
                        </button>
                    </div>

                    <div className="kalkulator-zakat-form">

                        {/* PENGHASILAN */}
                        {jenisHitung === "penghasilan" && (
                            <>
                                <h3>Zakat Penghasilan</h3>
                                <p>Masukkan penghasilan bulanan kamu.</p>

                                <label>Penghasilan per Bulan</label>
                                <div className="input-rupiah">
                                    <span>Rp</span>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Contoh: 10000000"
                                        value={penghasilan}
                                        onChange={(e) => setPenghasilan(e.target.value)}
                                    />
                                </div>

                                <div className="kalkulator-info">
                                    Nisab bulanan acuan 2026:
                                    <strong> Rp7.640.144</strong>
                                    <br />
                                    Kadar zakat: <strong>2,5%</strong>
                                </div>
                            </>
                        )}

                        {/* ZAKAT MAL */}
                        {jenisHitung === "mal" && (
                            <>
                                <h3>Zakat Mal</h3>
                                <p>
                                    Hitung estimasi zakat dari harta yang dimiliki.
                                </p>

                                <label>Total Harta yang Wajib Dizakati</label>
                                <div className="input-rupiah">
                                    <span>Rp</span>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Masukkan total harta"
                                        value={harta}
                                        onChange={(e) => setHarta(e.target.value)}
                                    />
                                </div>

                                <label>Harga Emas per Gram</label>
                                <div className="input-rupiah">
                                    <span>Rp</span>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Masukkan harga emas"
                                        value={hargaEmas}
                                        onChange={(e) => setHargaEmas(e.target.value)}
                                    />
                                </div>

                                <div className="kalkulator-info">
                                    Nisab: <strong>85 gram emas</strong>
                                    <br />
                                    Kadar zakat: <strong>2,5%</strong>
                                    <br />
                                    Perhatikan ketentuan haul apabila disyaratkan.
                                </div>
                            </>
                        )}

                        {/* ZAKAT FITRAH */}
                        {jenisHitung === "fitrah" && (
                            <>
                                <h3>Zakat Fitrah</h3>
                                <p>
                                    Hitung zakat fitrah berdasarkan jumlah jiwa.
                                </p>

                                <label>Jumlah Orang / Jiwa</label>
                                <input
                                    className="input-zakat-biasa"
                                    type="number"
                                    min="1"
                                    value={jumlahJiwa}
                                    onChange={(e) => setJumlahJiwa(e.target.value)}
                                />

                                <label>Nominal Zakat per Orang</label>
                                <div className="input-rupiah">
                                    <span>Rp</span>
                                    <input
                                        type="number"
                                        min="0"
                                        value={nominalFitrah}
                                        onChange={(e) => setNominalFitrah(e.target.value)}
                                    />
                                </div>

                                <div className="kalkulator-info">
                                    Nominal contoh: Rp50.000 per jiwa.
                                    <br />
                                    Sesuaikan dengan ketetapan daerah atau lembaga zakat.
                                </div>
                            </>
                        )}

                        {/* TOMBOL */}
                        <div className="kalkulator-actions">
                            <button
                                type="button"
                                className="btn-hitung-zakat"
                                onClick={hitungZakat}
                            >
                                <Calculator size={17} />
                                Hitung Zakat
                            </button>

                            <button
                                type="button"
                                className="btn-reset-zakat"
                                onClick={resetKalkulator}
                            >
                                <RotateCcw size={16} />
                                Reset
                            </button>
                        </div>

                        {/* HASIL */}
                        {hasilZakat && (
                            <div className="hasil-kalkulator-zakat">
                                <span>Estimasi Zakat yang Harus Dibayarkan</span>

                                <h2>{formatRupiah(hasilZakat.nominal)}</h2>

                                <strong className={hasilZakat.wajib ? "hasil-wajib" : "hasil-belum"}>
                                    {hasilZakat.wajib
                                        ? "Memenuhi ketentuan perhitungan"
                                        : "Belum memenuhi ketentuan perhitungan"}
                                </strong>

                                <p>{hasilZakat.keterangan}</p>

                                {/* TOMBOL BAYAR ZAKAT */}
                                {hasilZakat.wajib && hasilZakat.nominal >= 1000 && (
                                    <button
                                        type="button"
                                        className="btn-bayar-zakat"
                                        onClick={bukaKonfirmasiPembayaran}
                                    >
                                        <Heart size={18} />
                                        Bayar Zakat Sekarang
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* 8 ASNAF */}
            <section className="informasi-zakat-section">
                <div className="informasi-zakat-section-title">
                    <span className="informasi-zakat-icon">
                        <Users size={21} />
                    </span>
                    <div>
                        <h2>8 Golongan Penerima Zakat</h2>
                        <p>
                            Zakat disalurkan kepada delapan golongan
                            yang berhak menerimanya.
                        </p>
                    </div>
                </div>

                <div className="asnaf-zakat-grid">
                    {daftarAsnaf.map((item) => (
                        <div className="asnaf-zakat-card" key={item.nomor}>
                            <span className="asnaf-zakat-nomor">
                                {item.nomor}
                            </span>

                            <h3>{item.nama}</h3>

                            <p>{item.deskripsi}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* PENUTUP */}
            <section className="informasi-zakat-penutup">
                <HandHeart size={28} />
                <div>
                    <h3>Zakat Membawa Manfaat untuk Sesama</h3>
                    <p>
                        Melalui ZAKATARA, diharapkan penyaluran zakat
                        dapat menjadi lebih terarah dan tepat sasaran.
                    </p>
                </div>
            </section>

            <p className="informasi-zakat-catatan">
                Catatan: Hasil kalkulator merupakan estimasi. Ketentuan
                nisab, haul, dan nominal zakat fitrah dapat berbeda
                berdasarkan jenis harta dan ketetapan lembaga zakat.
            </p>

            {/* POPUP KONFIRMASI PEMBAYARAN */}
            {showPaymentModal && (
                <div
                    className="zakat-payment-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !isPaying) {
                            setShowPaymentModal(false);
                        }
                    }}
                >
                    <div
                        className="zakat-payment-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="zakat-payment-title"
                    >
                        <button
                            type="button"
                            className="zakat-payment-close"
                            onClick={() => setShowPaymentModal(false)}
                            disabled={isPaying}
                            aria-label="Tutup popup"
                        >
                            <X size={21} />
                        </button>

                        <div className="zakat-payment-logo">
                            <img src={zakataraLogo} alt="Logo ZAKATARA" />
                        </div>

                        <span className="zakat-payment-label">
                            KONFIRMASI PEMBAYARAN
                        </span>

                        <h2 id="zakat-payment-title">
                            Tunaikan Zakat Anda
                        </h2>

                        <p className="zakat-payment-description">
                            Periksa kembali detail zakat sebelum melanjutkan
                            pembayaran melalui Midtrans.
                        </p>

                        <div className="zakat-payment-detail">
                            <div>
                                <span>Jenis Zakat</span>
                                <strong>{getJenisZakat()}</strong>
                            </div>

                            <div>
                                <span>Nominal Pembayaran</span>
                                <strong className="zakat-payment-nominal">
                                    {formatRupiah(hasilZakat?.nominal)}
                                </strong>
                            </div>
                        </div>

                        <div className="zakat-payment-security">
                            <ShieldCheck size={20} />
                            <span>
                                Pembayaran diproses melalui Midtrans Sandbox.
                            </span>
                        </div>

                        {paymentError && (
                            <p className="zakat-payment-error" role="alert">
                                {paymentError}
                            </p>
                        )}

                        <button
                            type="button"
                            className="zakat-payment-confirm"
                            onClick={handleKonfirmasiPembayaran}
                            disabled={isPaying}
                        >
                            {isPaying
                                ? "Menyiapkan Pembayaran..."
                                : "Lanjutkan ke Pembayaran"}
                        </button>

                        <button
                            type="button"
                            className="zakat-payment-cancel"
                            onClick={() => setShowPaymentModal(false)}
                            disabled={isPaying}
                        >
                            Batal
                        </button>

                        <p className="zakat-payment-footer">
                            ZAKATARA · Zakat Lebih Terarah
                        </p>
                    </div>
                </div>
            )}

            {/* PESAN STATUS PEMBAYARAN */}
            {(paymentMessage || paymentError) && !showPaymentModal && (
                <div className="zakat-payment-notice">
                    <button
                        type="button"
                        onClick={() => {
                            setPaymentMessage("");
                            setPaymentError("");
                        }}
                        aria-label="Tutup pesan"
                    >
                        <X size={17} />
                    </button>

                    {paymentMessage && (
                        <p>{paymentMessage}</p>
                    )}

                    {paymentError && (
                        <p className="zakat-payment-error">
                            {paymentError}
                        </p>
                    )}
                </div>
            )}

        </div>
    );
}

export default InformasiZakat;
