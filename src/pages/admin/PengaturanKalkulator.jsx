import { useState } from "react";

const pengaturanAwal = {
    fitrah: {
        nama: "Zakat Fitrah",
        keterangan: "Pengaturan zakat fitrah berdasarkan jumlah jiwa dan ketentuan zakat fitrah yang berlaku.",
        satuan: "kg beras per jiwa",
        jumlah: "2.5",
        nominal: "",
        catatan: "Sesuaikan nominal dengan ketentuan resmi yang berlaku di wilayah pengelolaan zakat.",
    },
    penghasilan: {
        nama: "Zakat Penghasilan",
        keterangan: "Pengaturan perhitungan zakat dari penghasilan atau pendapatan.",
        satuan: "Persentase zakat (%)",
        jumlah: "2.5",
        nominal: "",
        catatan: "Nisab mengacu pada nilai setara 85 gram emas. Perhatikan ketentuan perhitungan yang digunakan.",
    },
    maal: {
        nama: "Zakat Harta (Maal)",
        keterangan: "Pengaturan perhitungan zakat atas harta yang memenuhi ketentuan nisab dan haul.",
        satuan: "Persentase zakat (%)",
        jumlah: "2.5",
        nominal: "",
        catatan: "Nisab umumnya mengacu pada nilai setara 85 gram emas. Ketentuan haul berlaku untuk jenis harta yang mensyaratkannya.",
    },
};

export default function PengaturanKalkulator() {
    const [kategoriAktif, setKategoriAktif] = useState("fitrah");
    const [pengaturan, setPengaturan] = useState(pengaturanAwal);
    const [pesan, setPesan] = useState("");

    const data = pengaturan[kategoriAktif];

    const handleChange = (field, value) => {
        setPengaturan((prev) => ({
            ...prev,
            [kategoriAktif]: {
                ...prev[kategoriAktif],
                [field]: value,
            },
        }));

        setPesan("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Penyimpanan sementara pada browser.
        // Integrasi database akan dilakukan melalui backend.
        localStorage.setItem(
            "pengaturanKalkulatorZakat",
            JSON.stringify(pengaturan)
        );

        setPesan("Pengaturan berhasil disimpan pada browser.");
    };

    return (
        <div className="kalkulator-admin-page">
            <div className="kalkulator-admin-header">
                <div>
                    <h1>Pengaturan Kalkulator Zakat</h1>
                    <p>
                        Kelola ketentuan perhitungan zakat yang digunakan
                        pada kalkulator zakat ZAKATARA.
                    </p>
                </div>
            </div>

            <div className="kalkulator-info">
                <div className="kalkulator-info-icon">i</div>
                <p>
                    Pengaturan ini digunakan sebagai acuan perhitungan
                    zakat. Pastikan nilai dan ketentuan yang dimasukkan
                    telah disesuaikan dengan kebijakan pengelolaan zakat.
                </p>
            </div>

            <div className="kalkulator-category-list">
                {Object.entries(pengaturan).map(([key, item]) => (
                    <button
                        key={key}
                        type="button"
                        className={`kalkulator-category-button ${
                            kategoriAktif === key ? "active" : ""
                        }`}
                        onClick={() => {
                            setKategoriAktif(key);
                            setPesan("");
                        }}
                    >
                        <span className="kalkulator-category-icon">
                            {key === "fitrah"
                                ? ""
                                : key === "penghasilan"
                                ? ""
                                : ""}
                        </span>

                        <span>{item.nama}</span>

                        <span className="kalkulator-category-arrow">
                            ›
                        </span>
                    </button>
                ))}
            </div>

            <form
                className="kalkulator-setting-card"
                onSubmit={handleSubmit}
            >
                <div className="kalkulator-setting-heading">
                    <div>
                        <h2>{data.nama}</h2>
                        <p>{data.keterangan}</p>
                    </div>

                    <span className="kalkulator-setting-status">
                        Pengaturan
                    </span>
                </div>

                <div className="kalkulator-form-content">
                    {kategoriAktif === "fitrah" && (
                        <>
                            <div className="kalkulator-form-group">
                                <label htmlFor="jumlah-fitrah">
                                    Jumlah beras per jiwa
                                </label>
                                <div className="kalkulator-input-unit">
                                    <input
                                        id="jumlah-fitrah"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={data.jumlah}
                                        onChange={(e) =>
                                            handleChange(
                                                "jumlah",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    <span>kg</span>
                                </div>
                            </div>

                            <div className="kalkulator-form-group">
                                <label htmlFor="nominal-fitrah">
                                    Nominal zakat fitrah per jiwa
                                </label>
                                <div className="kalkulator-input-unit">
                                    <span>Rp</span>
                                    <input
                                        id="nominal-fitrah"
                                        type="number"
                                        min="0"
                                        value={data.nominal}
                                        onChange={(e) =>
                                            handleChange(
                                                "nominal",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Masukkan nominal rupiah"
                                        required
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {kategoriAktif === "penghasilan" && (
                        <>
                            <div className="kalkulator-form-group">
                                <label htmlFor="persentase-penghasilan">
                                    Persentase zakat
                                </label>
                                <div className="kalkulator-input-unit">
                                    <input
                                        id="persentase-penghasilan"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.01"
                                        value={data.jumlah}
                                        onChange={(e) =>
                                            handleChange(
                                                "jumlah",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    <span>%</span>
                                </div>
                            </div>

                            <div className="kalkulator-form-group">
                                <label htmlFor="nisab-penghasilan">
                                    Nilai nisab tahunan (Rp)
                                </label>
                                <input
                                    id="nisab-penghasilan"
                                    type="number"
                                    min="0"
                                    value={data.nominal}
                                    onChange={(e) =>
                                        handleChange(
                                            "nominal",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Masukkan nilai nisab"
                                    required
                                />
                            </div>
                        </>
                    )}

                    {kategoriAktif === "maal" && (
                        <>
                            <div className="kalkulator-form-group">
                                <label htmlFor="persentase-maal">
                                    Persentase zakat
                                </label>
                                <div className="kalkulator-input-unit">
                                    <input
                                        id="persentase-maal"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.01"
                                        value={data.jumlah}
                                        onChange={(e) =>
                                            handleChange(
                                                "jumlah",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    <span>%</span>
                                </div>
                            </div>

                            <div className="kalkulator-form-group">
                                <label htmlFor="nisab-maal">
                                    Nilai nisab (Rp)
                                </label>
                                <input
                                    id="nisab-maal"
                                    type="number"
                                    min="0"
                                    value={data.nominal}
                                    onChange={(e) =>
                                        handleChange(
                                            "nominal",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Masukkan nilai nisab"
                                    required
                                />
                            </div>
                        </>
                    )}

                    <div className="kalkulator-note">
                        <strong>Catatan ketentuan</strong>
                        <p>{data.catatan}</p>
                    </div>
                </div>

                {pesan && (
                    <div className="kalkulator-success-message">
                        {pesan}
                    </div>
                )}

                <div className="kalkulator-form-actions">
                    <button
                        type="submit"
                        className="kalkulator-save-button"
                    >
                        Simpan Pengaturan
                    </button>
                </div>
            </form>
        </div>
    );
}
