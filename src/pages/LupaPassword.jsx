import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, Send } from "lucide-react";
import zakataraLogo from "../assets/zakatara-logo.png";
import "../index.css";

const API_URL = import.meta.env.VITE_API_URL;

function LupaPassword() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [pesan, setPesan] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setPesan("");
        setError("");

        if (!email.trim()) {
            setError("Silakan masukkan alamat email.");
            return;
        }

        if (!API_URL) {
            setError("Konfigurasi alamat server belum tersedia.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                `${API_URL}/forgot-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email: email.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Gagal mengirim email."
                );
            }

            setPesan(data.message);
            setEmail("");

        } catch (err) {
            console.error("Lupa password error:", err);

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
                        <Mail size={27} />
                    </div>
                    <h2>
                        <img src={zakataraLogo} alt="ZAKATARA" />
                    </h2>
                </div>

                <div className="auth-password-heading">
                    <h1>Lupa Kata Sandi?</h1>
                    <p>
                        Jangan khawatir! Masukkan email yang terdaftar
                        pada akun ZAKATARA kamu. Kami akan mengirimkan
                        tautan untuk mengatur ulang kata sandi.
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <label htmlFor="email-reset">
                        Alamat Email
                    </label>

                    <div className="auth-password-input">
                        <Mail size={19} />
                        <input
                            id="email-reset"
                            type="email"
                            placeholder="Masukkan email kamu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    {pesan && (
                        <div className="auth-password-success">
                            {pesan}
                        </div>
                    )}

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
                        {loading ? (
                            "Mengirim..."
                        ) : (
                            <>
                                Kirim Tautan Reset
                                <Send size={17} />
                            </>
                        )}
                    </button>
                </form>

                <Link to="/login" className="auth-password-back">
                    <ArrowLeft size={17} />
                    Kembali ke halaman login
                </Link>
            </div>
        </div>
    );
}

export default LupaPassword;
