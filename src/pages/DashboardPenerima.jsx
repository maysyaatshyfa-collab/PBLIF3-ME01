import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    UserRound,
    ShieldCheck,
    Wallet,
    CalendarDays,
    CheckCircle2,
    HandCoins,
    FileText,
    ArrowRight,
    Camera,
    X,
    LoaderCircle,
} from "lucide-react";

import SidebarPenerima from "../components/SidebarPenerima";

const API_URL = import.meta.env.VITE_API_URL;

function bacaAkun() {
    const akunTersimpan = sessionStorage.getItem("akun");
    const role = sessionStorage.getItem("role");

    if (!akunTersimpan || role !== "penerima") {
        return null;
    }

    try {
        const akun = JSON.parse(akunTersimpan);

        return akun && typeof akun === "object" ? akun : null;
    } catch (error) {
        console.error("Gagal membaca data akun:", error);
        sessionStorage.removeItem("akun");
        sessionStorage.removeItem("role");
        return null;
    }
}

function formatRupiah(nominal) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(nominal) || 0);
}

function formatTanggal(tanggal) {
    if (!tanggal) return "Belum ada";

    const hasil = new Date(
        String(tanggal).replace(" ", "T")
    );

    if (Number.isNaN(hasil.getTime())) {
        return "Belum ada";
    }

    return hasil.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function DashboardPenerima() {
    const navigate = useNavigate();

    const [penerima] = useState(bacaAkun);

    const nikPenerima = String(
        penerima?.id || penerima?.nik || ""
    ).trim();

    const nikValid = /^\d{16}$/.test(nikPenerima);

    const [dashboard, setDashboard] = useState(null);
    const [memuat, setMemuat] = useState(
        Boolean(penerima && nikValid)
    );
    const [pesanError, setPesanError] = useState("");

    const [tundaFoto, setTundaFoto] = useState(false);

    useEffect(() => {
        if (!penerima) {
            navigate("/login", { replace: true });
        }
    }, [navigate, penerima]);

    useEffect(() => {
        if (!penerima || !nikValid) return;

        const controller = new AbortController();

        async function ambilDashboard() {
            try {
                const response = await fetch(
                    `${API_URL}/penerima/dashboard/${encodeURIComponent(nikPenerima)}`,
                    {
                        signal: controller.signal,
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message ||
                        "Gagal mengambil data dashboard."
                    );
                }

                setDashboard(result);
            } catch (error) {
                if (error.name === "AbortError") return;

                console.error(
                    "Gagal mengambil dashboard:",
                    error
                );

                setPesanError(
                    error.message ||
                    "Backend tidak dapat dihubungi. Pastikan server berjalan."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setMemuat(false);
                }
            }
        }

        ambilDashboard();

        return () => controller.abort();
    }, [penerima, nikValid, nikPenerima]);

    if (!penerima) {
        return (
            <div className="dashboard-loading">
                Mengarahkan ke halaman login...
            </div>
        );
    }

    const errorDashboard = !nikValid
        ? "NIK akun tidak ditemukan. Silakan login kembali."
        : pesanError;

    const dataPenerima = dashboard?.penerima || penerima;

    const nama =
        dataPenerima.nama_lengkap ||
        dataPenerima.nama ||
        dataPenerima.name ||
        "Penerima Zakat";

    const email = dataPenerima.email || "";

    const statistik = dashboard?.statistik;
    const bantuanTerakhir = dashboard?.bantuan_terakhir;
    const riwayatBantuan = dashboard?.riwayat_bantuan || [];

    const statusPengajuan =
        dataPenerima.status_pengajuan || "Belum tersedia";

    const statusDiterima = statusPengajuan === "Diterima";

    const belumAdaFoto = !dataPenerima.foto_profil;

    return (
        <div className="layout-penerima">
            <SidebarPenerima />

            <main className="konten-penerima">
                <div className="dashboard-isi">

                    {/* JUDUL DASHBOARD */}
                    <div className="judul-dashboard">
                        <h1>Dashboard Penerima</h1>
                        <p>
                            Informasi dan ringkasan bantuan zakat Anda.
                        </p>
                    </div>

                    {/* LOADING */}
                    {memuat && (
                        <div className="dashboard-loading-box">
                            <LoaderCircle
                                className="dashboard-loading-icon"
                                size={34}
                            />

                            <div>
                                <h3>Menyiapkan Dashboard</h3>
                                <p>
                                    Mohon tunggu sebentar, kami sedang
                                    menyiapkan informasi Anda.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ERROR */}
                    {!memuat && errorDashboard && (
                        <div className="pesan-dashboard pesan-dashboard-error">
                            {errorDashboard}
                        </div>
                    )}

                    {/* KONTEN DASHBOARD */}
                    {!memuat && !errorDashboard && (
                        <>
                            {/* KARTU SAMBUTAN */}
                            <section className="kartu-sambutan">
                                <div className="avatar-sambutan">
                                    <UserRound size={34} />
                                </div>

                                <div className="sambutan-teks">
                                    <h2>
                                        Selamat datang, {nama}
                                    </h2>

                                    <span className="status-verifikasi">
                                        <ShieldCheck size={12} />
                                        {statusDiterima
                                            ? "Penerima Zakat"
                                            : statusPengajuan}
                                    </span>

                                    <p>
                                        Semoga bantuan yang Anda terima
                                        dapat bermanfaat untuk kehidupan
                                        yang lebih baik.
                                    </p>

                                    {email && <p>{email}</p>}
                                </div>

                                <div
                                    className="hiasan-sambutan"
                                    aria-hidden="true"
                                >
                                    <span>☪</span>
                                    <span>✦</span>
                                    <span>♥</span>
                                </div>
                            </section>

                            {/* PEMBERITAHUAN FOTO PROFIL */}
                            {belumAdaFoto && !tundaFoto && (
                                <section className="notifikasi-foto-profil">
                                    <div className="notifikasi-foto-ikon">
                                        <Camera size={25} />
                                    </div>

                                    <div className="notifikasi-foto-konten">
                                        <h3>
                                            Lengkapi Foto Profil Anda
                                        </h3>

                                        <p>
                                            Yuk, tambahkan foto profil Anda
                                            agar admin lebih mudah mengenali
                                            Anda saat proses verifikasi data
                                            penerima bantuan.
                                        </p>

                                        <div className="notifikasi-foto-actions">
                                            <button
                                                type="button"
                                                className="btn-tambah-foto"
                                                onClick={() =>
                                                    navigate("/profilpenerima")
                                                }
                                            >
                                                Tambah Foto Sekarang
                                                <ArrowRight size={15} />
                                            </button>

                                            <button
                                                type="button"
                                                className="btn-tunda-foto"
                                                onClick={() =>
                                                    setTundaFoto(true)
                                                }
                                            >
                                                Nanti Saja
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="btn-tutup-notifikasi"
                                        onClick={() =>
                                            setTundaFoto(true)
                                        }
                                        aria-label="Tutup pemberitahuan"
                                    >
                                        <X size={18} />
                                    </button>
                                </section>
                            )}

                            {/* RINGKASAN BANTUAN */}
                            <section className="ringkasan-bantuan">
                                <article className="kartu-ringkasan">
                                    <div className="ikon-ringkasan ikon-oranye">
                                        <HandCoins size={19} />
                                    </div>

                                    <div>
                                        <span>
                                            Total Bantuan Diterima
                                        </span>

                                        <h3>
                                            {formatRupiah(
                                                statistik?.total_bantuan
                                            )}
                                        </h3>

                                        <p>
                                            {statistik?.jumlah_bantuan
                                                ? `${statistik.jumlah_bantuan} kali penyaluran`
                                                : "Belum ada data bantuan"}
                                        </p>
                                    </div>
                                </article>

                                <article className="kartu-ringkasan">
                                    <div className="ikon-ringkasan ikon-kuning">
                                        <CalendarDays size={19} />
                                    </div>

                                    <div>
                                        <span>Bantuan Terakhir</span>

                                        <h3>
                                            {bantuanTerakhir
                                                ? formatTanggal(
                                                    bantuanTerakhir.tanggal_penyaluran
                                                )
                                                : "Belum ada"}
                                        </h3>

                                        <p>
                                            {bantuanTerakhir
                                                ? formatRupiah(
                                                    bantuanTerakhir.nominal_bantuan
                                                )
                                                : "Informasi bantuan terbaru"}
                                        </p>
                                    </div>
                                </article>

                                <article className="kartu-ringkasan">
                                    <div className="ikon-ringkasan ikon-hijau">
                                        <CheckCircle2 size={19} />
                                    </div>

                                    <div>
                                        <span>Status Pengajuan</span>

                                        <h3>
                                            <span
                                                className={
                                                    statusDiterima
                                                        ? "status-menunggu status-diterima"
                                                        : "status-menunggu"
                                                }
                                            >
                                                {statusPengajuan}
                                            </span>
                                        </h3>

                                        <p>
                                            Status pengajuan Anda
                                        </p>
                                    </div>
                                </article>
                            </section>

                            {/* BAGIAN BAWAH */}
                            <section className="bagian-bawah-dashboard">
                                <article className="panel-bantuan-terakhir">
                                    <div className="panel-judul">
                                        <h3>Bantuan Terakhir</h3>
                                    </div>

                                    {bantuanTerakhir ? (
                                        <div className="bantuan-kosong">
                                            <div className="ikon-bantuan-kosong">
                                                <Wallet size={27} />
                                            </div>

                                            <div className="detail-bantuan">
                                                <strong>
                                                    {bantuanTerakhir.keterangan_bantuan ||
                                                        "Penyaluran bantuan zakat"}
                                                </strong>

                                                <p>
                                                    {formatRupiah(
                                                        bantuanTerakhir.nominal_bantuan
                                                    )}
                                                </p>

                                                <p>
                                                    Tanggal:{" "}
                                                    {formatTanggal(
                                                        bantuanTerakhir.tanggal_penyaluran
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bantuan-kosong">
                                            <div className="ikon-bantuan-kosong">
                                                <Wallet size={27} />
                                            </div>

                                            <div className="detail-bantuan">
                                                <strong>
                                                    Belum ada riwayat bantuan
                                                </strong>

                                                <p>
                                                    Riwayat bantuan akan
                                                    tampil di sini setelah
                                                    tersedia.
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        className="tombol-detail"
                                        onClick={() =>
                                            navigate("/pengajuan")
                                        }
                                    >
                                        Lihat Riwayat
                                    </button>
                                </article>

                                <article className="panel-riwayat">
                                    <div className="ikon-riwayat">
                                        <FileText size={30} />
                                    </div>

                                    <div className="riwayat-teks">
                                        <h3>
                                            Ingin melihat riwayat bantuan
                                            selengkapnya?
                                        </h3>

                                        <p>
                                            Cek status pengajuan dan informasi
                                            bantuan Anda melalui halaman
                                            riwayat.
                                        </p>

                                        <button
                                            type="button"
                                            className="tombol-riwayat"
                                            onClick={() =>
                                                navigate("/pengajuan")
                                            }
                                        >
                                            Lihat Riwayat Bantuan
                                            <ArrowRight size={16} />
                                        </button>
                                    </div>
                                </article>
                            </section>

                            {/* RIWAYAT BANTUAN */}
                            {riwayatBantuan.length > 0 && (
                                <section className="panel-bantuan-terakhir riwayat-lengkap">
                                    <div className="panel-judul">
                                        <h3>
                                            Riwayat Penyaluran Bantuan
                                        </h3>
                                    </div>

                                    <div className="tabel-riwayat-wrapper">
                                        <table className="tabel-riwayat">
                                            <thead>
                                                <tr>
                                                    <th>Tanggal</th>
                                                    <th>Keterangan</th>
                                                    <th>Nominal</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {riwayatBantuan.map((item) => (
                                                    <tr
                                                        key={item.id_distribusi}
                                                    >
                                                        <td>
                                                            {formatTanggal(
                                                                item.tanggal_penyaluran
                                                            )}
                                                        </td>

                                                        <td>
                                                            {item.keterangan_bantuan ||
                                                                "Penyaluran bantuan zakat"}
                                                        </td>

                                                        <td>
                                                            {formatRupiah(
                                                                item.nominal_bantuan
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            )}
                        </>
                    )}

                    {/* FOOTER */}
                    <footer className="footer-penerima">
                        ZAKATARA · Portal Penerima Zakat
                    </footer>

                </div>
            </main>
        </div>
    );
}

export default DashboardPenerima;
