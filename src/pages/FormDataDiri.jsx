import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const API_URL = import.meta.env.VITE_API_URL;

function FormDataDiri() {
    const navigate = useNavigate();
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const validateForm = (form) => {
        const newErrors = {};
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const requiredFields = {
            nama_lengkap: "Nama lengkap",
            nik: "NIK",
            tempat_lahir: "Tempat lahir",
            tanggal_lahir: "Tanggal lahir",
            jenis_kelamin: "Jenis kelamin",
            no_hp: "Nomor HP",
            password: "Password",
            konfirmasi_password: "Konfirmasi password",
            kecamatan: "Kecamatan",
            kelurahan: "Kelurahan",
            alamat_lengkap: "Alamat lengkap",
            jumlah_tanggungan: "Jumlah tanggungan",
            pekerjaan: "Pekerjaan"
        };

        Object.entries(requiredFields).forEach(([field, label]) => {
            if (!String(data[field] || "").trim()) {
                newErrors[field] = `${label} wajib diisi`;
            }
        });

        if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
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

    const handleChange = (e) => {
        const { name } = e.target;

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: ""
            }));
        }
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

            alert(result.message || "Data berhasil disimpan.");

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

    const renderError = (field) => {
        return errors[field] ? (
            <small className="form-error">{errors[field]}</small>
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

                    <form onSubmit={handleSubmit} noValidate>
                        {/* IDENTITAS */}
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
                                    <label htmlFor="nik">NIK</label>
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

                        {/* KONTAK */}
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

                        {/* KEAMANAN AKUN */}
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

                        {/* ALAMAT */}
                        <div className="form-section">
                            <h2>Alamat</h2>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label htmlFor="kecamatan">
                                        Kecamatan
                                    </label>
                                    <input
                                        type="text"
                                        id="kecamatan"
                                        name="kecamatan"
                                        placeholder="Masukkan kecamatan Anda"
                                        className={errorClass("kecamatan")}
                                        onChange={handleChange}
                                        required
                                    />
                                    {renderError("kecamatan")}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="kelurahan">
                                        Kelurahan
                                    </label>
                                    <input
                                        type="text"
                                        id="kelurahan"
                                        name="kelurahan"
                                        placeholder="Masukkan kelurahan Anda"
                                        className={errorClass("kelurahan")}
                                        onChange={handleChange}
                                        required
                                    />
                                    {renderError("kelurahan")}
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="alamatlengkap">
                                    Alamat Lengkap
                                </label>
                                <input
                                    type="text"
                                    id="alamatlengkap"
                                    name="alamat_lengkap"
                                    placeholder="Masukkan alamat lengkap Anda"
                                    className={errorClass("alamat_lengkap")}
                                    onChange={handleChange}
                                    required
                                />
                                {renderError("alamat_lengkap")}
                            </div>
                        </div>

                        {/* DATA KELUARGA */}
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

                        {/* DATA PEKERJAAN */}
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

                        {/* TOMBOL */}
                        <div className="form-button">
                            <button type="submit" disabled={isSubmitting}>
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

export default FormDataDiri;
