import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
    CalendarDays,
    MapPin,
    ArrowLeft,
    ArrowRight,
    Heart,
    ShieldCheck,
    X,
} from "lucide-react";

import zakataraLogo from "../assets/zakatara-logo.png";
import "../index.css";

const API_URL = import.meta.env.VITE_API_URL;
const SERVER_URL = import.meta.env.VITE_SERVER_URL || API_URL.replace("/api", "");

const PILIHAN_NOMINAL = [10000, 25000, 50000, 100000];

function DetailEvent() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [nominal, setNominal] = useState("");
    const [nominalDipilih, setNominalDipilih] = useState(null);
    const [isPaying, setIsPaying] = useState(false);
    const [paymentError, setPaymentError] = useState("");

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [snapToken, setSnapToken] = useState("");
    const [orderId, setOrderId] = useState("");

    // =================================
    // MEMUAT MIDTRANS SNAP
    // =================================
    useEffect(() => {
        const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY;

        if (!clientKey) {
            console.error("Client Key Midtrans belum diatur.");
            return;
        }

        const scriptLama = document.getElementById(
            "midtrans-snap-script"
        );

        if (scriptLama) {
            return;
        }

        const script = document.createElement("script");

        script.id = "midtrans-snap-script";
        script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
        script.setAttribute("data-client-key", clientKey);
        script.async = true;

        document.body.appendChild(script);
    }, []);

    // =================================
    // AMBIL DETAIL EVENT
    // =================================
    useEffect(() => {
        const ambilDetailEvent = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(`${API_URL}/event/${id}`);
                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message || "Gagal mengambil detail event."
                    );
                }

                if (!hasil.data) {
                    throw new Error("Event tidak ditemukan.");
                }

                setEvent(hasil.data);

            } catch (error) {
                console.error("Gagal mengambil detail event:", error);
                setError(error.message);
                setEvent(null);

            } finally {
                setLoading(false);
            }
        };

        if (id) {
            ambilDetailEvent();
        }
    }, [id]);

    // =================================
    // ALAMAT GAMBAR
    // =================================
    const getGambarEvent = (gambar) => {
        if (!gambar) {
            return "/images/event-default.png";
        }

        if (gambar.startsWith("http")) {
            return gambar;
        }

        if (gambar.startsWith("/uploads/")) {
            return `${SERVER_URL}${gambar}`;
        }

        return gambar;
    };

    // =================================
    // FORMAT TANGGAL
    // =================================
    const formatTanggal = (tanggal) => {
        if (!tanggal) {
            return "Tanggal belum ditentukan";
        }

        const tanggalEvent = String(tanggal).slice(0, 10);

        return new Date(
            `${tanggalEvent}T00:00:00`
        ).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    // =================================
    // FORMAT RUPIAH
    // =================================
    const formatRupiah = (nilai) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(Number(nilai || 0));
    };

    // =================================
    // PILIH NOMINAL DONASI
    // =================================
    const pilihNominal = (nilai) => {
        setNominal(String(nilai));
        setNominalDipilih(nilai);
        setPaymentError("");
    };

    // =================================
    // MEMBUAT TRANSAKSI DONASI
    // =================================
    const mulaiDonasi = async () => {
        try {
            setPaymentError("");

            const jumlah = Number(nominal);

            if (!Number.isSafeInteger(jumlah) || jumlah < 1000) {
                setPaymentError("Minimal donasi adalah Rp1.000.");
                return;
            }

            const akun = JSON.parse(
                sessionStorage.getItem("akun") || "null"
            );

            if (!akun || !(akun.id_pemberi || akun.id)) {
                setPaymentError(
                    "Silakan login sebagai pemberi terlebih dahulu."
                );
                return;
            }

            setIsPaying(true);

            const response = await fetch(`${API_URL}/donasi/create`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id_pemberi: akun.id_pemberi || akun.id,
                    id_event: Number(id),
                    nominal: jumlah,
                }),
            });

            const responseText = await response.text();

console.log("Status Backend:", response.status);
console.log("Respons Backend:", responseText);

let hasil;

try {
    hasil = JSON.parse(responseText);
} catch {
    throw new Error(
        `Backend tidak mengirim JSON. Status: ${response.status}`
    );
}

if (!response.ok) {
    throw new Error(
        hasil.message ||
        hasil.error ||
        `Gagal membuat transaksi. Status: ${response.status}`
    );
}

            if (!hasil.snap_token) {
                throw new Error("Snap Token tidak ditemukan.");
            }

            // Simpan data transaksi dari backend
            setSnapToken(hasil.snap_token);
            setOrderId(hasil.order_id);

            // Tampilkan modal pembayaran ZAKATARA
            setShowPaymentModal(true);

        } catch (error) {
            console.error("Gagal memulai donasi:", error);
            setPaymentError(error.message);

        } finally {
            setIsPaying(false);
        }
    };

    // =================================
    // LANJUT KE PEMBAYARAN MIDTRANS
    // =================================
    const lanjutKeMidtrans = () => {
        if (!window.snap || !snapToken) {
            setPaymentError(
                "Midtrans belum siap. Silakan muat ulang halaman."
            );
            return;
        }

        setShowPaymentModal(false);

        window.snap.pay(snapToken, {
            // PEMBAYARAN BERHASIL
            onSuccess: function (result) {
                console.log("Pembayaran berhasil:", result);

                navigate("/pembayaran-berhasil", {
                    state: {
                        orderId: result.order_id || orderId,
                        namaEvent: event.nama_event,
                        nominal: nominal,
                        tanggal: new Date().toISOString(),
                        // Metode pembayaran yang dikembalikan oleh Midtrans
                        metodePembayaran: result.payment_type || "-",
                        paymentType: result.payment_type || "-",
                    },
                });
            },

            // PEMBAYARAN MASIH PENDING
            onPending: function (result) {
                console.log("Pembayaran pending:", result);

                alert(
                    "Pembayaran masih menunggu penyelesaian."
                );
            },

            // PEMBAYARAN GAGAL
            onError: function (result) {
                console.error("Pembayaran gagal:", result);

                alert(
                    "Pembayaran gagal. Silakan coba kembali."
                );
            },

            // POPUP DITUTUP
            onClose: function () {
                console.log("Popup pembayaran ditutup.");
            },
        });
    };

    // =================================
    // KONDISI LOADING
    // =================================
    if (loading) {
        return (
            <div className="detail-event-not-found">
                <p>Memuat detail event...</p>
            </div>
        );
    }

    // =================================
    // EVENT TIDAK DITEMUKAN
    // =================================
    if (error || !event) {
        return (
            <div className="detail-event-not-found">
                <h2>Event Tidak Ditemukan</h2>

                <p>{error || "Informasi event tidak tersedia."}</p>

                <Link to="/daftarevent">
                    <ArrowLeft size={17} />
                    Kembali ke Daftar Event
                </Link>
            </div>
        );
    }

    // =================================
    // PROGRES DONASI
    // =================================
    const target = Number(event.target_dana || 0);
    const terkumpul = Number(event.dana_terkumpul || 0);

    const progress = target > 0
        ? Math.min((terkumpul / target) * 100, 100)
        : 0;

    return (
        <div className="detail-event-page">

            {/* KEMBALI */}
            <Link to="/daftarevent" className="detail-event-back">
                <ArrowLeft size={18} />
                Kembali ke Daftar Event
            </Link>

            <section className="detail-event-container">

                {/* BAGIAN UTAMA */}
                <div className="detail-event-main">

                    {/* INFORMASI EVENT */}
                    <div className="detail-event-content">

                        <div className="detail-event-image">
                            <img
                                src={getGambarEvent(event.gambar)}
                                alt={event.nama_event}
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src =
                                        "/images/event-default.png";
                                }}
                            />
                        </div>

                        <div className="detail-event-title">

                            <span className="detail-event-category">
                                {event.kategori || "Umum"}
                            </span>

                            <h1>{event.nama_event}</h1>

                            <div className="detail-event-info">

                                <div>
                                    <CalendarDays size={19} />
                                    <span>
                                        {formatTanggal(event.tanggal_event)}
                                    </span>
                                </div>

                                <div>
                                    <MapPin size={19} />
                                    <span>
                                        {event.lokasi || "Lokasi belum ditentukan"}
                                    </span>
                                </div>

                            </div>

                            {/* PROGRES DANA */}
                            <div className="detail-event-progress">

                                <div className="event-progress-info">
                                    <strong>
                                        {formatRupiah(terkumpul)}
                                    </strong>

                                    <span>
                                        Target {formatRupiah(target)}
                                    </span>
                                </div>

                                <div className="event-progress-track">
                                    <div
                                        className="event-progress-fill"
                                        style={{
                                            width: `${progress}%`,
                                        }}
                                    />
                                </div>

                                <small>
                                    {progress.toFixed(0)}% dana telah  {progress.toFixed(2).replace(".", ",")}% dana telah terkumpulterkumpul
                                </small>

                            </div>

                        </div>
                    </div>

                    {/* KARTU DONASI */}
                    <aside className="detail-event-donation">

                        <div className="donation-heading">
                            <div className="donation-icon">
                                <Heart size={22} />
                            </div>

                            <div>
                                <h2>Yuk, ikut berdonasi!</h2>
                                <p>
                                    Setiap donasi membawa manfaat.
                                </p>
                            </div>
                        </div>

                        <div className="donation-input-group">

                            <label>Pilih nominal donasi</label>

                            <div className="donation-nominal-options">
                                {PILIHAN_NOMINAL.map((nilai) => (
                                    <button
                                        key={nilai}
                                        type="button"
                                        className={
                                            nominalDipilih === nilai
                                                ? "donation-nominal active"
                                                : "donation-nominal"
                                        }
                                        onClick={() => pilihNominal(nilai)}
                                    >
                                        {formatRupiah(nilai)}
                                    </button>
                                ))}
                            </div>

                            <label htmlFor="nominalDonasi">
                                Atau masukkan nominal lainnya
                            </label>

                            <div className="donation-input-wrapper">
                                <span>Rp</span>

                                <input
                                    id="nominalDonasi"
                                    type="number"
                                    min="1000"
                                    step="1000"
                                    placeholder="Masukkan nominal"
                                    value={nominal}
                                    onChange={(e) => {
                                        setNominal(e.target.value);
                                        setNominalDipilih(null);
                                        setPaymentError("");
                                    }}
                                />
                            </div>

                        </div>

                        <div className="donation-summary">
                            <span>Total donasi</span>

                            <strong>
                                {formatRupiah(nominal)}
                            </strong>
                        </div>

                        {paymentError && (
                            <p className="detail-event-payment-error">
                                {paymentError}
                            </p>
                        )}

                        <button
                            type="button"
                            className="donation-submit"
                            onClick={mulaiDonasi}
                            disabled={isPaying}
                        >
                            {isPaying
                                ? "Menyiapkan pembayaran..."
                                : "Donasi Sekarang"}

                            {!isPaying && <ArrowRight size={18} />}
                        </button>

                        <div className="donation-security">
                            <ShieldCheck size={17} />
                            <span>
                                Pembayaran diproses melalui Midtrans.
                            </span>
                        </div>

                    </aside>

                </div>

                {/* DESKRIPSI EVENT */}
                <div className="detail-event-description">

                    <h2>Deskripsi Kegiatan</h2>

                    <div className="detail-event-description-text">
                        <p>
                            {event.deskripsi ||
                                "Belum ada deskripsi kegiatan."}
                        </p>
                    </div>

                </div>

            </section>

            {/* =================================
                MODAL PEMBAYARAN ZAKATARA
            ================================= */}
            {showPaymentModal && (
                <div
                    className="zakatara-payment-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setShowPaymentModal(false);
                        }
                    }}
                >
                    <div className="zakatara-payment-modal">

                        <button
                            type="button"
                            className="zakatara-payment-close"
                            onClick={() => setShowPaymentModal(false)}
                            aria-label="Tutup modal"
                        >
                            <X size={22} />
                        </button>

                        <div className="zakatara-payment-header">

                            <img
                                src={zakataraLogo}
                                alt="Logo ZAKATARA"
                            />

                            <div>
                                <h2>ZAKATARA</h2>
                                <p>Pembayaran Donasi</p>
                            </div>

                        </div>

                        <div className="zakatara-payment-content">

                            <div className="zakatara-payment-icon">
                                <Heart size={28} />
                            </div>

                            <h3>Konfirmasi Donasi</h3>

                            <p>
                                Terima kasih telah ikut membantu melalui
                                program donasi ZAKATARA.
                            </p>

                            <div className="zakatara-payment-detail">

                                <span>Nama Program</span>

                                <strong>
                                    {event.nama_event}
                                </strong>

                                <span>Nominal Donasi</span>

                                <strong className="zakatara-payment-nominal">
                                    {formatRupiah(nominal)}
                                </strong>

                            </div>

                            <button
                                type="button"
                                className="zakatara-payment-button"
                                onClick={lanjutKeMidtrans}
                            >
                                Pilih Metode Pembayaran
                                <ArrowRight size={18} />
                            </button>

                            <div className="zakatara-payment-secure">
                                <ShieldCheck size={17} />

                                <span>
                                    Pembayaran aman melalui Midtrans
                                </span>
                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default DetailEvent;
