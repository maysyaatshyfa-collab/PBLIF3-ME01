import { Link, useLocation } from "react-router-dom";
import {
    CheckCircle2,
    ArrowLeft,
    BookOpenCheck,
} from "lucide-react";
import "../index.css";

function PembayaranBerhasil() {
    const location = useLocation();
    const transaksi = location.state;

    const formatRupiah = (nilai) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(Number(nilai || 0));
    };

    const formatTanggal = (tanggal) => {
        if (!tanggal) return "-";

        return new Date(tanggal).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    if (!transaksi) {
        return (
            <div className="payment-success-page">
                <div className="payment-success-empty">
                    <h2>Data transaksi tidak ditemukan</h2>
                    <Link to="/dashboardpemberi">
                        <ArrowLeft size={18} />
                        Kembali ke Beranda
                    </Link>
                </div>
            </div>
        );
    }

    // Mendeteksi jenis transaksi
    const jenisZakat =
        transaksi.jenisZakat ||
        transaksi.jenis_zakat ||
        (
            ["Zakat Penghasilan", "Zakat Maal", "Zakat Fitrah"].includes(
                transaksi.jenisDana || transaksi.jenis_dana
            )
                ? transaksi.jenisDana || transaksi.jenis_dana
                : null
        );

    const pembayaranZakat = Boolean(jenisZakat);

    const namaTransaksi = pembayaranZakat
        ? jenisZakat
        : transaksi.namaEvent || transaksi.nama_event || "Donasi Event";

    const nomorTransaksi =
        transaksi.orderId ||
        transaksi.order_id ||
        "-";

    const tanggalTransaksi =
        transaksi.tanggal ||
        transaksi.tanggalBayar ||
        transaksi.tanggal_bayar ||
        new Date();

    const metodePembayaran =
        transaksi.metodePembayaran ||
        transaksi.paymentType ||
        transaksi.payment_type ||
        "-";

    // NIAT ZAKAT BERDASARKAN JENIS ZAKAT
    const daftarNiat = {
        "Zakat Penghasilan": {
            arab: "نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ مَالِي فَرْضًا لِلَّهِ تَعَالَى",
            latin: "Nawaitu an ukhrija zakāta mālī fardhan lillāhi ta‘ālā.",
            arti: "Saya berniat mengeluarkan zakat harta saya sebagai kewajiban karena Allah Ta'ala.",
        },

        "Zakat Maal": {
            arab: "نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ مَالِي فَرْضًا لِلَّهِ تَعَالَى",
            latin: "Nawaitu an ukhrija zakāta mālī fardhan lillāhi ta‘ālā.",
            arti: "Saya berniat mengeluarkan zakat harta sebagai kewajiban karena Allah Ta'ala.",
        },

        "Zakat Fitrah": {
            arab: "نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ الْفِطْرِ عَنْ نَفْسِي فَرْضًا لِلَّهِ تَعَالَى",
            latin: "Nawaitu an ukhrija zakāatal-fiṭri ‘an nafsī fardhan lillāhi ta‘ālā.",
            arti: "Saya berniat mengeluarkan zakat fitrah untuk diri sendiri sebagai kewajiban karena Allah Ta'ala.",
        },
    };

    const niat = daftarNiat[jenisZakat];

    return (
        <div className="payment-success-page">
            <main className="payment-success-container">

                {/* JUDUL HALAMAN */}
                <div className="payment-success-heading">
                    <CheckCircle2 size={25} />

                    <h1>
                        {pembayaranZakat
                            ? "Pembayaran Zakat Berhasil!"
                            : "Donasi Berhasil!"}
                    </h1>

                    <p>
                        {pembayaranZakat
                            ? "Terima kasih, pembayaran zakat Anda telah berhasil diproses."
                            : "Terima kasih, donasi Anda telah berhasil diproses."}
                    </p>
                </div>

                 {/* NIAT ZAKAT */}
                {pembayaranZakat && niat && (
                    <section className="payment-success-niat">

                        <div className="payment-success-niat-heading">
                            <BookOpenCheck size={23} />
                            <h2>Niat Menunaikan Zakat</h2>
                        </div>

                        <p className="payment-success-niat-intro">
                            Sebagai panduan, berikut bacaan niat untuk
                            menunaikan {jenisZakat}.
                        </p>

                        <div className="payment-success-niat-arab">
                            {niat.arab}
                        </div>

                        <div className="payment-success-niat-content">
                            <span>Latin</span>
                            <p>{niat.latin}</p>
                        </div>

                        <div className="payment-success-niat-content">
                            <span>Artinya</span>
                            <p>{niat.arti}</p>
                        </div>

                        <div className="payment-success-niat-note">
                            <strong>Catatan:</strong> Niat pada dasarnya
                            dilakukan di dalam hati. Bacaan ini merupakan
                            panduan untuk membantu memahami niat ketika
                            menunaikan zakat.
                        </div>

                    </section>
                )}

                
                {/* DETAIL TRANSAKSI */}
                <section className="payment-success-card">

                    <h2>{namaTransaksi}</h2>

                    <div className="payment-success-details">

                        <div>
                            <span>Nomor Transaksi</span>
                            <strong>{nomorTransaksi}</strong>
                        </div>

                        <div>
                            <span>
                                {pembayaranZakat
                                    ? "Jenis Zakat"
                                    : "Nama Kegiatan"}
                            </span>
                            <strong>{namaTransaksi}</strong>
                        </div>

                        <div>
                            <span>Tanggal Pembayaran</span>
                            <strong>
                                {formatTanggal(tanggalTransaksi)}
                            </strong>
                        </div>

                        <div>
                            <span>Nominal</span>
                            <strong>
                                {formatRupiah(transaksi.nominal)}
                            </strong>
                        </div>

                        <div>
                            <span>Metode Pembayaran</span>
                            <strong>
                                {metodePembayaran.toUpperCase()}
                            </strong>
                        </div>

                        <div>
                            <span>Status</span>
                            <strong className="payment-success-status">
                                Berhasil
                            </strong>
                        </div>

                    </div>

                    <div className="payment-success-note">
                        <CheckCircle2 size={20} />

                        <p>
                            {pembayaranZakat
                                ? "Pembayaran zakat Anda telah tercatat dalam sistem ZAKATARA. Terima kasih telah menunaikan zakat melalui ZAKATARA."
                                : "Donasi Anda telah tercatat dalam sistem dan akan disalurkan sesuai kegiatan yang dipilih."}
                        </p>
                    </div>

                </section>


                {/* TOMBOL KEMBALI */}
                <div className="payment-success-footer-button">
                    <Link to="/dashboardpemberi">
                        <ArrowLeft size={18} />
                        Kembali ke Beranda
                    </Link>
                </div>

            </main>
        </div>
    );
}

export default PembayaranBerhasil;
