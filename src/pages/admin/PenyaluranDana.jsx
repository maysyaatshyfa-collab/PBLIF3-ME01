import { useEffect, useMemo, useState } from "react";
const API_URL = import.meta.env.VITE_API_URL;
function PenyaluranDana() {
    const [penerima, setPenerima] = useState([]);
    const [penyaluran, setPenyaluran] = useState([]);

    const [penerimaTerpilih, setPenerimaTerpilih] = useState([]);
    const [pencarian, setPencarian] = useState("");

    const [modeNominal, setModeNominal] = useState("sama");
    const [nominalSama, setNominalSama] = useState("");
    const [nominalBerbeda, setNominalBerbeda] = useState({});

    const [keterangan, setKeterangan] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [pesan, setPesan] = useState("");
    const [error, setError] = useState("");

    const formatRupiah = (angka) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(Number(angka) || 0);
    };

    const formatTanggal = (tanggal) => {
        if (!tanggal) return "-";

        return new Date(tanggal).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        });
    };

    const ambilData = async () => {
        setLoading(true);
        setError("");

        try {
            const [resPenerima, resPenyaluran] = await Promise.all([
                fetch(`${API_URL}/api/penerima`),
                fetch(`${API_URL}/api/admin/penyaluran`),
            ]);

            const dataPenerima = await resPenerima.json();
            const dataPenyaluran = await resPenyaluran.json();

            if (!resPenerima.ok) {
                throw new Error(dataPenerima.message || "Gagal mengambil data penerima.");
            }

            if (!resPenyaluran.ok) {
                throw new Error(dataPenyaluran.message || "Gagal mengambil riwayat penyaluran.");
            }

            setPenerima(dataPenerima.penerima || []);
            setPenyaluran(dataPenyaluran.penyaluran || []);
        } catch (err) {
            setError(err.message || "Terjadi kesalahan saat mengambil data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        ambilData();
    }, []);

    const penerimaTampil = useMemo(() => {
        const kataKunci = pencarian.toLowerCase().trim();

        return penerima.filter((item) =>
            item.nama_lengkap?.toLowerCase().includes(kataKunci) ||
            item.nik?.toLowerCase().includes(kataKunci)
        );
    }, [penerima, pencarian]);

    const semuaTerpilih =
        penerimaTampil.length > 0 &&
        penerimaTampil.every((item) =>
            penerimaTerpilih.includes(item.nik)
        );

    const pilihSemua = () => {
        if (semuaTerpilih) {
            const nikTampil = penerimaTampil.map((item) => item.nik);

            setPenerimaTerpilih((sebelumnya) =>
                sebelumnya.filter((nik) => !nikTampil.includes(nik))
            );
        } else {
            setPenerimaTerpilih((sebelumnya) => [
                ...new Set([
                    ...sebelumnya,
                    ...penerimaTampil.map((item) => item.nik),
                ]),
            ]);
        }
    };

    const pilihSatu = (nik) => {
        setPenerimaTerpilih((sebelumnya) =>
            sebelumnya.includes(nik)
                ? sebelumnya.filter((item) => item !== nik)
                : [...sebelumnya, nik]
        );
    };

    const totalDana = useMemo(() => {
        return penerimaTerpilih.reduce((total, nik) => {
            const nominal =
                modeNominal === "sama"
                    ? Number(nominalSama)
                    : Number(nominalBerbeda[nik]);

            return total + (Number.isFinite(nominal) && nominal > 0 ? nominal : 0);
        }, 0);
    }, [penerimaTerpilih, modeNominal, nominalSama, nominalBerbeda]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setPesan("");
        setError("");

        const akun = JSON.parse(sessionStorage.getItem("akun") || "{}");
        const idAdmin = akun.id;

        if (!idAdmin) {
            setError("Data admin tidak ditemukan. Silakan login kembali.");
            return;
        }

        if (penerimaTerpilih.length === 0) {
            setError("Pilih minimal satu penerima.");
            return;
        }

        const dataPenerima = penerimaTerpilih.map((nik) => {
            const nominal =
                modeNominal === "sama"
                    ? Number(nominalSama)
                    : Number(nominalBerbeda[nik]);

            return {
                nik_penerima: nik,
                nominal_bantuan: nominal,
            };
        });

        const nominalTidakValid = dataPenerima.some(
            (item) =>
                !Number.isFinite(item.nominal_bantuan) ||
                item.nominal_bantuan <= 0
        );

        if (nominalTidakValid) {
            setError("Pastikan nominal bantuan setiap penerima sudah diisi dengan benar.");
            return;
        }

        const konfirmasi = window.confirm(
            `Anda akan menyalurkan dana kepada ${dataPenerima.length} penerima dengan total ${formatRupiah(totalDana)}. Lanjutkan?`
        );

        if (!konfirmasi) return;

        setSaving(true);

        try {
            const response = await fetch(
                `${API_URL}/api/admin/penyaluran/massal`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        penerima: dataPenerima,
                        keterangan_bantuan: keterangan,
                        id_admin: idAdmin,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Gagal menyimpan penyaluran.");
            }

            setPesan(
                `${result.message} (${result.jumlah_penerima} penerima, total ${formatRupiah(result.total_dana)}).`
            );

            setPenerimaTerpilih([]);
            setNominalSama("");
            setNominalBerbeda({});
            setKeterangan("");

            await ambilData();
        } catch (err) {
            setError(err.message || "Terjadi kesalahan saat menyimpan penyaluran.");
        } finally {
            setSaving(false);
        }
    };

    const totalRiwayat = penyaluran.reduce(
        (total, item) => total + Number(item.nominal_bantuan || 0),
        0
    );

    return (
        <div className="admin-penyaluran">
            <div className="penyaluran-header">
                <h1>Penyaluran Dana</h1>
                <p>Kelola dan pantau penyaluran dana zakat kepada penerima.</p>
            </div>

            <div className="penyaluran-info-card">
                <div className="penyaluran-icon">Rp</div>
                <div>
                    <h3>Total Dana Disalurkan</h3>
                    <h2>{formatRupiah(totalRiwayat)}</h2>
                    <p>{penyaluran.length} catatan penyaluran tercatat</p>
                </div>
            </div>

            <form className="penyaluran-content-card" onSubmit={handleSubmit}>
                <div className="penyaluran-content-header">
                    <div>
                        <h2>Form Penyaluran Dana</h2>
                        <p>Pilih penerima dan tentukan nominal bantuan yang akan disalurkan.</p>
                    </div>
                </div>

                <div className="penyaluran-pilih-header">
                    <div>
                        <strong>Pilih Penerima</strong>
                        <p>{penerimaTerpilih.length} penerima dipilih</p>
                    </div>

                    <div className="penyaluran-search">
                        <input
                            type="text"
                            placeholder="Cari nama atau NIK..."
                            value={pencarian}
                            onChange={(e) => setPencarian(e.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="penyaluran-empty">Memuat daftar penerima...</div>
                ) : penerima.length === 0 ? (
                    <div className="penyaluran-empty">
                        Belum ada penerima yang terverifikasi.
                    </div>
                ) : (
                    <div className="penyaluran-table-wrapper">
                        <table className="penyaluran-table">
                            <thead>
                                <tr>
                                    <th>
                                        <input
                                            type="checkbox"
                                            checked={semuaTerpilih}
                                            onChange={pilihSemua}
                                            aria-label="Pilih semua penerima yang ditampilkan"
                                        />
                                    </th>
                                    <th>No.</th>
                                    <th>Nama Penerima</th>
                                    <th>NIK</th>
                                    <th>Golongan Mustahik</th>
                                </tr>
                            </thead>
                            <tbody>
                                {penerimaTampil.map((item, index) => (
                                    <tr key={item.nik}>
                                        <td>
                                            <input
                                                type="checkbox"
                                                checked={penerimaTerpilih.includes(item.nik)}
                                                onChange={() => pilihSatu(item.nik)}
                                                aria-label={`Pilih ${item.nama_lengkap}`}
                                            />
                                        </td>
                                        <td>{index + 1}</td>
                                        <td>{item.nama_lengkap}</td>
                                        <td>{item.nik}</td>
                                        <td>{item.golongan_mustahik || "-"}</td>
                                    </tr>
                                ))}

                                {penerimaTampil.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="penyaluran-no-data">
                                            Penerima tidak ditemukan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="penyaluran-mode">
                    <strong>Pengaturan Nominal Bantuan</strong>

                    <div className="penyaluran-mode-options">
                        <label>
                            <input
                                type="radio"
                                name="modeNominal"
                                value="sama"
                                checked={modeNominal === "sama"}
                                onChange={() => setModeNominal("sama")}
                            />
                            Nominal sama untuk semua penerima
                        </label>

                        <label>
                            <input
                                type="radio"
                                name="modeNominal"
                                value="berbeda"
                                checked={modeNominal === "berbeda"}
                                onChange={() => setModeNominal("berbeda")}
                            />
                            Nominal berbeda untuk setiap penerima
                        </label>
                    </div>

                    {modeNominal === "sama" ? (
                        <div className="penyaluran-form-group">
                            <label htmlFor="nominalSama">Nominal per Penerima (Rp)</label>
                            <input
                                id="nominalSama"
                                type="number"
                                min="1"
                                step="1"
                                placeholder="Masukkan nominal bantuan"
                                value={nominalSama}
                                onChange={(e) => setNominalSama(e.target.value)}
                                required={penerimaTerpilih.length > 0}
                            />
                        </div>
                    ) : (
                        <div className="penyaluran-nominal-list">
                            {penerimaTerpilih.length === 0 ? (
                                <p>Pilih penerima terlebih dahulu untuk mengatur nominal.</p>
                            ) : (
                                penerimaTerpilih.map((nik) => {
                                    const item = penerima.find(
                                        (data) => data.nik === nik
                                    );

                                    return (
                                        <div
                                            className="penyaluran-nominal-item"
                                            key={nik}
                                        >
                                            <div>
                                                <strong>{item?.nama_lengkap || nik}</strong>
                                                <small>{nik}</small>
                                            </div>
                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                placeholder="Nominal (Rp)"
                                                value={nominalBerbeda[nik] || ""}
                                                onChange={(e) =>
                                                    setNominalBerbeda((sebelumnya) => ({
                                                        ...sebelumnya,
                                                        [nik]: e.target.value,
                                                    }))
                                                }
                                                required
                                            />
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>

                <div className="penyaluran-form-group">
                    <label htmlFor="keterangan">Keterangan Penyaluran</label>
                    <textarea
                        id="keterangan"
                        rows="3"
                        placeholder="Contoh: Penyaluran bantuan zakat periode Desember 2026."
                        value={keterangan}
                        onChange={(e) => setKeterangan(e.target.value)}
                    />
                </div>

                <div className="penyaluran-total">
                    <div>
                        <span>Jumlah Penerima</span>
                        <strong>{penerimaTerpilih.length} orang</strong>
                    </div>
                    <div>
                        <span>Total Dana Disalurkan</span>
                        <strong>{formatRupiah(totalDana)}</strong>
                    </div>
                </div>

                {pesan && (
                    <div className="penyaluran-alert success">{pesan}</div>
                )}

                {error && (
                    <div className="penyaluran-alert error">{error}</div>
                )}

                <button
                    type="submit"
                    className="penyaluran-submit"
                    disabled={
                        saving ||
                        loading ||
                        penerimaTerpilih.length === 0 ||
                        totalDana <= 0
                    }
                >
                    {saving ? "Menyimpan Penyaluran..." : "Konfirmasi Penyaluran"}
                </button>
            </form>

            <div className="penyaluran-content-card">
                <div className="penyaluran-content-header">
                    <div>
                        <h2>Riwayat Penyaluran Dana</h2>
                        <p>Daftar penyaluran dana zakat yang telah tercatat.</p>
                    </div>
                </div>

                {loading ? (
                    <div className="penyaluran-empty">Memuat riwayat penyaluran...</div>
                ) : penyaluran.length === 0 ? (
                    <div className="penyaluran-empty">
                        <div className="penyaluran-empty-icon">Rp</div>
                        <h3>Belum Ada Data Penyaluran</h3>
                        <p>Riwayat akan muncul setelah admin menyimpan penyaluran dana.</p>
                    </div>
                ) : (
                    <div className="penyaluran-table-wrapper">
                        <table className="penyaluran-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>Nama Penerima</th>
                                    <th>Golongan</th>
                                    <th>Nominal Bantuan</th>
                                    <th>Tanggal Penyaluran</th>
                                    <th>Keterangan</th>
                                    <th>Admin</th>
                                </tr>
                            </thead>
                            <tbody>
                                {penyaluran.map((item, index) => (
                                    <tr key={item.id_distribusi}>
                                        <td>{index + 1}</td>
                                        <td>
                                            <strong>{item.nama_lengkap}</strong>
                                            <small>{item.nik_penerima}</small>
                                        </td>
                                        <td>{item.golongan_mustahik || "-"}</td>
                                        <td>{formatRupiah(item.nominal_bantuan)}</td>
                                        <td>{formatTanggal(item.tanggal_penyaluran)}</td>
                                        <td>{item.keterangan_bantuan || "-"}</td>
                                        <td>{item.nama_admin || "-"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default PenyaluranDana;
