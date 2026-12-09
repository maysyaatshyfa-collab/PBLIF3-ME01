import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LockKeyhole, ArrowLeft, Eye, EyeOff } from "lucide-react";
import zakataraLogo from "../assets/zakatara-logo.png";
import "../index.css";

const API_URL = "http://localhost:5000/api";

function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const token = searchParams.get("token");

    const [password, setPassword] = useState("");
    const [konfirmasiPassword, setKonfirmasiPassword] = useState("");
    const [lihatPassword, setLihatPassword] = useState(false);
    const [lihatKonfirmasi, setLihatKonfirmasi] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!token) {
            setError("Tautan reset kata sandi tidak valid.");
            return;
        }

        if (password.length < 8) {
            setError("Kata sandi minimal 8 karakter.");
            return;
        }

        if (password !== konfirmasiPassword) {
            setError("Konfirmasi kata sandi tidak sesuai.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                `${API_URL}/reset-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        token,
                        password,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Gagal memperbarui kata sandi."
                );
            }

            alert(data.message);
            navigate("/login");
        } catch (err) {
            setError(
                err.message || "Terjadi kesalahan. Silakan coba lagi."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-password-page">
            <div className="auth-password-card">
                <div className="auth-password-logo">
                    <div className="auth-password-logo-icon">
                        <LockKeyhole size={27} />
                    </div>
                    <h2>
                        <img src={zakataraLogo} alt="ZAKATARA" />
                    </h2>
                </div>

                <div className="auth-password-heading">
                    <h1>Buat Kata Sandi Baru</h1>
                    <p>
                        Silakan masukkan kata sandi baru untuk
                        mengamankan kembali akun ZAKATARA kamu.
                    </p>
                </div>

                {!token ? (
                    <div className="auth-password-error">
                        Tautan reset tidak valid atau token tidak ditemukan.
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <label htmlFor="password-baru">
                            Kata Sandi Baru
                        </label>

                        <div className="auth-password-input">
                            <LockKeyhole size={19} />
                            <input
                                id="password-baru"
                                type={lihatPassword ? "text" : "password"}
                                placeholder="Minimal 8 karakter"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={8}
                            />
                            <button
                                type="button"
                                className="auth-password-eye"
                                onClick={() =>
                                    setLihatPassword(!lihatPassword)
                                }
                            >
                                {lihatPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>

                        <label htmlFor="konfirmasi-password">
                            Konfirmasi Kata Sandi
                        </label>

                        <div className="auth-password-input">
                            <LockKeyhole size={19} />
                            <input
                                id="konfirmasi-password"
                                type={
                                    lihatKonfirmasi ? "text" : "password"
                                }
                                placeholder="Masukkan ulang kata sandi"
                                value={konfirmasiPassword}
                                onChange={(e) =>
                                    setKonfirmasiPassword(e.target.value)
                                }
                                required
                                minLength={8}
                            />
                            <button
                                type="button"
                                className="auth-password-eye"
                                onClick={() =>
                                    setLihatKonfirmasi(!lihatKonfirmasi)
                                }
                            >
                                {lihatKonfirmasi ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>

                        {error && (
                            <div className="auth-password-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-password-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Menyimpan..."
                                : "Simpan Kata Sandi Baru"}
                        </button>
                    </form>
                )}

                <Link to="/login" className="auth-password-back">
                    <ArrowLeft size={17} />
                    Kembali ke halaman login
                </Link>
            </div>
        </div>
    );
}

export default ResetPassword;
