import { useEffect, useRef, useState } from "react";
import {
    Eye,
    EyeOff,
    Pencil,
    UserRound,
    MapPin,
    Camera,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

const profilAwal = {
    id_pemberi: "",
    nama_lengkap: "",
    alamat_lengkap: "",
    email: "",
    no_hp: "",
    nik: "",
    npwp: "",
    foto_profil: "",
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
    const inputFotoRef = useRef(null);

    const [akun] = useState(ambilAkunSession);
    const dataAkun = akun?.akun || akun || {};

    // Identitas harus menggunakan ID pemberi.
    const idPemberi =
        dataAkun.id_pemberi ||
        dataAkun.idPemberi ||
        "";

    const [profil, setProfil] = useState(profilAwal);
    const [profilAsli, setProfilAsli] = useState(profilAwal);

    const [memuat, setMemuat] = useState(true);
    const [modeEdit, setModeEdit] = useState(false);
    const [menyimpan, setMenyimpan] = useState(false);
    const [mengupload, setMengupload] = useState(false);
    const [lihatNIK, setLihatNIK] = useState(false);
    const [tab, setTab] = useState("data");

    const [fotoFile, setFotoFile] = useState(null);
    const [fotoPreview, setFotoPreview] = useState("");

    const [pesan, setPesan] = useState("");
    const [jenisPesan, setJenisPesan] = useState("info");

    // Membersihkan URL preview foto.
    useEffect(() => {
        if (!fotoPreview) return;

        return () => URL.revokeObjectURL(fotoPreview);
    }, [fotoPreview]);

    // Periksa akun login.
    useEffect(() => {
        if (
            !akun ||
            sessionStorage.getItem("role") !== "pemberi"
        ) {
            navigate("/login", { replace: true });
        }
    }, [akun, navigate]);

    // Mengambil profil dari database.
    useEffect(() => {
        if (
            !akun ||
            sessionStorage.getItem("role") !== "pemberi"
        ) {
            setMemuat(false);
            return;
        }

        const controller = new AbortController();

        async function ambilProfil() {
            try {
                setMemuat(true);
                setPesan("");

                if (!idPemberi) {
                    throw new Error(
                        "ID akun pemberi tidak ditemukan. Silakan login kembali."
                    );
                }

                const response = await fetch(
                    `${API_URL}/pemberi/dashboard/${encodeURIComponent(idPemberi)}`,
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
    }, [akun, idPemberi]);

    // Mengubah input profil.
    const ubahField = (e) => {
        const { name, value } = e.target;

        setProfil((sebelumnya) => ({
            ...sebelumnya,
            [name]: value,
        }));
    };

    // Memilih foto profil.
    const pilihFoto = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const formatDiizinkan = [
            "image/jpeg",
            "image/png",
        ];

        if (!formatDiizinkan.includes(file.type)) {
            setPesan("Format foto harus JPG, JPEG, atau PNG.");
            setJenisPesan("error");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setPesan("Ukuran foto maksimal 5 MB.");
            setJenisPesan("error");
            e.target.value = "";
            return;
        }

        setFotoFile(file);
        setFotoPreview(URL.createObjectURL(file));
        setPesan("");
        setJenisPesan("info");
    };

    // Membatalkan pemilihan foto.
    const batalPilihFoto = () => {
        setFotoFile(null);
        setFotoPreview("");

        if (inputFotoRef.current) {
            inputFotoRef.current.value = "";
        }

        setPesan("");
    };

    // Mengunggah foto profil.
    const simpanFoto = async () => {
        if (mengupload || !fotoFile) return;

        if (!idPemberi) {
            setPesan("ID pemberi tidak ditemukan.");
            setJenisPesan("error");
            return;
        }

        setMengupload(true);
        setPesan("");

        try {
            const formData = new FormData();

            formData.append("foto_profil", fotoFile);

            const response = await fetch(
                `${API_URL}/pemberi/upload-foto/${encodeURIComponent(idPemberi)}`,
                {
                    method: "POST",
                    body: formData,
                }
            );

            const hasil = await response.json();

            if (!response.ok) {
                throw new Error(
                    hasil.message || "Gagal mengunggah foto profil."
                );
            }

            if (!hasil.foto_profil) {
                throw new Error(
                    "Foto berhasil diproses, tetapi alamat foto tidak ditemukan."
                );
            }

            const dataTerbaru = {
                ...profil,
                foto_profil: hasil.foto_profil,
            };

            setProfil(dataTerbaru);
            setProfilAsli(dataTerbaru);

            setFotoFile(null);
            setFotoPreview("");

            if (inputFotoRef.current) {
                inputFotoRef.current.value = "";
            }

            setPesan(
                hasil.message || "Foto profil berhasil diperbarui."
            );
            setJenisPesan("info");
        } catch (error) {
            setPesan(error.message || "Gagal mengunggah foto profil.");
            setJenisPesan("error");
        } finally {
            setMengupload(false);
        }
    };

    // Mulai edit data profil.
    const mulaiEdit = () => {
        setProfilAsli({ ...profil });
        setModeEdit(true);
        setPesan("");
    };

    // Batalkan edit data profil.
    const batalEdit = () => {
        setProfil({ ...profilAsli });
        setModeEdit(false);
        setPesan("");
    };

    // Simpan perubahan profil.
    const simpanProfil = async () => {
        if (menyimpan) return;

        if (!idPemberi) {
            setPesan("ID pemberi tidak ditemukan.");
            setJenisPesan("error");
            return;
        }

        if (
            !profil.nama_lengkap?.trim() ||
            !profil.email?.trim() ||
            !profil.no_hp?.trim()
        ) {
            setPesan("Nama lengkap, email, dan nomor HP wajib diisi.");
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
                `${API_URL}/pemberi/profil/${encodeURIComponent(idPemberi)}`,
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

            setPesan(
                hasil.message || "Profil berhasil diperbarui."
            );
            setJenisPesan("info");

            // Perbarui informasi akun di sessionStorage.
            const akunTerbaru = {
                ...akun,
                ...(akun?.akun
                    ? {
                        akun: {
                            ...akun.akun,
                            nama_lengkap: dataTerbaru.nama_lengkap,
                            email: dataTerbaru.email,
                            id_pemberi: idPemberi,
                        },
                    }
                    : {
                        nama_lengkap: dataTerbaru.nama_lengkap,
                        email: dataTerbaru.email,
                        id_pemberi: idPemberi,
                    }),
            };

            sessionStorage.setItem(
                "akun",
                JSON.stringify(akunTerbaru)
            );
        } catch (error) {
            setPesan(
                error.message || "Gagal menyimpan profil."
            );
            setJenisPesan("error");
        } finally {
            setMenyimpan(false);
        }
    };

    // Menampilkan nilai data.
    const nilai = (value) => {
        return value === null ||
            value === undefined ||
            value === ""
            ? "-"
            : value;
    };

    // Render field profil.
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

    const fotoAktif =
        fotoPreview || profil.foto_profil || "";

    return (
        <div className="profil-pemberi-layout">
            <main className="profil-pemberi-main">

                {/* HEADER */}
                <header className="profil-pemberi-header">
                    <div>
                        <h1>Profil Pemberi</h1>
                        <p>Kelola informasi data diri Anda.</p>
                    </div>

                    <div className="profil-pemberi-akun">
                        <div className="profil-pemberi-avatar kecil">
                            {fotoAktif ? (
                                <img
                                    src={fotoAktif}
                                    alt="Foto profil pemberi"
                                />
                            ) : (
                                <UserRound size={22} />
                            )}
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

                {/* PESAN */}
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
                                {fotoAktif ? (
                                    <img
                                        src={fotoAktif}
                                        alt="Foto profil pemberi"
                                    />
                                ) : (
                                    <UserRound size={54} />
                                )}
                            </div>

                            {/* UPLOAD FOTO */}
                            <input
                                type="file"
                                ref={inputFotoRef}
                                accept="image/jpeg,image/png"
                                onChange={pilihFoto}
                                hidden
                            />

                            <div className="profil-foto-actions">
                                <button
                                    type="button"
                                    className="btn-foto-profil"
                                    onClick={() =>
                                        inputFotoRef.current?.click()
                                    }
                                    disabled={mengupload}
                                >
                                    <Camera size={15} />
                                    Ganti Foto
                                </button>

                                {fotoFile && (
                                    <>
                                        <button
                                            type="button"
                                            className="btn-simpan-foto"
                                            onClick={simpanFoto}
                                            disabled={mengupload}
                                        >
                                            {mengupload
                                                ? "Mengunggah..."
                                                : "Simpan Foto"}
                                        </button>

                                        <button
                                            type="button"
                                            className="btn-batal-foto"
                                            onClick={batalPilihFoto}
                                            disabled={mengupload}
                                        >
                                            <X size={14} />
                                            Batal
                                        </button>
                                    </>
                                )}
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
                                    <strong>
                                        {nilai(profil.email)}
                                    </strong>
                                </div>

                                <div className="profil-detail-mini">
                                    <span>No. HP</span>
                                    <strong>
                                        {nilai(profil.no_hp)}
                                    </strong>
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
                                        {renderField(
                                            "Nama Lengkap",
                                            "nama_lengkap"
                                        )}
                                        {renderField(
                                            "Email",
                                            "email",
                                            "email"
                                        )}
                                        {renderField(
                                            "No. HP",
                                            "no_hp",
                                            "tel"
                                        )}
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
                                                value={
                                                    profil.alamat_lengkap || ""
                                                }
                                                onChange={ubahField}
                                                rows={4}
                                            />
                                        ) : (
                                            <span>
                                                {nilai(
                                                    profil.alamat_lengkap
                                                )}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* TOMBOL EDIT */}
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
                                            {menyimpan
                                                ? "Menyimpan..."
                                                : "Simpan"}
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
