import { useEffect, useRef, useState } from "react";
import {
    Eye,
    EyeOff,
    Pencil,
    UserRound,
    MapPin,
    X,
    Check,
    ZoomIn,
} from "lucide-react";
import Cropper from "react-easy-crop";
import { useNavigate } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

// Mengambil alamat server tanpa akhiran /api.
const SERVER_URL = API_URL.replace(/\/api$/, "");

// Mengubah alamat foto menjadi URL lengkap.
const getFotoUrl = (foto) => {
    if (!foto) return "";

    if (/^https?:\/\//i.test(foto)) {
        return foto;
    }

    return `${SERVER_URL}/${foto.replace(/^\/+/, "")}`;
};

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

// Mengubah gambar hasil crop menjadi file.
const buatFotoCrop = (imageSrc, pixelCrop) => {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => {
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            if (!context) {
                reject(
                    new Error("Browser tidak mendukung pemrosesan foto.")
                );
                return;
            }

            canvas.width = pixelCrop.width;
            canvas.height = pixelCrop.height;

            context.drawImage(
                image,
                pixelCrop.x,
                pixelCrop.y,
                pixelCrop.width,
                pixelCrop.height,
                0,
                0,
                pixelCrop.width,
                pixelCrop.height
            );

            canvas.toBlob(
                (blob) => {
                    if (!blob) {
                        reject(new Error("Gagal memproses foto."));
                        return;
                    }

                    resolve(
                        new File([blob], "foto-profil.jpg", {
                            type: "image/jpeg",
                        })
                    );
                },
                "image/jpeg",
                0.92
            );
        };

        image.onerror = () => {
            reject(new Error("Gambar tidak dapat diproses."));
        };

        image.src = imageSrc;
    });
};

function ambilAkunSession() {
    try {
        return JSON.parse(
            sessionStorage.getItem("akun") || "null"
        );
    } catch {
        return null;
    }
}

function ProfilPemberi() {
    const navigate = useNavigate();
    const inputFotoRef = useRef(null);

    const [akun] = useState(ambilAkunSession);
    const dataAkun = akun?.akun || akun || {};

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

    // State editor crop foto.
    const [gambarCrop, setGambarCrop] = useState("");
    const [posisiCrop, setPosisiCrop] = useState({
        x: 0,
        y: 0,
    });
    const [zoomCrop, setZoomCrop] = useState(1);
    const [areaCrop, setAreaCrop] = useState(null);

    const [pesan, setPesan] = useState("");
    const [jenisPesan, setJenisPesan] = useState("info");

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
                    {
                        signal: controller.signal,
                    }
                );

                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message ||
                        "Gagal mengambil data profil."
                    );
                }

                if (!hasil.pemberi) {
                    throw new Error(
                        "Data pemberi tidak ditemukan."
                    );
                }

                const data = {
                    ...profilAwal,
                    ...hasil.pemberi,
                };

                setProfil(data);
                setProfilAsli(data);

            } catch (error) {
                if (error.name !== "AbortError") {
                    setPesan(
                        error.message || "Gagal mengambil profil."
                    );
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

    // Membuka foto ke editor crop.
    const pilihFoto = (e) => {
        const file = e.target.files?.[0];

        e.target.value = "";

        if (!file) return;

        const formatDiizinkan = [
            "image/jpeg",
            "image/png",
        ];

        if (!formatDiizinkan.includes(file.type)) {
            setPesan(
                "Format foto harus JPG, JPEG, atau PNG."
            );
            setJenisPesan("error");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setPesan("Ukuran foto maksimal 5 MB.");
            setJenisPesan("error");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setGambarCrop(reader.result);
            setPosisiCrop({ x: 0, y: 0 });
            setZoomCrop(1);
            setAreaCrop(null);
            setPesan("");
        };

        reader.onerror = () => {
            setPesan(
                "Gagal membaca foto dari perangkat."
            );
            setJenisPesan("error");
        };

        reader.readAsDataURL(file);
    };

    // Menutup editor crop.
    const tutupCrop = () => {
        if (mengupload) return;

        setGambarCrop("");
        setPosisiCrop({ x: 0, y: 0 });
        setZoomCrop(1);
        setAreaCrop(null);
    };

    // Upload hasil crop menggunakan Rapidfile.
    const konfirmasiCrop = async () => {
        if (mengupload || !gambarCrop || !areaCrop) {
            return;
        }

        if (!idPemberi) {
            setPesan("ID pemberi tidak ditemukan.");
            setJenisPesan("error");
            return;
        }

        setMengupload(true);
        setPesan("");

        try {
            // 1. Membuat file hasil crop.
            const fileHasilCrop = await buatFotoCrop(
                gambarCrop,
                areaCrop
            );

            // 2. Meminta URL upload dari backend.
            const responseUpload = await fetch(
                `${API_URL}/pemberi/create-upload/${encodeURIComponent(idPemberi)}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: fileHasilCrop.name,
                        size: fileHasilCrop.size,
                        type: fileHasilCrop.type,
                    }),
                }
            );

            const hasilUpload = await responseUpload.json();

            if (!responseUpload.ok) {
                throw new Error(
                    hasilUpload.message ||
                    "Gagal menyiapkan upload foto."
                );
            }

            if (!hasilUpload.upload?.url) {
                throw new Error(
                    "URL upload Rapidfile tidak tersedia."
                );
            }

            // 3. Mengirim file langsung ke Rapidfile.
            const responseRapidfile = await fetch(
                hasilUpload.upload.url,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": fileHasilCrop.type,
                    },
                    body: fileHasilCrop,
                }
            );

            if (!responseRapidfile.ok) {
                throw new Error(
                    "Gagal mengunggah foto ke Rapidfile."
                );
            }

            const hasilRapidfile =
                await responseRapidfile.json();

            const urlFoto = hasilRapidfile.file?.url;

            if (
                hasilRapidfile.file?.status !== "ready" ||
                !urlFoto
            ) {
                throw new Error(
                    "Foto gagal diproses oleh Rapidfile."
                );
            }

            // 4. Simpan URL foto ke database.
            const responseSimpan = await fetch(
                `${API_URL}/pemberi/save-foto/${encodeURIComponent(idPemberi)}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        foto_profil: urlFoto,
                    }),
                }
            );

            const hasilSimpan = await responseSimpan.json();

            if (!responseSimpan.ok) {
                throw new Error(
                    hasilSimpan.message ||
                    "Gagal menyimpan foto profil."
                );
            }

            // 5. Perbarui tampilan foto.
            const dataTerbaru = {
                ...profil,
                foto_profil:
                    hasilSimpan.foto_profil || urlFoto,
            };

            setProfil(dataTerbaru);
            setProfilAsli(dataTerbaru);

            // Tutup editor crop.
            setGambarCrop("");
            setPosisiCrop({ x: 0, y: 0 });
            setZoomCrop(1);
            setAreaCrop(null);

            setPesan(
                hasilSimpan.message ||
                "Foto profil berhasil diperbarui."
            );
            setJenisPesan("info");

        } catch (error) {
            console.error(
                "Gagal mengunggah foto pemberi:",
                error
            );

            setPesan(
                error.message ||
                "Gagal mengunggah foto profil."
            );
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
            setPesan(
                "Nama lengkap, email, dan nomor HP wajib diisi."
            );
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
                    hasil.message ||
                    "Gagal menyimpan perubahan profil."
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
                hasil.message ||
                "Profil berhasil diperbarui."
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
                error.message ||
                "Gagal menyimpan profil."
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

    const fotoAktif = profil.foto_profil || "";
    const fotoUrl = getFotoUrl(fotoAktif);

    const bukaPemilihFoto = () => {
        if (!mengupload) {
            inputFotoRef.current?.click();
        }
    };

    return (
        <div className="profil-pemberi-layout">
            <main className="profil-pemberi-main">

                {/* HEADER */}
                <header className="profil-pemberi-header">
                    <div>
                        <h1>Profil Pemberi</h1>
                        <p>
                            Kelola informasi data diri Anda.
                        </p>
                    </div>

                    <div className="profil-pemberi-akun">
                        <div className="profil-pemberi-avatar kecil">
                            {fotoUrl ? (
                                <img
                                    src={fotoUrl}
                                    alt="Foto profil pemberi"
                                    onError={(e) => {
                                        e.currentTarget.style.display = "none";
                                    }}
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
                            jenisPesan === "error"
                                ? "error"
                                : ""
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

                            <button
                                type="button"
                                className="profil-avatar-klik"
                                onClick={bukaPemilihFoto}
                                disabled={mengupload}
                                aria-label="Ganti foto profil"
                                title="Klik untuk mengganti foto profil"
                            >
                                <div className="profil-pemberi-avatar besar">
                                    {fotoUrl ? (
                                        <img
                                            src={fotoUrl}
                                            alt="Foto profil pemberi"
                                        />
                                    ) : (
                                        <UserRound size={54} />
                                    )}
                                </div>

                                <span className="profil-avatar-overlay">
                                    <span className="profil-avatar-camera">
                                        <ZoomIn size={17} />
                                    </span>
                                    <span>Ubah foto</span>
                                </span>
                            </button>

                            <input
                                type="file"
                                ref={inputFotoRef}
                                accept="image/jpeg,image/png"
                                onChange={pilihFoto}
                                hidden
                            />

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
                                    className={
                                        tab === "data" ? "aktif" : ""
                                    }
                                    onClick={() => setTab("data")}
                                >
                                    Data Diri
                                </button>

                                <button
                                    type="button"
                                    className={
                                        tab === "alamat" ? "aktif" : ""
                                    }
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

                            {/* TOMBOL EDIT DATA */}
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

            {/* MODAL CROP FOTO */}
            {gambarCrop && (
                <div
                    className="crop-foto-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            tutupCrop();
                        }
                    }}
                >
                    <div
                        className="crop-foto-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="crop-foto-title"
                    >
                        <div className="crop-foto-header">
                            <div>
                                <h3 id="crop-foto-title">
                                    Atur Foto Profil
                                </h3>
                                <p>
                                    Geser dan atur ukuran foto sesuai keinginan.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="crop-foto-tutup"
                                onClick={tutupCrop}
                                disabled={mengupload}
                                aria-label="Tutup editor foto"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="crop-foto-area">
                            <Cropper
                                image={gambarCrop}
                                crop={posisiCrop}
                                zoom={zoomCrop}
                                aspect={1}
                                cropShape="round"
                                showGrid={false}
                                onCropChange={setPosisiCrop}
                                onZoomChange={setZoomCrop}
                                onCropComplete={(_, croppedPixels) => {
                                    setAreaCrop(croppedPixels);
                                }}
                            />
                        </div>

                        <div className="crop-foto-zoom">
                            <ZoomIn size={17} />
                            <span>Perbesar foto</span>

                            <input
                                type="range"
                                min={1}
                                max={3}
                                step={0.1}
                                value={zoomCrop}
                                onChange={(e) =>
                                    setZoomCrop(
                                        Number(e.target.value)
                                    )
                                }
                                disabled={mengupload}
                            />
                        </div>

                        <div className="crop-foto-footer">
                            <button
                                type="button"
                                className="crop-btn-batal"
                                onClick={tutupCrop}
                                disabled={mengupload}
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                className="crop-btn-ok"
                                onClick={konfirmasiCrop}
                                disabled={mengupload || !areaCrop}
                            >
                                {mengupload ? (
                                    "Mengunggah..."
                                ) : (
                                    <>
                                        <Check size={17} />
                                        OK
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ProfilPemberi;
