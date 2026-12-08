import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    CalendarDays,
    MapPin,
    ArrowRight,
    X,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import "../index.css";

gsap.registerPlugin(ScrollTrigger);

const API_URL = "http://localhost:5000/api";
const SERVER_URL = "http://localhost:5000";

// ==========================================
// FUNGSI BANTU
// ==========================================

const formatTanggal = (tanggal) => {
    if (!tanggal) return "Tanggal belum ditentukan";

    return new Date(tanggal + "T00:00:00").toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

const formatRupiah = (nominal) => {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(nominal || 0));
};

const getGambarEvent = (gambar) => {
    if (!gambar) return "/images/event-default.png";
    if (gambar.startsWith("http")) return gambar;
    if (gambar.startsWith("/uploads/")) return `${SERVER_URL}${gambar}`;
    return gambar;
};

// Teks angka yang ditampilkan saat animasi hitung (count-up)
const teksAngka = (tipe, nilai) => {
    if (tipe === "uang") return formatRupiah(nilai);
    return `${Math.round(nilai)}% terkumpul`;
};

// Memecah judul jadi per kata untuk efek reveal
function SplitWords({ text }) {
    return (
        <>
            {text.split(" ").map((kata, i) => (
                <span className="word-mask" aria-hidden="true" key={i}>
                    <span className="word">{kata}&nbsp;</span>
                </span>
            ))}
        </>
    );
}

function DaftarEvent() {
    const [dataEvent, setDataEvent] = useState([]);
    const [kataKunci, setKataKunci] = useState("");
    const [kategori, setKategori] = useState("Semua Kategori");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const pageRef = useRef(null);

    // ==========================================
    // AMBIL DATA EVENT DARI BACKEND
    // ==========================================

    useEffect(() => {
        const controller = new AbortController();

        const ambilDataEvent = async () => {
            try {
                const response = await fetch(`${API_URL}/event`, {
                    signal: controller.signal,
                });
                const hasil = await response.json();

                if (!response.ok) {
                    throw new Error(
                        hasil.message || "Gagal mengambil data event."
                    );
                }

                setDataEvent(hasil.data || []);

            } catch (err) {
                if (err.name === "AbortError") return;

                console.error("Gagal mengambil event:", err);
                setError(err.message);

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        ambilDataEvent();

        return () => controller.abort();
    }, []);

    // ==========================================
    // FILTER EVENT
    // ==========================================

    const eventFilter = dataEvent.filter((event) => {
        const cocokNama = (event.nama_event || "")
            .toLowerCase()
            .includes(kataKunci.toLowerCase());

        const cocokKategori =
            kategori === "Semua Kategori" ||
            event.kategori === kategori;

        return cocokNama && cocokKategori;
    });

    // Animasi kartu hanya diulang kalau isi daftar benar-benar berubah
    const daftarKey = eventFilter.map((event) => event.id_event).join(",");

    // ==========================================
    // ANIMASI 1: HEADER DAN FILTER (SEKALI SAJA)
    // ==========================================

    useEffect(() => {
        const mm = gsap.matchMedia();
        const q = gsap.utils.selector(pageRef);

        mm.add("(prefers-reduced-motion: no-preference)", () => {
            gsap.timeline({ defaults: { ease: "power4.out" } })
                .from(q(".daftar-event-header h1 .word"), {
                    yPercent: 110,
                    duration: 1,
                    stagger: 0.1
                })
                .from(q(".daftar-event-header p"), {
                    y: 24,
                    autoAlpha: 0,
                    duration: 0.8
                }, "-=0.6")
                .from(q(".daftar-event-filter"), {
                    y: 30,
                    autoAlpha: 0,
                    duration: 0.8
                }, "-=0.5");
        });

        return () => mm.revert();
    }, []);

    // ==========================================
    // ANIMASI 2: KARTU EVENT (SETIAP DAFTAR BERUBAH)
    // ==========================================

    useEffect(() => {
        if (loading) return;

        const mm = gsap.matchMedia();
        const q = gsap.utils.selector(pageRef);

        mm.add("(prefers-reduced-motion: no-preference)", () => {
            const cards = q(".daftar-event-card");

            if (cards.length === 0) {
                gsap.from(q(".event-empty"), {
                    y: 30,
                    autoAlpha: 0,
                    scale: 0.96,
                    duration: 0.7,
                    ease: "power3.out"
                });
                return;
            }

            // Kartu masuk bergantian saat muncul di layar
            gsap.set(cards, { y: 50, autoAlpha: 0 });

            ScrollTrigger.batch(cards, {
                start: "top 90%",
                once: true,
                onEnter: (batch) => {
                    gsap.to(batch, {
                        y: 0,
                        autoAlpha: 1,
                        duration: 0.8,
                        stagger: 0.12,
                        ease: "power3.out",
                        overwrite: true,
                        clearProps: "transform,opacity,visibility"
                    });
                }
            });

            // Gambar bergeser pelan di dalam kartu saat di-scroll (parallax)
            q(".daftar-event-image img").forEach((gambar) => {
                gsap.set(gambar, { scale: 1.18 });

                gsap.fromTo(
                    gambar,
                    { yPercent: -6 },
                    {
                        yPercent: 6,
                        ease: "none",
                        scrollTrigger: {
                            trigger: gambar.closest(".daftar-event-card"),
                            start: "top bottom",
                            end: "bottom top",
                            scrub: true
                        }
                    }
                );
            });

            // Progress bar terisi
            q(".event-progress-fill").forEach((bar) => {
                gsap.fromTo(
                    bar,
                    { width: "0%" },
                    {
                        width: `${bar.dataset.progress || 0}%`,
                        duration: 1.4,
                        ease: "power3.out",
                        scrollTrigger: {
                            trigger: bar,
                            start: "top 92%",
                            once: true
                        }
                    }
                );
            });

            // Angka dana dan persen naik dari 0 (count-up)
            q("[data-count]").forEach((el) => {
                const tujuan = Number(el.dataset.count || 0);
                const tipe = el.dataset.type;
                const angka = { nilai: 0 };

                el.textContent = teksAngka(tipe, 0);

                gsap.to(angka, {
                    nilai: tujuan,
                    duration: 1.4,
                    ease: "power3.out",
                    onUpdate: () => {
                        el.textContent = teksAngka(tipe, angka.nilai);
                    },
                    scrollTrigger: {
                        trigger: el,
                        start: "top 92%",
                        once: true
                    }
                });
            });
        });

        return () => {
            mm.revert();

            // Kembalikan angka ke nilai akhir kalau animasi terputus di tengah
            pageRef.current
                ?.querySelectorAll("[data-count]")
                .forEach((el) => {
                    el.textContent = teksAngka(
                        el.dataset.type,
                        Number(el.dataset.count || 0)
                    );
                });
        };
    }, [loading, daftarKey]);


    // ==========================================
    // TAMPILAN HALAMAN
    // ==========================================

    return (
        <div
            className="daftar-event-page"
            ref={pageRef}
        >

            {/* HEADER */}

            <section className="daftar-event-header">
                <h1 aria-label="Daftar Event">
                    <SplitWords text="Daftar Event" />
                </h1>

                <p>
                    Temukan berbagai kegiatan sosial dan program
                    kebaikan bersama ZAKATARA.
                </p>
            </section>


            {/* SEARCH DAN FILTER */}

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

                    {kataKunci && (
                        <button
                            type="button"
                            className="event-search-clear"
                            aria-label="Hapus pencarian"
                            onClick={() => setKataKunci("")}
                        >
                            <X size={16} />
                        </button>
                    )}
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


            {/* DAFTAR EVENT */}

            <section className="daftar-event-list">

                {loading ? (

                    [1, 2, 3].map((item) => (
                        <div className="event-skeleton" key={item}>
                            <div className="event-skeleton-image" />
                            <div className="event-skeleton-line short" />
                            <div className="event-skeleton-line" />
                            <div className="event-skeleton-line" />
                        </div>
                    ))

                ) : error ? (

                    <div className="event-empty">
                        <h3>Terjadi Kesalahan</h3>
                        <p>{error}</p>
                    </div>

                ) : eventFilter.length > 0 ? (

                    eventFilter.map((event) => {

                        const target = Number(
                            event.target_dana || 0
                        );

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

                                {/* GAMBAR EVENT */}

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


                                {/* KONTEN EVENT */}

                                <div className="daftar-event-content">

                                    <span className="event-category-badge">
                                        {event.kategori || "Umum"}
                                    </span>

                                    <h3>
                                        {event.nama_event}
                                    </h3>


                                    {/* INFORMASI EVENT */}

                                    <div className="event-information">

                                        <span>
                                            <CalendarDays size={16} />

                                            {formatTanggal(
                                                event.tanggal_event
                                            )}
                                        </span>

                                        <span>
                                            <MapPin size={16} />

                                            {event.lokasi ||
                                                "Lokasi belum ditentukan"}
                                        </span>

                                    </div>


                                    {/* PROGRESS DONASI */}

                                    <div className="event-progress">

                                        <div className="event-progress-info">

                                            <strong
                                                data-count={terkumpul}
                                                data-type="uang"
                                            >
                                                {formatRupiah(terkumpul)}
                                            </strong>

                                            <span>
                                                Target {formatRupiah(target)}
                                            </span>

                                        </div>

                                        <div className="event-progress-track">

                                            <div
                                                className="event-progress-fill"
                                                data-progress={progress}
                                                style={{
                                                    width: `${progress}%`
                                                }}
                                            />

                                        </div>

                                        <small
                                            data-count={progress}
                                            data-type="persen"
                                        >
                                            {progress.toFixed(0)}% terkumpul
                                        </small>

                                    </div>


                                    {/* DETAIL EVENT */}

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
