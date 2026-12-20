import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

import iconPakar from "../assets/pakar-logo.png";
import iconKriteria from "../assets/kriteria-logo.png";
import iconSeleksi from "../assets/seleksi-logo.png";

gsap.registerPlugin(ScrollTrigger);

const features = [
    {
        title: "Berbasis Sistem Pakar",
        description: "Menggunakan aturan dan kriteria untuk membantu menentukan kelayakan mustahik.",
        icon: iconPakar
    },
    {
        title: "Berbasis Kriteria",
        description: "Penilaian dilakukan berdasarkan informasi yang diberikan oleh calon mustahik.",
        icon: iconKriteria
    },
    {
        title: "Seleksi Lebih Terarah",
        description: "Membantu proses identifikasi calon penerima zakat agar lebih sistematis.",
        icon: iconSeleksi
    }
];

const services = [
    {
        title: "Sistem Pakar Mustahiq",
        description: "Membantu mengidentifikasi kelayakan calon penerima zakat berdasarkan kriteria dan aturan yang telah ditentukan.",
        icon: "✦",
        featured: true
    },
    {
        title: "Pembayaran Zakat",
        description: "Memudahkan masyarakat menunaikan zakat melalui layanan pembayaran online ZAKATARA.",
        icon: "▤"
    },
    {
        title: "Donasi, Infak & Sedekah",
        description: "Berpartisipasi dalam kegiatan berbagi dan membantu masyarakat yang membutuhkan.",
        icon: "♥"
    },
    {
        title: "Event Donasi",
        description: "Temukan program dan kegiatan sosial yang dapat diikuti untuk menyalurkan bantuan.",
        icon: "▦"
    }
];

const steps = [
    {
        title: "Isi Kuesioner",
        description: "Mengisi formulir kuesioner dengan data calon penerima zakat yang valid."
    },
    {
        title: "Analisis Sistem",
        description: "Sistem menganalisis data berdasarkan aturan dan kriteria kelayakan zakat."
    },
    {
        title: "Hasil Kelayakan",
        description: "Sistem mengeluarkan rekomendasi tingkat kelayakan status mustahik."
    },
    {
        title: "Verifikasi & Akses",
        description: "Verifikasi akhir oleh pihak pengelola zakat untuk penyaluran bantuan."
    }
];

const informationCards = [
    {
        number: "01",
        title: "Apa itu Mustahiq?",
        description: "Pengertian lengkap tentang Mustahiq dan siapa saja orang yang berhak menerima zakat berdasarkan ketentuan syariat.",
        link: "/mustahiq",
        icon: "▤"
    },
    {
        number: "02",
        title: "8 Asnaf",
        description: "Penjelasan 8 Golongan (Asnaf) penerima zakat mulai dari Fakir, Miskin, Amil, hingga Ibnu Sabil.",
        link: "/asnaf",
        icon: "♧"
    },
    {
        number: "03",
        title: "Kriteria Mustahiq",
        description: "Indikator dan kriteria penilaian yang digunakan oleh sistem untuk mengukur tingkat kelayakan calon penerima.",
        link: "/kriteria",
        icon: "⚖"
    }
];

function SplitWords({ text }) {
    return (
        <>
            {text.split(" ").map((word, index) => (
                <span
                    className="word-mask"
                    aria-hidden="true"
                    key={`${word}-${index}`}
                >
                    <span className="word">{word}&nbsp;</span>
                </span>
            ))}
        </>
    );
}

function LandingPage() {
    const pageRef = useRef(null);

    useEffect(() => {
        const mm = gsap.matchMedia();
        const cleanups = [];
        let isUnmounted = false;

        const ctx = gsap.context(() => {
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                // Reusable scroll reveal animation
                const reveal = (targets, trigger, vars = {}, start = "top 85%") => {
                    gsap.from(targets, {
                        autoAlpha: 0,
                        y: 35,
                        duration: 0.8,
                        stagger: 0.12,
                        ease: "power3.out",
                        clearProps: "transform,opacity,visibility",
                        ...vars,
                        scrollTrigger: {
                            trigger,
                            start,
                            toggleActions: "play none none none"
                        }
                    });
                };

                // Scroll progress bar
                gsap.to(".scroll-progress", {
                    scaleX: 1,
                    ease: "none",
                    scrollTrigger: {
                        start: 0,
                        end: "max",
                        scrub: 0.3
                    }
                });

                // Navbar shadow after scrolling past the threshold
                const navbar = pageRef.current?.querySelector(".navbar");

                if (navbar) {
                    ScrollTrigger.create({
                        start: 80,
                        end: "max",
                        toggleClass: {
                            targets: navbar,
                            className: "navbar-scrolled"
                        }
                    });
                }

                // Hero intro timeline (starts after fonts are ready)
                const heroTimeline = gsap.timeline({
                    paused: true,
                    defaults: { ease: "power4.out" }
                });

                heroTimeline
                    .from(".hero-label", {
                        y: 18,
                        autoAlpha: 0,
                        duration: 0.7
                    })
                    .from(".hero h1 .word", {
                        yPercent: 110,
                        duration: 0.8,
                        stagger: 0.045
                    }, "-=0.4")
                    .from(".hero-description", {
                        y: 22,
                        autoAlpha: 0,
                        duration: 0.7
                    }, "-=0.45")
                    .from(".hero-actions .hero-button", {
                        y: 18,
                        autoAlpha: 0,
                        duration: 0.6,
                        stagger: 0.1
                    }, "-=0.35");

                const fontsReady = document.fonts?.ready ?? Promise.resolve();
                const fontsTimeout = new Promise((resolve) => setTimeout(resolve, 1500));

                Promise.race([fontsReady, fontsTimeout]).then(() => {
                    if (!isUnmounted) {
                        heroTimeline.play();
                    }
                });

                // Hero background parallax (transform only)
                gsap.to(".hero-bg", {
                    yPercent: 8,
                    ease: "none",
                    scrollTrigger: {
                        trigger: ".hero",
                        start: "top top",
                        end: "bottom top",
                        scrub: true
                    }
                });

                // Section reveals
                reveal(".services-header > *", ".services", { y: 25 });

                reveal(
                    ".service-card",
                    ".services-grid",
                    { y: 45, stagger: 0.12 },
                    "top 90%"
                );

                reveal(".features-text > *", ".features", {
                    x: -35,
                    y: 0,
                    stagger: 0.12
                });

                reveal(
                    ".features-card",
                    ".features-cards",
                    { y: 45, stagger: 0.15 },
                    "top 90%"
                );

                reveal(".steps-header > *", ".steps", {
                    y: 25,
                    stagger: 0.12
                });

                reveal(
                    ".step-item",
                    ".steps-line",
                    { y: 35, stagger: 0.16 },
                    "top 90%"
                );

                reveal(".donor-copy > *", ".donor-section", {
                    x: 25,
                    y: 0,
                    stagger: 0.1
                });

                reveal(".event-visual, .event-copy > *", ".event-section", {
                    y: 30,
                    stagger: 0.12
                });

                reveal(".information-header > *", ".information", {
                    y: 25,
                    stagger: 0.12
                });

                reveal(
                    ".information-card",
                    ".information-cards",
                    {
                        y: 45,
                        stagger: 0.14,
                        clearProps: "opacity,visibility"
                    },
                    "top 90%"
                );

                // Active state for step items
                gsap.utils.toArray(".step-item").forEach((item) => {
                    ScrollTrigger.create({
                        trigger: item,
                        start: "top 70%",
                        toggleClass: {
                            targets: item,
                            className: "is-active"
                        }
                    });
                });

                // Tilt and lift effect for information cards (hover devices only)
                if (window.matchMedia("(hover: hover)").matches) {
                    gsap.utils.toArray(".information-card").forEach((card) => {
                        const quickOptions = { duration: 0.4, ease: "power3" };

                        const rotateX = gsap.quickTo(card, "rotationX", quickOptions);
                        const rotateY = gsap.quickTo(card, "rotationY", quickOptions);
                        const lift = gsap.quickTo(card, "yPercent", quickOptions);

                        gsap.set(card, { transformPerspective: 900 });

                        const onMove = (event) => {
                            const rect = card.getBoundingClientRect();
                            const x = (event.clientX - rect.left) / rect.width - 0.5;
                            const y = (event.clientY - rect.top) / rect.height - 0.5;

                            rotateY(x * 7);
                            rotateX(-y * 7);
                            lift(-2);
                        };

                        const onLeave = () => {
                            rotateX(0);
                            rotateY(0);
                            lift(0);
                        };

                        card.addEventListener("mousemove", onMove);
                        card.addEventListener("mouseleave", onLeave);

                        cleanups.push(() => {
                            card.removeEventListener("mousemove", onMove);
                            card.removeEventListener("mouseleave", onLeave);
                        });
                    });
                }
            });
        }, pageRef);

        const refresh = () => ScrollTrigger.refresh();

        window.addEventListener("load", refresh);

        return () => {
            isUnmounted = true;
            window.removeEventListener("load", refresh);
            cleanups.forEach((cleanup) => cleanup());
            mm.revert();
            ctx.revert();
        };
    }, []);

    return (
        <div ref={pageRef} className="landing-page">
            <div className="scroll-progress" />

            <Navbar />

            <main>
                {/* HERO */}
                <section className="hero" id="beranda">
                    <div className="hero-bg" aria-hidden="true" />

                    <div className="hero-overlay">
                        <p className="hero-label">
                            PLATFORM ZAKAT DAN SISTEM PAKAR ZAKATARA
                        </p>

                        <h1 aria-label="Pastikan Zakat Sampai Kepada yang Berhak">
                            <SplitWords text="Pastikan Zakat Sampai Kepada yang Berhak" />
                        </h1>

                        <p className="hero-description">
                            ZAKATARA membantu proses penentuan kelayakan calon penerima zakat sekaligus memudahkan masyarakat menunaikan zakat, infak, sedekah, dan donasi.
                        </p>

                        <div className="hero-actions">
                            <Link
                                to="/register/mustahiq"
                                className="hero-button"
                            >
                                Cek Kelayakan Mustahiq <span>→</span>
                            </Link>

                            <Link
                                to="/register/muzakki"
                                className="hero-button hero-button-secondary"
                            >
                                Mulai Berbagi <span>→</span>
                            </Link>
                        </div>
                    </div>

                    <div className="hero-wave" aria-hidden="true" />
                </section>

                {/* LAYANAN */}
                <section className="services" id="layanan">
                    <div className="services-header">
                        <p className="services-label">LAYANAN ZAKATARA</p>

                        <h2>Satu Platform untuk Berbagai Kebaikan</h2>

                        <p>
                            ZAKATARA menyediakan layanan untuk membantu proses penentuan penerima zakat serta memudahkan masyarakat dalam menyalurkan zakat, infak, sedekah, dan donasi.
                        </p>
                    </div>

                    <div className="services-grid">
                        {services.map((service) => (
                            <article
                                className={`service-card ${service.featured ? "service-pakar" : ""}`}
                                key={service.title}
                            >
                                <span className="service-icon" aria-hidden="true">
                                    {service.icon}
                                </span>

                                {service.featured && (
                                    <span className="service-badge">
                                        Unggulan
                                    </span>
                                )}

                                <h3>{service.title}</h3>

                                <p>{service.description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                {/* TENTANG SISTEM */}
                <section className="features" id="tentang">
                    <div className="features-text">
                        <p className="fea-label">TENTANG SISTEM</p>

                        <h2>Apa itu Sistem Pakar Penentuan Mustahiq?</h2>

                        <p>
                            Sistem ini merupakan aplikasi berbasis website yang membantu proses penentuan kelayakan calon mustahik berdasarkan kriteria penerima zakat yang telah ditetapkan. Sistem menggunakan pendekatan sistem pakar berbasis aturan untuk membantu proses seleksi secara lebih terarah.
                        </p>
                    </div>

                    <div className="features-cards">
                        {features.map((feature) => (
                            <article className="features-card" key={feature.title}>
                                <div className="features-card-icon">
                                    <img src={feature.icon} alt="" />
                                </div>

                                <h3>{feature.title}</h3>

                                <p>{feature.description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                {/* CARA KERJA */}
                <section className="steps" id="cara-kerja">
                    <div className="steps-header">
                        <p className="steps-label">CARA KERJA</p>

                        <h2>Bagaimana Sistem Menentukan Mustahik?</h2>

                        <p>
                            Proses penentuan dilakukan melalui beberapa tahapan berdasarkan data, kriteria, dan aturan sistem pakar.
                        </p>
                    </div>

                    <div className="steps-line">
                        {steps.map((step, index) => (
                            <div className="step-item" key={step.title}>
                                <div className="step-top">
                                    <span className="step-number">
                                        0{index + 1}
                                    </span>

                                    <span className="step-dot" />
                                </div>

                                <div className="steps-content">
                                    <h3>{step.title}</h3>

                                    <p>{step.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* AJAKAN PEMBERI */}
                <section className="donor-section" id="pemberi">
                    <div className="donor-banner">
                        <div className="donor-illustration" aria-hidden="true">
                            🤲
                        </div>

                        <div className="donor-copy">
                            <p className="donor-label">
                                UNTUK PARA MUZAKKI
                            </p>

                            <h2>
                                Tunaikan Zakat dan Tebarkan Kebaikan Bersama ZAKATARA
                            </h2>

                            <p>
                                Buat akun sebagai Pemberi Zakat untuk menikmati layanan pembayaran zakat, mengikuti donasi, serta berpartisipasi dalam berbagai event sosial.
                            </p>
                        </div>

                        <Link
                            to="/register/muzakki"
                            className="donor-button"
                        >
                            Daftar sebagai Pemberi <span>→</span>
                        </Link>
                    </div>
                </section>

                {/* EVENT DONASI */}
                <section className="event-section" id="event">
                    <div className="event-visual" aria-hidden="true">
                        <span className="event-heart">♥</span>
                        <span className="event-hands">🤲</span>
                    </div>

                    <div className="event-copy">
                        <p className="event-label">PROGRAM KEBAIKAN</p>

                        <h2>Mari Berbagi Kebaikan Melalui Event Donasi</h2>

                        <p>
                            Ikuti berbagai kegiatan dan program donasi melalui ZAKATARA. Daftarkan akun sebagai Pemberi untuk mengakses layanan donasi dan berpartisipasi dalam event yang tersedia.
                        </p>

                        <Link
                            to="/register/muzakki"
                            className="event-button"
                        >
                            Mulai Berpartisipasi <span>→</span>
                        </Link>
                    </div>
                </section>

                {/* INFORMASI */}
                <section className="information" id="informasi">
                    <div className="information-layout">
                        <div className="information-header">
                            <p className="information-label">INFORMASI</p>

                            <h2>
                                Kenali Lebih Lanjut tentang Zakat dan Penerima Zakat yang Berhak
                            </h2>

                            <p>
                                Informasi penting seputar zakat, mustahiq, dan proses penentuan kelayakan yang perlu Anda ketahui.
                            </p>
                        </div>

                        <div className="information-cards">
                            {informationCards.map((card) => (
                                <Link
                                    to={card.link}
                                    className="information-card"
                                    key={card.number}
                                >
                                    <div className="information-card-top">
                                        <span className="information-number">
                                            {card.number}
                                        </span>

                                        <span
                                            className="information-card-icon"
                                            aria-hidden="true"
                                        >
                                            {card.icon}
                                        </span>
                                    </div>

                                    <h3>{card.title}</h3>

                                    <p>{card.description}</p>

                                    <span className="information-link">
                                        Pelajari Selengkapnya <span>→</span>
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}

export default LandingPage;
