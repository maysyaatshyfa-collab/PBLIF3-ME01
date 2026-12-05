import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    CalendarDays,
    MapPin,
    ArrowRight,
} from "lucide-react";

import "../index.css";

const API_URL = "http://localhost:5000/api";
const SERVER_URL = "http://localhost:5000";

function DaftarEvent() {
    const [dataEvent, setDataEvent] = useState([]);
    const [kataKunci, setKataKunci] = useState("");
    const [kategori, setKategori] = useState("Semua Kategori");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // AMBIL DATA EVENT DARI BACKEND
    useEffect(() => {
        const ambilDataEvent = async () => {
            try {
                const response = await fetch(`${API_URL}/event`);
                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message || "Gagal mengambil data event."
                    );
                }

                setDataEvent(hasil.data || []);
            } catch (error) {
                console.error("Gagal mengambil event:", error);
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        ambilDataEvent();
    }, []);

    // FILTER EVENT
    const eventFilter = dataEvent.filter((event) => {
        const cocokNama = (event.nama_event || "")
            .toLowerCase()
            .includes(kataKunci.toLowerCase());

        const cocokKategori =
            kategori === "Semua Kategori" ||
            event.kategori === kategori;

        return cocokNama && cocokKategori;
    });

    // FORMAT TANGGAL
    const formatTanggal = (tanggal) => {
        if (!tanggal) return "Tanggal belum ditentukan";

        return new Date(tanggal + "T00:00:00").toLocaleDateString(
            "id-ID",
            {
                day: "numeric",
                month: "long",
                year: "numeric",
            }
        );
    };

    // FORMAT RUPIAH
    const formatRupiah = (nominal) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(Number(nominal || 0));
    };

    // ALAMAT GAMBAR EVENT
    const getGambarEvent = (gambar) => {
        if (!gambar) {
            return "/images/event-default.png";
        }

        // Jika gambar sudah berupa URL lengkap
        if (gambar.startsWith("http")) {
            return gambar;
        }

        // Jika gambar berasal dari folder backend
        if (gambar.startsWith("/uploads/")) {
            return `${SERVER_URL}${gambar}`;
        }

        // Jika gambar berasal dari folder public frontend
        return gambar;
    };

    return (
        <div className="daftar-event-page">

            <section className="daftar-event-header">
                <h1>Daftar Event</h1>
                <p>
                    Temukan berbagai kegiatan sosial dan program
                    kebaikan bersama ZAKATARA.
                </p>
            </section>

            <section className="daftar-event-filter">
                <div className="event-search">
                    <Search size={20} />

                    <input
                        type="text"
                        placeholder="Cari nama event..."
                        value={kataKunci}
                        onChange={(e) =>
                            setKataKunci(e.target.value)
                        }
                    />
                </div>

                <select
                    className="event-category-select"
                    value={kategori}
                    onChange={(e) =>
                        setKategori(e.target.value)
                    }
                >
                    <option>Semua Kategori</option>
                    <option>Sosial</option>
                    <option>Pendidikan</option>
                    <option>Kemanusiaan</option>
                    <option>Keagamaan</option>
                </select>
            </section>

            <section className="daftar-event-list">

                {loading ? (
                    <p>Memuat daftar event...</p>
                ) : error ? (
                    <p>{error}</p>
                ) : eventFilter.length > 0 ? (
                    eventFilter.map((event) => {
                        const target = Number(event.target_dana || 0);
                        const terkumpul = Number(
                            event.dana_terkumpul || 0
                        );

                        const progress = target > 0
                            ? Math.min(
                                (terkumpul / target) * 100,
                                100
                            )
                            : 0;

                        return (
                            <article
                                className="daftar-event-card"
                                key={event.id_event}
                            >
                                <div className="daftar-event-image">
                                    <img
                                        src={getGambarEvent(event.gambar)}
                                        alt={event.nama_event}
                                        loading="lazy"
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src =
                                                "/images/event-default.png";
                                        }}
                                    />
                                </div>

                                <div className="daftar-event-content">

                                    <span className="event-category-badge">
                                        {event.kategori || "Umum"}
                                    </span>

                                    <h3>{event.nama_event}</h3>

                                    <div className="event-information">
                                        <span>
                                            <CalendarDays size={16} />
                                            {formatTanggal(event.tanggal_event)}
                                        </span>

                                        <span>
                                            <MapPin size={16} />
                                            {event.lokasi ||
                                                "Lokasi belum ditentukan"}
                                        </span>
                                    </div>

                                    <div className="event-progress">
                                        <div className="event-progress-info">
                                            <strong>
                                                {formatRupiah(terkumpul)}
                                            </strong>

                                            <span>
                                                Target {formatRupiah(target)}
                                            </span>
                                        </div>

                                        <div className="event-progress-track">
                                            <div
                                                className="event-progress-fill"
                                                style={{
                                                    width: `${progress}%`,
                                                }}
                                            />
                                        </div>

                                        <small>
                                            {progress.toFixed(0)}% terkumpul
                                        </small>
                                    </div>

                                    <Link
                                        to={`/detailevent/${event.id_event}`}
                                        className="event-detail-link"
                                    >
                                        Lihat Detail
                                        <ArrowRight size={16} />
                                    </Link>

                                </div>
                            </article>
                        );
                    })
                ) : (
                    <div className="event-empty">
                        <Search size={35} />
                        <h3>Event Tidak Ditemukan</h3>
                        <p>
                            Belum ada event yang sesuai dengan
                            pencarian atau kategori tersebut.
                        </p>
                    </div>
                )}

            </section>
        </div>
    );
}

export default DaftarEvent;
