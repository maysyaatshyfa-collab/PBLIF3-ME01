import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

// ==================================================
// 1. KONFIGURASI API
// ==================================================

// API backend ZAKATARA untuk menyimpan data penerima
// sekaligus mengambil data wilayah Indonesia.
const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://pblif3-me01.enzonic.dev/api";

// ==================================================
// 2. KOMPONEN FORM DATA DIRI
// ==================================================

function FormDataDiri() {
    const navigate = useNavigate();

    // Menyimpan pesan validasi setiap kolom.
    const [errors, setErrors] = useState({});

    // Mengatur status proses penyimpanan data.
    const [isSubmitting, setIsSubmitting] = useState(false);

    // ==================================================
    // 3. STATE DATA WILAYAH
    // ==================================================

    // Menyimpan daftar provinsi.
    const [provinces, setProvinces] = useState([]);

    // Menyimpan daftar kabupaten/kota.
    const [regencies, setRegencies] = useState([]);

    // Menyimpan daftar kecamatan.
    const [districts, setDistricts] = useState([]);

    // Menyimpan daftar kelurahan/desa.
    const [villages, setVillages] = useState([]);

    // Menyimpan kode wilayah yang dipilih pengguna.
    const [provinceCode, setProvinceCode] = useState("");
    const [regencyCode, setRegencyCode] = useState("");
    const [districtCode, setDistrictCode] = useState("");

    // Menyimpan nama kelurahan/desa yang dipilih.
    const [villageName, setVillageName] = useState("");

    // Mengatur status loading setiap dropdown.
    const [loadingProvince, setLoadingProvince] = useState(false);
    const [loadingRegency, setLoadingRegency] = useState(false);
    const [loadingDistrict, setLoadingDistrict] = useState(false);
    const [loadingVillage, setLoadingVillage] = useState(false);

    // ==================================================
    // 4. FUNGSI MENGAMBIL DATA WILAYAH
    // ==================================================

    // Mengambil data wilayah melalui backend Enzonic.
    const fetchWilayah = async (url) => {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Gagal mengambil data wilayah.");
        }

        const result = await response.json();

        return result.data || [];
    };

    // ==================================================
    // 5. MENGAMBIL SELURUH DATA PROVINSI
    // ==================================================

    useEffect(() => {
        let isMounted = true;

        const getProvinces = async () => {
            setLoadingProvince(true);

            try {
                // Mengambil daftar provinsi dari backend ZAKATARA.
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/provinces`
                );

                if (isMounted) {
                    setProvinces(data);
                }
            } catch (error) {
                console.error("Gagal mengambil provinsi:", error);

                if (isMounted) {
                    setProvinces([]);
                }
            } finally {
                if (isMounted) {
                    setLoadingProvince(false);
                }
            }
        };

        getProvinces();

        return () => {
            isMounted = false;
        };
    }, []);

    // ==================================================
    // 6. MENGAMBIL KABUPATEN/KOTA BERDASARKAN PROVINSI
    // ==================================================

    useEffect(() => {
        let isMounted = true;

        if (!provinceCode) {
            setRegencies([]);
            return;
        }

        const getRegencies = async () => {
            setLoadingRegency(true);

            try {
                // Mengambil kabupaten/kota berdasarkan kode provinsi.
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/regencies/${provinceCode}`
                );

                if (isMounted) {
                    setRegencies(data);
                }
            } catch (error) {
                console.error(
                    "Gagal mengambil kabupaten/kota:",
                    error
                );

                if (isMounted) {
                    setRegencies([]);
                }
            } finally {
                if (isMounted) {
                    setLoadingRegency(false);
                }
            }
        };

        getRegencies();

        return () => {
            isMounted = false;
        };
    }, [provinceCode]);

    // ==================================================
    // 7. MENGAMBIL KECAMATAN BERDASARKAN KABUPATEN/KOTA
    // ==================================================

    useEffect(() => {
        let isMounted = true;

        if (!regencyCode) {
            setDistricts([]);
            return;
        }

        const getDistricts = async () => {
            setLoadingDistrict(true);

            try {
                // Mengambil kecamatan berdasarkan kode kabupaten/kota.
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/districts/${regencyCode}`
                );

                if (isMounted) {
                    setDistricts(data);
                }
            } catch (error) {
                console.error("Gagal mengambil kecamatan:", error);

                if (isMounted) {
                    setDistricts([]);
                }
            } finally {
                if (isMounted) {
                    setLoadingDistrict(false);
                }
            }
        };

        getDistricts();

        return () => {
            isMounted = false;
        };
    }, [regencyCode]);

    // ==================================================
    // 8. MENGAMBIL KELURAHAN/DESA BERDASARKAN KECAMATAN
    // ==================================================

    useEffect(() => {
        let isMounted = true;

        if (!districtCode) {
            setVillages([]);
            return;
        }

        const getVillages = async () => {
            setLoadingVillage(true);

            try {
                // Mengambil kelurahan/desa berdasarkan kode kecamatan.
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/villages/${districtCode}`
                );

                if (isMounted) {
                    setVillages(data);
                }
            } catch (error) {
                console.error(
                    "Gagal mengambil kelurahan/desa:",
                    error
                );

                if (isMounted) {
                    setVillages([]);
                }
            } finally {
                if (isMounted) {
                    setLoadingVillage(false);
                }
            }
        };

        getVillages();

        return () => {
            isMounted = false;
        };
    }, [districtCode]);

    // ==================================================
    // 9. MENGATUR PERUBAHAN PILIHAN PROVINSI
    // ==================================================

    const handleProvinceChange = (e) => {
        const code = e.target.value;

        setProvinceCode(code);

        // Mengosongkan pilihan wilayah di bawah provinsi.
        setRegencyCode("");
        setDistrictCode("");
        setVillageName("");

        setRegencies([]);
        setDistricts([]);
        setVillages([]);

        // Menghapus pesan validasi wilayah.
        setErrors((prev) => ({
            ...prev,
            provinsi: "",
            kota: "",
            kecamatan: "",
            kelurahan: ""
        }));
    };

    // ==================================================
    // 10. MENGATUR PERUBAHAN KABUPATEN/KOTA
    // ==================================================

    const handleRegencyChange = (e) => {
        const code = e.target.value;

        setRegencyCode(code);

        // Mengosongkan pilihan kecamatan dan kelurahan sebelumnya.
        setDistrictCode("");
        setVillageName("");

        setDistricts([]);
        setVillages([]);

        setErrors((prev) => ({
            ...prev,
            kota: "",
            kecamatan: "",
            kelurahan: ""
        }));
    };

    // ==================================================
    // 11. MENGATUR PERUBAHAN KECAMATAN
    // ==================================================

    const handleDistrictChange = (e) => {
        const code = e.target.value;

        setDistrictCode(code);

        // Mengosongkan pilihan kelurahan sebelumnya.
        setVillageName("");
        setVillages([]);

        setErrors((prev) => ({
            ...prev,
            kecamatan: "",
            kelurahan: ""
        }));
    };

    // ==================================================
    // 12. MENGATUR PERUBAHAN KELURAHAN/DESA
    // ==================================================

    const handleVillageChange = (e) => {
        setVillageName(e.target.value);

        setErrors((prev) => ({
            ...prev,
            kelurahan: ""
        }));
    };

    // ==================================================
    // 13. MENGATUR PERUBAHAN INPUT
    // ==================================================

    const handleChange = (e) => {
        const { name } = e.target;

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: ""
            }));
        }
    };

    // ==================================================
    // 14. VALIDASI FORM DATA DIRI
    // ==================================================

    const validateForm = (form) => {
        const newErrors = {};

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        // Mengubah kode wilayah menjadi nama wilayah.
        // Nama wilayah yang dikirim akan disimpan ke database.
        data.provinsi =
            provinces.find(
                (item) => item.code === provinceCode
            )?.name || "";

        data.kota =
            regencies.find(
                (item) => item.code === regencyCode
            )?.name || "";

        data.kecamatan =
            districts.find(
                (item) => item.code === districtCode
            )?.name || "";

        data.kelurahan = villageName;

        // Daftar kolom yang wajib diisi.
        const requiredFields = {
            nama_lengkap: "Nama lengkap",
            nik: "NIK",
            tempat_lahir: "Tempat lahir",
            tanggal_lahir: "Tanggal lahir",
            jenis_kelamin: "Jenis kelamin",
            no_hp: "Nomor HP",
            password: "Password",
            konfirmasi_password: "Konfirmasi password",
            provinsi: "Provinsi",
            kota: "Kabupaten/Kota",
            kecamatan: "Kecamatan",
            kelurahan: "Kelurahan/Desa",
            alamat_lengkap: "Alamat lengkap",
            jumlah_tanggungan: "Jumlah tanggungan",
            pekerjaan: "Pekerjaan"
        };

        // Memeriksa setiap kolom wajib.
        Object.entries(requiredFields).forEach(([field, label]) => {
            if (!String(data[field] || "").trim()) {
                newErrors[field] = `${label} wajib diisi`;
            }
        });

        // Memeriksa format email apabila email diisi.
        if (
            data.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
        ) {
            newErrors.email = "Format email tidak valid";
        }

        // Memeriksa panjang password minimal 8 karakter.
        if (data.password && data.password.length < 8) {
            newErrors.password = "Password minimal 8 karakter";
        }

        // Memeriksa kesesuaian password dan konfirmasi password.
        if (
            data.konfirmasi_password &&
            data.password !== data.konfirmasi_password
        ) {
            newErrors.konfirmasi_password =
                "Password dan konfirmasi password tidak cocok";
        }

        // Memeriksa jumlah tanggungan tidak boleh negatif.
        if (
            data.jumlah_tanggungan &&
            Number(data.jumlah_tanggungan) < 0
        ) {
            newErrors.jumlah_tanggungan =
                "Jumlah tanggungan tidak boleh kurang dari 0";
        }

        return { newErrors, data };
    };

    // ==================================================
    // 15. PROSES SIMPAN DATA PENERIMA
    // ==================================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        const form = e.currentTarget;

        // Menjalankan validasi sebelum data dikirim.
        const { newErrors, data } = validateForm(form);

        setErrors(newErrors);

        // Menghentikan proses apabila masih ada kesalahan.
        if (Object.keys(newErrors).length > 0) {
            const firstError = form.querySelector(
                `[name="${Object.keys(newErrors)[0]}"]`
            );

            firstError?.focus();

            firstError?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

            return;
        }

        setIsSubmitting(true);

        try {
            // Mengirim data penerima ke backend ZAKATARA.
            const response = await fetch(`${API_URL}/penerima`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Gagal menyimpan data.");
                return;
            }

            // Menampilkan pesan apabila data berhasil disimpan.
            alert(result.message || "Data berhasil disimpan.");

            // Mengarahkan pengguna ke halaman kuesioner.
            navigate("/kuisioner", {
                state: {
                    nik: data.nik
                }
            });
        } catch (error) {
            console.error("Gagal mengirim data:", error);

            alert(
                "Backend tidak dapat dihubungi. Pastikan server berjalan."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // ==================================================
    // 16. KOMPONEN PESAN VALIDASI
    // ==================================================

    // Menampilkan pesan kesalahan di bawah kolom.
    const renderError = (field) => {
        return errors[field] ? (
            <small className="form-error">
                {errors[field]}
            </small>
        ) : null;
    };

    // Mengatur class merah ketika kolom mengalami kesalahan.
    const errorClass = (field) =>
        errors[field] ? "input-error" : "";

    // ==================================================
    // 17. TAMPILAN FORM DATA DIRI
    // ==================================================

    return (
        <div className="form-page">
            <Navbar />

            <div className="form-content">
                <div className="form-card">

                    <h1>Form Data Diri</h1>

                    <p className="form-description">
                        Lengkapi data diri Anda untuk melanjutkan proses
                        pendaftaran calon penerima zakat.
                    </p>

                    <form onSubmit={handleSubmit} noValidate>

                        {/* =================================
                            IDENTITAS
                        ================================= */}

                        <div className="form-section">
                            <h2>Identitas</h2>

                            <div className="form-grid">

                                <div className="form-group">
                                    <label htmlFor="nama">
                                        Nama Lengkap
                                    </label>

                                    <input
                                        type="text"
                                        id="nama"
                                        name="nama_lengkap"
                                        placeholder="Masukkan nama lengkap Anda"
                                        className={errorClass("nama_lengkap")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("nama_lengkap")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="nik">
                                        NIK
                                    </label>

                                    <input
                                        type="text"
                                        id="nik"
                                        name="nik"
                                        placeholder="Masukkan NIK Anda"
                                        className={errorClass("nik")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("nik")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="tempatlahir">
                                        Tempat Lahir
                                    </label>

                                    <input
                                        type="text"
                                        id="tempatlahir"
                                        name="tempat_lahir"
                                        placeholder="Masukkan tempat lahir Anda"
                                        className={errorClass("tempat_lahir")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("tempat_lahir")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="tanggallahir">
                                        Tanggal Lahir
                                    </label>

                                    <input
                                        type="date"
                                        id="tanggallahir"
                                        name="tanggal_lahir"
                                        className={errorClass("tanggal_lahir")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("tanggal_lahir")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="jeniskelamin">
                                        Jenis Kelamin
                                    </label>

                                    <select
                                        id="jeniskelamin"
                                        name="jenis_kelamin"
                                        className={errorClass("jenis_kelamin")}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Pilih Jenis Kelamin
                                        </option>

                                        <option value="Laki-laki">
                                            Laki-laki
                                        </option>

                                        <option value="Perempuan">
                                            Perempuan
                                        </option>
                                    </select>

                                    {renderError("jenis_kelamin")}
                                </div>

                            </div>
                        </div>

                        {/* =================================
                            KONTAK
                        ================================= */}

                        <div className="form-section">
                            <h2>Kontak</h2>

                            <div className="form-grid">

                                <div className="form-group">
                                    <label htmlFor="email">
                                        Email
                                    </label>

                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        placeholder="Masukkan email Anda"
                                        className={errorClass("email")}
                                        onChange={handleChange}
                                    />

                                    {renderError("email")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="telepon">
                                        Nomor HP
                                    </label>

                                    <input
                                        type="tel"
                                        id="telepon"
                                        name="no_hp"
                                        placeholder="Masukkan nomor HP Anda"
                                        className={errorClass("no_hp")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("no_hp")}
                                </div>

                            </div>
                        </div>

                        {/* =================================
                            KEAMANAN AKUN
                        ================================= */}

                        <div className="form-section">
                            <h2>Keamanan Akun</h2>

                            <div className="form-grid">

                                <div className="form-group">
                                    <label htmlFor="password">
                                        Password
                                    </label>

                                    <input
                                        type="password"
                                        id="password"
                                        name="password"
                                        placeholder="Buat password Anda"
                                        minLength={8}
                                        autoComplete="new-password"
                                        className={errorClass("password")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("password")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="konfirmasi_password">
                                        Konfirmasi Password
                                    </label>

                                    <input
                                        type="password"
                                        id="konfirmasi_password"
                                        name="konfirmasi_password"
                                        placeholder="Masukkan ulang password"
                                        minLength={8}
                                        autoComplete="new-password"
                                        className={errorClass("konfirmasi_password")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("konfirmasi_password")}
                                </div>

                            </div>
                        </div>

                        {/* =================================
                            ALAMAT
                        ================================= */}

                        <div className="form-section">
                            <h2>Alamat</h2>

                            <div className="form-grid">

                                {/* PILIH PROVINSI */}
                                <div className="form-group">
                                    <label htmlFor="provinsi">
                                        Provinsi
                                    </label>

                                    <select
                                        id="provinsi"
                                        name="provinsi"
                                        value={provinceCode}
                                        onChange={handleProvinceChange}
                                        className={errorClass("provinsi")}
                                        required
                                    >
                                        <option value="">
                                            {loadingProvince
                                                ? "Memuat provinsi..."
                                                : "Pilih Provinsi"}
                                        </option>

                                        {provinces.map((item) => (
                                            <option
                                                key={item.code}
                                                value={item.code}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>

                                    {renderError("provinsi")}
                                </div>

                                {/* PILIH KABUPATEN/KOTA */}
                                <div className="form-group">
                                    <label htmlFor="kota">
                                        Kabupaten/Kota
                                    </label>

                                    <select
                                        id="kota"
                                        name="kota"
                                        value={regencyCode}
                                        onChange={handleRegencyChange}
                                        className={errorClass("kota")}
                                        disabled={!provinceCode || loadingRegency}
                                        required
                                    >
                                        <option value="">
                                            {loadingRegency
                                                ? "Memuat kabupaten/kota..."
                                                : "Pilih Kabupaten/Kota"}
                                        </option>

                                        {regencies.map((item) => (
                                            <option
                                                key={item.code}
                                                value={item.code}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>

                                    {renderError("kota")}
                                </div>

                                {/* PILIH KECAMATAN */}
                                <div className="form-group">
                                    <label htmlFor="kecamatan">
                                        Kecamatan
                                    </label>

                                    <select
                                        id="kecamatan"
                                        name="kecamatan"
                                        value={districtCode}
                                        onChange={handleDistrictChange}
                                        className={errorClass("kecamatan")}
                                        disabled={!regencyCode || loadingDistrict}
                                        required
                                    >
                                        <option value="">
                                            {loadingDistrict
                                                ? "Memuat kecamatan..."
                                                : "Pilih Kecamatan"}
                                        </option>

                                        {districts.map((item) => (
                                            <option
                                                key={item.code}
                                                value={item.code}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>

                                    {renderError("kecamatan")}
                                </div>

                                {/* PILIH KELURAHAN/DESA */}
                                <div className="form-group">
                                    <label htmlFor="kelurahan">
                                        Kelurahan/Desa
                                    </label>

                                    <select
                                        id="kelurahan"
                                        name="kelurahan"
                                        value={villageName}
                                        onChange={handleVillageChange}
                                        className={errorClass("kelurahan")}
                                        disabled={!districtCode || loadingVillage}
                                        required
                                    >
                                        <option value="">
                                            {loadingVillage
                                                ? "Memuat kelurahan/desa..."
                                                : "Pilih Kelurahan/Desa"}
                                        </option>

                                        {villages.map((item) => (
                                            <option
                                                key={item.code}
                                                value={item.name}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>

                                    {renderError("kelurahan")}
                                </div>

                            </div>

                            {/* ALAMAT LENGKAP */}
                            <div className="form-group">
                                <label htmlFor="alamatlengkap">
                                    Alamat Lengkap
                                </label>

                                <input
                                    type="text"
                                    id="alamatlengkap"
                                    name="alamat_lengkap"
                                    placeholder="Masukkan nama jalan, nomor rumah, RT/RW, dan sebagainya"
                                    className={errorClass("alamat_lengkap")}
                                    onChange={handleChange}
                                    required
                                />

                                {renderError("alamat_lengkap")}
                            </div>
                        </div>

                        {/* =================================
                            DATA KELUARGA
                        ================================= */}

                        <div className="form-section">
                            <h2>Data Keluarga</h2>

                            <div className="form-grid">

                                <div className="form-group">
                                    <label htmlFor="statuspernikahan">
                                        Status Pernikahan
                                    </label>

                                    <select
                                        id="statuspernikahan"
                                        name="status_pernikahan"
                                    >
                                        <option value="">
                                            Pilih status
                                        </option>

                                        <option value="Belum Menikah">
                                            Belum Menikah
                                        </option>

                                        <option value="Menikah">
                                            Menikah
                                        </option>

                                        <option value="Cerai">
                                            Cerai
                                        </option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="jumlahtanggungan">
                                        Jumlah Tanggungan
                                    </label>

                                    <input
                                        type="number"
                                        id="jumlahtanggungan"
                                        name="jumlah_tanggungan"
                                        placeholder="Masukkan jumlah tanggungan"
                                        min="0"
                                        className={errorClass("jumlah_tanggungan")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("jumlah_tanggungan")}
                                </div>

                            </div>
                        </div>

                        {/* =================================
                            DATA PEKERJAAN
                        ================================= */}

                        <div className="form-section">
                            <h2>Data Pekerjaan</h2>

                            <div className="form-grid">

                                <div className="form-group">
                                    <label htmlFor="pekerjaan">
                                        Pekerjaan
                                    </label>

                                    <input
                                        type="text"
                                        id="pekerjaan"
                                        name="pekerjaan"
                                        placeholder="Masukkan pekerjaan Anda"
                                        className={errorClass("pekerjaan")}
                                        onChange={handleChange}
                                        required
                                    />

                                    {renderError("pekerjaan")}
                                </div>

                            </div>
                        </div>

                        {/* =================================
                            TOMBOL LANJUTKAN
                        ================================= */}

                        <div className="form-button">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                            >
                                {isSubmitting
                                    ? "Menyimpan..."
                                    : "Lanjutkan →"}
                            </button>
                        </div>

                    </form>
                </div>
            </div>

            <Footer />
        </div>
    );
}

// ==================================================
// 18. EXPORT KOMPONEN
// ==================================================

export default FormDataDiri;
