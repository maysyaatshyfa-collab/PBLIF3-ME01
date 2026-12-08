import { useEffect, useState } from "react";

function RekapDana() {
    const [rekap, setRekap] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const ambilRekapDana = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    "http://localhost:5000/api/admin/rekap-dana"
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Gagal mengambil data rekap dana."
                    );
                }

                setRekap(result);
            } catch (err) {
                console.error("Gagal mengambil rekap dana:", err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        ambilRekapDana();
    }, []);

    const formatRupiah = (angka) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(Number(angka) || 0);
    };

    if (loading) {
        return (
            <div className="admin-rekap">
                <div className="rekap-header">
                    <h1>Rekap Dana</h1>
                    <p>
                        Lihat ringkasan dan rekapitulasi dana zakat
                        yang tercatat dalam sistem.
                    </p>
                </div>

                <div className="rekap-loading">
                    Memuat data rekap dana...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-rekap">
                <div className="rekap-header">
                    <h1>Rekap Dana</h1>
                    <p>
                        Lihat ringkasan dan rekapitulasi dana zakat
                        yang tercatat dalam sistem.
                    </p>
                </div>

                <div className="rekap-error">
                    <h3>Gagal Memuat Data</h3>
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                    >
                        Muat Ulang
                    </button>
                </div>
            </div>
        );
    }

    const ringkasan = rekap?.ringkasan || {};
    const pemasukan = rekap?.pemasukan_per_jenis || [];

    return (
        <div className="admin-rekap">
            <div className="rekap-header">
                <h1>Rekap Dana</h1>
                <p>
                    Lihat ringkasan dan rekapitulasi dana zakat
                    yang tercatat dalam sistem.
                </p>
            </div>

            <div className="rekap-summary-card">
                <div className="rekap-summary-icon">Rp</div>
                <div>
                    <h3>Ringkasan Dana Zakat</h3>
                    <p>
                        Informasi total pemasukan, penyaluran,
                        dan sisa dana zakat.
                    </p>
                </div>
            </div>

            <div className="rekap-statistik">
                <div className="rekap-stat-card">
                    <div className="rekap-stat-icon pemasukan">↙</div>
                    <div>
                        <p>Total Pemasukan</p>
                        <h2>{formatRupiah(ringkasan.total_pemasukan)}</h2>
                    </div>
                </div>

                <div className="rekap-stat-card">
                    <div className="rekap-stat-icon penyaluran">↗</div>
                    <div>
                        <p>Total Penyaluran</p>
                        <h2>{formatRupiah(ringkasan.total_penyaluran)}</h2>
                    </div>
                </div>

                <div className="rekap-stat-card">
                    <div className="rekap-stat-icon saldo">Rp</div>
                    <div>
                        <p>Sisa Dana</p>
                        <h2>{formatRupiah(ringkasan.sisa_dana)}</h2>
                    </div>
                </div>
            </div>

            <div className="rekap-statistik rekap-statistik-detail">
                <div className="rekap-detail-card">
                    <p>Transaksi Berhasil</p>
                    <h2>{ringkasan.jumlah_transaksi || 0}</h2>
                </div>

                <div className="rekap-detail-card">
                    <p>Jumlah Penyaluran</p>
                    <h2>{ringkasan.jumlah_penyaluran || 0}</h2>
                </div>

                <div className="rekap-detail-card">
                    <p>Penerima Bantuan</p>
                    <h2>{ringkasan.jumlah_penerima || 0}</h2>
                </div>
            </div>

            <div className="rekap-content-card">
                <div className="rekap-content-header">
                    <div>
                        <h2>Rincian Pemasukan Dana</h2>
                        <p>
                            Rincian pemasukan berdasarkan jenis zakat
                            yang berhasil dibayarkan.
                        </p>
                    </div>
                </div>

                {pemasukan.length > 0 ? (
                    <div className="rekap-table-wrapper">
                        <table className="rekap-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>Jenis Dana</th>
                                    <th>Total Pemasukan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pemasukan.map((item, index) => (
                                    <tr key={item.jenis_dana}>
                                        <td>{index + 1}</td>
                                        <td>{item.jenis_dana}</td>
                                        <td>
                                            {formatRupiah(item.total)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="rekap-empty">
                        <div className="rekap-empty-icon">▤</div>
                        <h3>Belum Ada Pemasukan</h3>
                        <p>
                            Belum ada transaksi zakat yang berhasil
                            dibayarkan.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default RekapDana;
