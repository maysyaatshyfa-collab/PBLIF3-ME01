import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function RekapDana() {
    const [rekap, setRekap] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // ==================================================
    // AMBIL DATA REKAP DANA
    // ==================================================

    useEffect(() => {
        const ambilRekapDana = async () => {
            try {
                setLoading(true);
                setError("");

                const API_URL = import.meta.env.VITE_API_URL;

                if (!API_URL) {
                    throw new Error(
                        "VITE_API_URL belum dikonfigurasi."
                    );
                }

                const response = await fetch(
                    `${API_URL.replace(/\/$/, "")}/api/admin/rekap-dana`
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message ||
                        "Gagal mengambil data rekap dana."
                    );
                }

                setRekap(result);
            } catch (err) {
                console.error("Gagal mengambil rekap dana:", err);
                setError(
                    err.message || "Terjadi kesalahan saat mengambil data."
                );
            } finally {
                setLoading(false);
            }
        };

        ambilRekapDana();
    }, [refreshKey]);

    // ==================================================
    // FORMAT RUPIAH
    // ==================================================

    const formatRupiah = (angka) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(Number(angka) || 0);
    };

    // ==================================================
    // VALIDASI DATA EXPORT
    // ==================================================

    const dataSiapExport = () => {
        if (!rekap?.ringkasan) {
            alert("Data rekap dana belum tersedia.");
            return false;
        }

        return true;
    };

    // ==================================================
    // UNDUH LAPORAN EXCEL
    // ==================================================

    const unduhExcel = () => {
        if (!dataSiapExport()) return;

        const ringkasan = rekap.ringkasan;
        const pemasukan = rekap.pemasukan_per_jenis || [];

        const dataRingkasan = [
            ["LAPORAN REKAP DANA ZAKAT - ZAKATARA"],
            ["Tanggal Unduh", new Date().toLocaleDateString("id-ID")],
            [],
            ["Keterangan", "Jumlah"],
            ["Total Pemasukan", Number(ringkasan.total_pemasukan) || 0],
            ["Total Penyaluran", Number(ringkasan.total_penyaluran) || 0],
            ["Sisa Dana", Number(ringkasan.sisa_dana) || 0],
            [
                "Jumlah Transaksi Berhasil",
                Number(ringkasan.jumlah_transaksi) || 0,
            ],
            [
                "Jumlah Penyaluran",
                Number(ringkasan.jumlah_penyaluran) || 0,
            ],
            [
                "Jumlah Penerima Bantuan",
                Number(ringkasan.jumlah_penerima) || 0,
            ],
        ];

        const dataPemasukan = [
            ["RINCIAN PEMASUKAN DANA ZAKAT"],
            [],
            ["No.", "Jenis Dana", "Total Pemasukan"],
            ...pemasukan.map((item, index) => [
                index + 1,
                item.jenis_dana,
                Number(item.total) || 0,
            ]),
        ];

        const workbook = XLSX.utils.book_new();

        const sheetRingkasan = XLSX.utils.aoa_to_sheet(dataRingkasan);
        sheetRingkasan["!cols"] = [
            { wch: 32 },
            { wch: 25 },
        ];

        const sheetPemasukan = XLSX.utils.aoa_to_sheet(dataPemasukan);
        sheetPemasukan["!cols"] = [
            { wch: 10 },
            { wch: 25 },
            { wch: 25 },
        ];

        XLSX.utils.book_append_sheet(
            workbook,
            sheetRingkasan,
            "Ringkasan Dana"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            sheetPemasukan,
            "Rincian Pemasukan"
        );

        XLSX.writeFile(
            workbook,
            `Laporan_Rekap_Dana_ZAKATARA_${Date.now()}.xlsx`
        );
    };

    // ==================================================
    // UNDUH LAPORAN PDF
    // ==================================================

    const unduhPDF = () => {
        if (!dataSiapExport()) return;

        const ringkasan = rekap.ringkasan;
        const pemasukan = rekap.pemasukan_per_jenis || [];

        const doc = new jsPDF();

        const tanggalUnduh = new Date().toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        });

        // Judul laporan
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("LAPORAN REKAP DANA ZAKAT", 14, 20);

        doc.setFontSize(11);
        doc.setFont("helvetica", "normal");
        doc.text("ZAKATARA", 14, 28);

        doc.setFontSize(9);
        doc.text(`Tanggal Unduh: ${tanggalUnduh}`, 14, 36);

        // Ringkasan dana
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Ringkasan Dana", 14, 47);

        autoTable(doc, {
            startY: 52,
            head: [["Keterangan", "Jumlah"]],
            body: [
                [
                    "Total Pemasukan",
                    formatRupiah(ringkasan.total_pemasukan),
                ],
                [
                    "Total Penyaluran",
                    formatRupiah(ringkasan.total_penyaluran),
                ],
                [
                    "Sisa Dana",
                    formatRupiah(ringkasan.sisa_dana),
                ],
                [
                    "Transaksi Berhasil",
                    String(ringkasan.jumlah_transaksi || 0),
                ],
                [
                    "Jumlah Penyaluran",
                    String(ringkasan.jumlah_penyaluran || 0),
                ],
                [
                    "Penerima Bantuan",
                    String(ringkasan.jumlah_penerima || 0),
                ],
            ],
            theme: "grid",
            headStyles: {
                fillColor: [247, 148, 29],
                textColor: [255, 255, 255],
            },
            styles: {
                fontSize: 9,
                cellPadding: 3,
            },
        });

        // Rincian pemasukan
        const posisiTabel = doc.lastAutoTable.finalY + 12;

        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Rincian Pemasukan Dana", 14, posisiTabel);

        autoTable(doc, {
            startY: posisiTabel + 5,
            head: [["No.", "Jenis Dana", "Total Pemasukan"]],
            body:
                pemasukan.length > 0
                    ? pemasukan.map((item, index) => [
                          index + 1,
                          item.jenis_dana,
                          formatRupiah(item.total),
                      ])
                    : [["-", "Belum ada pemasukan", formatRupiah(0)]],
            theme: "grid",
            headStyles: {
                fillColor: [247, 148, 29],
                textColor: [255, 255, 255],
            },
            styles: {
                fontSize: 9,
                cellPadding: 3,
            },
        });

        // Footer setiap halaman
        const jumlahHalaman = doc.internal.getNumberOfPages();

        for (let i = 1; i <= jumlahHalaman; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setFont("helvetica", "normal");

            doc.text(
                `ZAKATARA - Laporan Rekap Dana | Halaman ${i} dari ${jumlahHalaman}`,
                14,
                doc.internal.pageSize.height - 10
            );
        }

        doc.save(
            `Laporan_Rekap_Dana_ZAKATARA_${Date.now()}.pdf`
        );
    };

    // ==================================================
    // TAMPILAN LOADING
    // ==================================================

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

    // ==================================================
    // TAMPILAN ERROR
    // ==================================================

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
                        onClick={() => setRefreshKey((prev) => prev + 1)}
                    >
                        Muat Ulang
                    </button>
                </div>
            </div>
        );
    }

    const ringkasan = rekap?.ringkasan || {};
    const pemasukan = rekap?.pemasukan_per_jenis || [];

    // ==================================================
    // TAMPILAN UTAMA
    // ==================================================

    return (
        <div className="admin-rekap">
            <div className="rekap-header">
                <h1>Rekap Dana</h1>
                <p>
                    Lihat ringkasan dan rekapitulasi dana zakat
                    yang tercatat dalam sistem.
                </p>
            </div>

            {/* TOMBOL UNDUH LAPORAN */}
            <div className="rekap-export">
                <button
                    type="button"
                    className="rekap-export-btn excel"
                    onClick={unduhExcel}
                >
                    <span>▤</span>
                    Unduh Excel
                </button>

                <button
                    type="button"
                    className="rekap-export-btn pdf"
                    onClick={unduhPDF}
                >
                    <span>▧</span>
                    Unduh PDF
                </button>
            </div>

            {/* RINGKASAN DANA */}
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

            {/* STATISTIK UTAMA */}
            <div className="rekap-statistik">
                <div className="rekap-stat-card">
                    <div className="rekap-stat-icon pemasukan">↙</div>

                    <div>
                        <p>Total Pemasukan</p>
                        <h2>
                            {formatRupiah(ringkasan.total_pemasukan)}
                        </h2>
                    </div>
                </div>

                <div className="rekap-stat-card">
                    <div className="rekap-stat-icon penyaluran">↗</div>

                    <div>
                        <p>Total Penyaluran</p>
                        <h2>
                            {formatRupiah(ringkasan.total_penyaluran)}
                        </h2>
                    </div>
                </div>

                <div className="rekap-stat-card">
                    <div className="rekap-stat-icon saldo">Rp</div>

                    <div>
                        <p>Sisa Dana</p>
                        <h2>
                            {formatRupiah(ringkasan.sisa_dana)}
                        </h2>
                    </div>
                </div>
            </div>

            {/* STATISTIK DETAIL */}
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

            {/* RINCIAN PEMASUKAN */}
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
