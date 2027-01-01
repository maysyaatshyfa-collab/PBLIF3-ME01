import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { usePersistedState, hapusDraft } from "../components/usePersistedState";

const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://pblif3-me01.enzonic.dev/api";

function FormDataDiri() {
    const navigate = useNavigate();

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [provinces, setProvinces] = useState([]);
    const [regencies, setRegencies] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [villages, setVillages] = useState([]);

    const [provinceCode, setProvinceCode] = usePersistedState("zakatara_form_prov", "");
    const [regencyCode, setRegencyCode] = usePersistedState("zakatara_form_kota", "");
    const [districtCode, setDistrictCode] = usePersistedState("zakatara_form_kec", "");
    const [villageName, setVillageName] = usePersistedState("zakatara_form_kel", "");

    const [loadingProvince, setLoadingProvince] = useState(false);
    const [loadingRegency, setLoadingRegency] = useState(false);
    const [loadingDistrict, setLoadingDistrict] = useState(false);
    const [loadingVillage, setLoadingVillage] = useState(false);

    const formRef = useRef(null);

    useEffect(() => {
        const saved = JSON.parse(
            sessionStorage.getItem("zakatara_form_isian") || "{}"
        );

        Object.entries(saved).forEach(([name, value]) => {
            const field = formRef.current.elements.namedItem(name);
            if (field) field.value = value;
        });
    }, []);

    const simpanDraft = (e) => {
        const data = Object.fromEntries(new FormData(e.currentTarget));

        [
            "password",
            "konfirmasi_password",
            "provinsi",
            "kota",
            "kecamatan",
            "kelurahan"
        ].forEach((name) => delete data[name]);

        sessionStorage.setItem("zakatara_form_isian", JSON.stringify(data));
    };

    const fetchWilayah = async (url) => {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Gagal mengambil data wilayah.");
        }

        const result = await response.json();
        return result.data || [];
    };

    useEffect(() => {
        let isMounted = true;

        const getProvinces = async () => {
            setLoadingProvince(true);

            try {
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/provinces`
                );

                if (isMounted) setProvinces(data);
            } catch (error) {
                console.error("Gagal mengambil provinsi:", error);
                if (isMounted) setProvinces([]);
            } finally {
                if (isMounted) setLoadingProvince(false);
            }
        };

        getProvinces();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        let isMounted = true;

        if (!provinceCode) {
            setRegencies([]);
            return;
        }

        const getRegencies = async () => {
            setLoadingRegency(true);

            try {
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/regencies/${provinceCode}`
                );

                if (isMounted) setRegencies(data);
            } catch (error) {
                console.error("Gagal mengambil kabupaten/kota:", error);
                if (isMounted) setRegencies([]);
            } finally {
                if (isMounted) setLoadingRegency(false);
            }
        };

        getRegencies();

        return () => {
            isMounted = false;
        };
    }, [provinceCode]);

    useEffect(() => {
        let isMounted = true;

        if (!regencyCode) {
            setDistricts([]);
            return;
        }

        const getDistricts = async () => {
            setLoadingDistrict(true);

            try {
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/districts/${regencyCode}`
                );

                if (isMounted) setDistricts(data);
            } catch (error) {
                console.error("Gagal mengambil kecamatan:", error);
                if (isMounted) setDistricts([]);
            } finally {
                if (isMounted) setLoadingDistrict(false);
            }
        };

        getDistricts();

        return () => {
            isMounted = false;
        };
    }, [regencyCode]);

    useEffect(() => {
        let isMounted = true;

        if (!districtCode) {
            setVillages([]);
            return;
        }

        const getVillages = async () => {
            setLoadingVillage(true);

            try {
                const data = await fetchWilayah(
                    `${API_URL}/wilayah/villages/${districtCode}`
                );

                if (isMounted) setVillages(data);
            } catch (error) {
                console.error("Gagal mengambil kelurahan/desa:", error);
                if (isMounted) setVillages([]);
            } finally {
                if (isMounted) setLoadingVillage(false);
            }
        };

        getVillages();

        return () => {
            isMounted = false;
        };
    }, [districtCode]);

    const handleProvinceChange = (e) => {
        const code = e.target.value;

        setProvinceCode(code);
        setRegencyCode("");
        setDistrictCode("");
        setVillageName("");

        setRegencies([]);
        setDistricts([]);
        setVillages([]);

        setErrors((prev) => ({
            ...prev,
            provinsi: "",
            kota: "",
            kecamatan: "",
            kelurahan: ""
        }));
    };

    const handleRegencyChange = (e) => {
        const code = e.target.value;

        setRegencyCode(code);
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

    const handleDistrictChange = (e) => {
        const code = e.target.value;

        setDistrictCode(code);
        setVillageName("");
        setVillages([]);

        setErrors((prev) => ({
            ...prev,
            kecamatan: "",
            kelurahan: ""
        }));
    };

    const handleVillageChange = (e) => {
        setVillageName(e.target.value);

        setErrors((prev) => ({
            ...prev,
            kelurahan: ""
        }));
    };

    const handleChange = (e) => {
        const { name } = e.target;

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: ""
            }));
        }
    };

    // Buang semua karakter selain angka pada Nomor HP
    const handlePhoneChange = (e) => {
        e.target.value = e.target.value.replace(/\D/g, "");
        handleChange(e);
    };

    // Buang semua karakter selain angka pada NIK, maksimal 16 digit
    const handleNikChange = (e) => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 16);
        handleChange(e);
    };

    const validateForm = (form) => {
        const newErrors = {};
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        data.provinsi =
            provinces.find((item) => item.code === provinceCode)?.name || "";

        data.kota =
            regencies.find((item) => item.code === regencyCode)?.name || "";

        data.kecamatan =
            districts.find((item) => item.code === districtCode)?.name || "";

        data.kelurahan = villageName;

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

        Object.entries(requiredFields).forEach(([field, label]) => {
            if (!String(data[field] || "").trim()) {
                newErrors[field] = `${label} wajib diisi`;
            }
        });

        if (data.nik && !/^\d{16}$/.test(data.nik)) {
            newErrors.nik = "NIK harus 16 digit angka";
        }

        if (data.no_hp && !/^(\+62|62|0)8\d{7,11}$/.test(data.no_hp)) {
            newErrors.no_hp =
                "Nomor HP harus angka dengan format yang benar, contoh 081234567890";
        }

        if (
            data.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
        ) {
            newErrors.email = "Format email tidak valid";
        }

        if (data.password && data.password.length < 8) {
            newErrors.password = "Password minimal 8 karakter";
        }

        if (
            data.konfirmasi_password &&
            data.password !== data.konfirmasi_password
        ) {
            newErrors.konfirmasi_password =
                "Password dan konfirmasi password tidak cocok";
        }

        if (
            data.jumlah_tanggungan &&
            Number(data.jumlah_tanggungan) < 0
        ) {
            newErrors.jumlah_tanggungan =
                "Jumlah tanggungan tidak boleh kurang dari 0";
        }

        return { newErrors, data };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const form = e.currentTarget;
        const { newErrors, data } = validateForm(form);

        setErrors(newErrors);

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

            const nikTersimpan = String(data.nik || "").trim();

            if (!nikTersimpan) {
                throw new Error(
                    "NIK tidak ditemukan setelah menyimpan data diri."
                );
            }

            localStorage.setItem(
                "zakatara_nik_penerima",
                nikTersimpan
            );

            alert(result.message || "Data berhasil disimpan.");

            hapusDraft("zakatara_form_");
            hapusDraft("zakatara_kuis_");

            navigate("/kuisioner", {
                state: {
                    nik: nikTersimpan
                }
            });

        } catch (error) {
            console.error("Gagal mengirim data:", error);

            alert(
                error.message ||
                "Backend tidak dapat dihubungi. Pastikan server berjalan."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderError = (field) => {
        return errors[field] ? (
            <small className="form-error">
                {errors[field]}
            </small>
        ) : null;
    };

    const errorClass = (field) =>
        errors[field] ? "input-error" : "";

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

                    <form
                        ref={formRef}
                        onChange={simpanDraft}
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div className="form-section">
                            <h2>Identitas</h2>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label htmlFor="nama">Nama Lengkap</label>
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
                                    <label htmlFor="nik">NIK</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        id="nik"
                                        name="nik"
                                        placeholder="Masukkan NIK Anda"
                                        className={errorClass("nik")}
                                        onChange={handleNikChange}
                                        required
                                    />
                                    {renderError("nik")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="tempatlahir">Tempat Lahir</label>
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
                                    <label htmlFor="tanggallahir">Tanggal Lahir</label>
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
                                    <label htmlFor="jeniskelamin">Jenis Kelamin</label>
                                    <select
                                        id="jeniskelamin"
                                        name="jenis_kelamin"
                                        className={errorClass("jenis_kelamin")}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Pilih Jenis Kelamin</option>
                                        <option value="Laki-laki">Laki-laki</option>
                                        <option value="Perempuan">Perempuan</option>
                                    </select>
                                    {renderError("jenis_kelamin")}
                                </div>
                            </div>
                        </div>

                        <div className="form-section">
                            <h2>Kontak</h2>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label htmlFor="email">Email</label>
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
                                    <label htmlFor="telepon">Nomor HP</label>
                                    <input
                                        type="tel"
                                        inputMode="numeric"
                                        id="telepon"
                                        name="no_hp"
                                        placeholder="Masukkan nomor HP Anda"
                                        className={errorClass("no_hp")}
                                        onChange={handlePhoneChange}
                                        required
                                    />
                                    {renderError("no_hp")}
                                </div>
                            </div>
                        </div>

                        <div className="form-section">
                            <h2>Keamanan Akun</h2>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label htmlFor="password">Password</label>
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

                        <div className="form-section">
                            <h2>Alamat</h2>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label htmlFor="provinsi">Provinsi</label>
                                    <select
                                        id="provinsi"
                                        name="provinsi"
                                        value={provinceCode}
                                        onChange={handleProvinceChange}
                                        className={errorClass("provinsi")}
                                        required
                                    >
                                        <option value="">
                                            {loadingProvince ? "Memuat provinsi..." : "Pilih Provinsi"}
                                        </option>
                                        {provinces.map((item) => (
                                            <option key={item.code} value={item.code}>
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                    {renderError("provinsi")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="kota">Kabupaten/Kota</label>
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
                                            {loadingRegency ? "Memuat kabupaten/kota..." : "Pilih Kabupaten/Kota"}
                                        </option>
                                        {regencies.map((item) => (
                                            <option key={item.code} value={item.code}>
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                    {renderError("kota")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="kecamatan">Kecamatan</label>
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
                                            {loadingDistrict ? "Memuat kecamatan..." : "Pilih Kecamatan"}
                                        </option>
                                        {districts.map((item) => (
                                            <option key={item.code} value={item.code}>
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                    {renderError("kecamatan")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="kelurahan">Kelurahan/Desa</label>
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
                                            {loadingVillage ? "Memuat kelurahan/desa..." : "Pilih Kelurahan/Desa"}
                                        </option>
                                        {villages.map((item) => (
                                            <option key={item.code} value={item.name}>
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                    {renderError("kelurahan")}
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="alamatlengkap">Alamat Lengkap</label>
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
                                        <option value="">Pilih status</option>
                                        <option value="Belum Menikah">Belum Menikah</option>
                                        <option value="Menikah">Menikah</option>
                                        <option value="Cerai">Cerai</option>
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

                        <div className="form-section">
                            <h2>Data Pekerjaan</h2>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label htmlFor="pekerjaan">Pekerjaan</label>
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

                        <div className="form-button">
                            <button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Menyimpan..." : "Lanjutkan →"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default FormDataDiri;
