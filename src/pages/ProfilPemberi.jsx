
import { useEffect, useState } from "react";
import {
    Eye,
    EyeOff,
    Pencil,
    UserRound,
    MapPin,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api";

const profilAwal = {
    id_pemberi: "",
    nama_lengkap: "",
    alamat_lengkap: "",
    email: "",
    no_hp: "",
    nik: "",
    npwp: "",
    password: "",
};

function ambilAkunSession() {
    try {
        return JSON.parse(sessionStorage.getItem("akun") || "null");
    } catch {
        return null;
    }
}

function ProfilPemberi() {
    const navigate = useNavigate();

    const [akun] = useState(ambilAkunSession);
    const dataAkun = akun?.akun || akun || {};

    const idPemberi =
        dataAkun.id_pemberi ||
        dataAkun.idPemberi ||
        "";

    const nikSession = String(dataAkun.nik || "").trim();

    const [profil, setProfil] = useState(profilAwal);
    const [profilAsli, setProfilAsli] = useState(profilAwal);

    const [memuat, setMemuat] = useState(true);
    const [modeEdit, setModeEdit] = useState(false);
    const [menyimpan, setMenyimpan] = useState(false);
    const [lihatNIK, setLihatNIK] = useState(false);
    const [tab, setTab] = useState("data");

    const [pesan, setPesan] = useState("");
    const [jenisPesan, setJenisPesan] = useState("info");

    // Periksa akun login
    useEffect(() => {
        if (
            !akun ||
            sessionStorage.getItem("role") !== "pemberi"
        ) {
            navigate("/login", { replace: true });
        }
    }, [akun, navigate]);

    // Mengambil profil dari database
    useEffect(() => {
        if (!akun || sessionStorage.getItem("role") !== "pemberi") {
            setMemuat(false);
            return;
        }

        const controller = new AbortController();

        async function ambilProfil() {
            try {
                setMemuat(true);
                setPesan("");

                // Gunakan NIK jika tersedia, jika tidak gunakan ID pemberi.
                const identitas = nikSession || idPemberi;

                if (!identitas) {
                    throw new Error(
                        "Identitas akun pemberi tidak ditemukan. Silakan login kembali."
                    );
                }

                const response = await fetch(
                    `${API_URL}/pemberi/dashboard/${encodeURIComponent(identitas)}`,
                    { signal: controller.signal }
                );

                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message || "Gagal mengambil data profil."
                    );
                }

                if (!hasil.pemberi) {
                    throw new Error("Data pemberi tidak ditemukan.");
                }

                const data = {
                    ...profilAwal,
                    ...hasil.pemberi,
                };

                setProfil(data);
                setProfilAsli(data);
            } catch (error) {
                if (error.name !== "AbortError") {
                    setPesan(error.message || "Gagal mengambil profil.");
                    setJenisPesan("error");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setMemuat(false);
                }
            }
        }

        ambilProfil();

        return () => controller.abort();
    }, [akun, nikSession, idPemberi]);

    // Mengubah input
    const ubahField = (e) => {
        const { name, value } = e.target;

        setProfil((sebelumnya) => ({
            ...sebelumnya,
            [name]: value,
        }));
    };

    // Mulai edit
    const mulaiEdit = () => {
        setProfilAsli({ ...profil });
        setModeEdit(true);
        setPesan("");
    };

    // Batalkan edit
    const batalEdit = () => {
        setProfil({ ...profilAsli });
        setModeEdit(false);
        setPesan("");
    };

    // Simpan profil
    const simpanProfil = async () => {
        if (menyimpan) return;

        const identitas = profil.nik || nikSession || idPemberi;

        if (!identitas) {
            setPesan("Identitas pemberi tidak ditemukan.");
            setJenisPesan("error");
            return;
        }

        setMenyimpan(true);
        setPesan("");

        try {
            const dataKirim = {
                nama_lengkap: profil.nama_lengkap,
                alamat_lengkap: profil.alamat_lengkap,
                email: profil.email,
                no_hp: profil.no_hp,
                nik: profil.nik,
                npwp: profil.npwp,
            };

            const response = await fetch(
                `${API_URL}/pemberi/profil/${encodeURIComponent(identitas)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(dataKirim),
                }
            );

            const hasil = await response.json();

            if (!response.ok) {
                throw new Error(
                    hasil.message || "Gagal menyimpan perubahan profil."
                );
            }

            const dataTerbaru = {
                ...profil,
                ...(hasil.pemberi || dataKirim),
            };

            setProfil(dataTerbaru);
            setProfilAsli(dataTerbaru);
            setModeEdit(false);

            setPesan(hasil.message || "Profil berhasil diperbarui.");
            setJenisPesan("info");
        } catch (error) {
            setPesan(error.message || "Gagal menyimpan profil.");
            setJenisPesan("error");
        } finally {
            setMenyimpan(false);
        }
    };

    const nilai = (value) => {
        return value === null || value === undefined || value === ""
            ? "-"
            : value;
    };

    const renderField = (label, field, tipe = "text") => (
        <div className="profil-field" key={field}>
            <label>{label}</label>

            {modeEdit ? (
                <input
                    type={tipe}
                    name={field}
                    value={profil[field] ?? ""}
                    onChange={ubahField}
                />
            ) : (
                <span>{nilai(profil[field])}</span>
            )}
        </div>
    );

    return (
        <div className="profil-pemberi-layout">
            <main className="profil-pemberi-main">

                <header className="profil-pemberi-header">
                    <div>
                        <h1>Profil Pemberi</h1>
                        <p>Kelola informasi data diri Anda.</p>
                    </div>

                    <div className="profil-pemberi-akun">
                        <div className="profil-pemberi-avatar kecil">
                            <UserRound size={22} />
                        </div>

                        <div>
                            <strong>
                                {profil.nama_lengkap ||
                                    dataAkun.nama_lengkap ||
                                    "Pemberi"}
                            </strong>
                            <span>Pemberi</span>
                        </div>
                    </div>
                </header>

                {pesan && (
                    <div
                        className={`profil-pemberi-pesan ${
                            jenisPesan === "error" ? "error" : ""
                        }`}
                        role="status"
                    >
                        {pesan}
                    </div>
                )}

                {memuat ? (
                    <div className="profil-pemberi-card">
                        Memuat profil pemberi...
                    </div>
                ) : (
                    <section className="profil-pemberi-grid">

                        {/* KARTU IDENTITAS */}
                        <article className="profil-pemberi-identitas">
                            <div className="profil-pemberi-avatar besar">
                                <UserRound size={54} />
                            </div>

                            <h2>{nilai(profil.nama_lengkap)}</h2>

                            <span className="profil-pemberi-status">
                                <span className="status-dot" />
                                Akun Pemberi
                            </span>

                            <div className="profil-pemberi-info-singkat">
                                <div className="profil-nik-label">
                                    NIK
                                </div>

                                <div className="profil-nik-value">
                                    <span>
                                        {lihatNIK
                                            ? nilai(profil.nik)
                                            : profil.nik
                                                ? `${"*".repeat(
                                                    Math.max(
                                                        0,
                                                        String(profil.nik).length - 4
                                                    )
                                                )}${String(profil.nik).slice(-4)}`
                                                : "-"}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setLihatNIK(!lihatNIK)
                                        }
                                        aria-label="Lihat atau samarkan NIK"
                                    >
                                        {lihatNIK
                                            ? <EyeOff size={16} />
                                            : <Eye size={16} />}
                                    </button>
                                </div>

                                <div className="profil-detail-mini">
                                    <span>Email</span>
                                    <strong>{nilai(profil.email)}</strong>
                                </div>

                                <div className="profil-detail-mini">
                                    <span>No. HP</span>
                                    <strong>{nilai(profil.no_hp)}</strong>
                                </div>
                            </div>
                        </article>

                        {/* DETAIL PROFIL */}
                        <article className="profil-pemberi-detail">
                            <div className="profil-pemberi-tabs">
                                <button
                                    type="button"
                                    className={tab === "data" ? "aktif" : ""}
                                    onClick={() => setTab("data")}
                                >
                                    Data Diri
                                </button>

                                <button
                                    type="button"
                                    className={tab === "alamat" ? "aktif" : ""}
                                    onClick={() => setTab("alamat")}
                                >
                                    Alamat
                                </button>
                            </div>

                            <div className="profil-pemberi-fields">
                                {tab === "data" ? (
                                    <>
                                        {renderField("NIK", "nik")}
                                        {renderField("Nama Lengkap", "nama_lengkap")}
                                        {renderField("Email", "email", "email")}
                                        {renderField("No. HP", "no_hp", "tel")}
                                        {renderField("NPWP", "npwp")}
                                    </>
                                ) : (
                                    <div className="profil-field">
                                        <label>
                                            <MapPin size={15} />
                                            Alamat Lengkap
                                        </label>

                                        {modeEdit ? (
                                            <textarea
                                                name="alamat_lengkap"
                                                value={profil.alamat_lengkap || ""}
                                                onChange={ubahField}
                                                rows={4}
                                            />
                                        ) : (
                                            <span>
                                                {nilai(profil.alamat_lengkap)}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="profil-pemberi-actions">
                                {modeEdit ? (
                                    <>
                                        <button
                                            type="button"
                                            className="btn-profil-batal"
                                            onClick={batalEdit}
                                            disabled={menyimpan}
                                        >
                                            Batal
                                        </button>

                                        <button
                                            type="button"
                                            className="btn-profil-ubah"
                                            onClick={simpanProfil}
                                            disabled={menyimpan}
                                        >
                                            {menyimpan ? "Menyimpan..." : "Simpan"}
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn-profil-ubah"
                                        onClick={mulaiEdit}
                                    >
                                        <Pencil size={15} />
                                        Ubah Data
                                    </button>
                                )}
                            </div>
                        </article>
                    </section>
                )}
            </main>
        </div>
    );
}

export default ProfilPemberi;
