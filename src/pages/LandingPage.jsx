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

// Data Features Section
const features = [
    {
        title: "Berbasis Sistem Pakar",
        description:
            "Menggunakan aturan dan kriteria untuk menentukan kelayakan mustahik.",
        icon: iconPakar
    },
    {
        title: "Berbasis Kriteria",
        description:
            "Penilaian dilakukan berdasarkan informasi yang diberikan oleh calon mustahik.",
        icon: iconKriteria
    },
    {
        title: "Seleksi Lebih Terarah",
        description:
            "Membantu proses identifikasi calon penerima zakat agar lebih sistematis.",
        icon: iconSeleksi
    }
];

// Data Layanan ZAKATARA
const services = [
    {
        title: "Sistem Pakar Mustahiq",
        description:
            "Membantu mengidentifikasi kelayakan calon penerima zakat berdasarkan kriteria dan aturan yang telah ditentukan.",
        icon: "✦",
        link: "/register",
        button: "Cek Kelayakan",
        featured: true
    },
    {
        title: "Pembayaran Zakat",
        description:
            "Memudahkan masyarakat menunaikan zakat melalui layanan pembayaran online ZAKATARA.",
        icon: "◈",
        link: "/register",
        button: "Mulai Bayar Zakat"
    },
    {
        title: "Donasi, Infak & Sedekah",
        description:
            "Berpartisipasi dalam kegiatan berbagi dan membantu masyarakat yang membutuhkan.",
        icon: "♡",
        link: "/register",
        button: "Ikut Berdonasi"
    },
    {
        title: "Event Donasi",
        description:
            "Temukan program dan kegiatan sosial yang dapat diikuti untuk menyalurkan bantuan.",
        icon: "▦",
        link: "/register",
        button: "Ikuti Event"
    }
];

// Data Work Section
const steps = [
    {
        title: "Isi Kuesioner",
        description:
            "Mengisi formulir kuesioner dengan data calon penerima zakat yang valid."
    },
    {
        title: "Analisis Sistem",
        description:
            "Sistem menganalisis data berdasarkan aturan dan kriteria kelayakan zakat."
    },
    {
        title: "Hasil Kelayakan",
        description:
            "Sistem mengeluarkan rekomendasi tingkat kelayakan status mustahik."
    },
    {
        title: "Verifikasi & Akses",
        description:
            "Verifikasi akhir oleh pihak pengelola zakat untuk penyaluran bantuan."
    }
];

const informationCards = [
    {
        number: "01",
        title: "Apa itu Mustahiq?",
        description:
            "Pengertian lengkap tentang Mustahiq dan siapa saja orang yang berhak menerima zakat berdasarkan ketentuan syariat.",
        link: "/mustahiq"
    },
    {
        number: "02",
        title: "8 Asnaf",
        description:
            "Penjelasan 8 Golongan (Asnaf) penerima zakat mulai dari Fakir, Miskin, Amil, hingga Ibnu Sabil.",
        link: "/asnaf"
    },
    {
        number: "03",
        title: "Kriteria Mustahiq",
        description:
            "Indikator dan kriteria penilaian yang digunakan oleh sistem untuk mengukur tingkat kelayakan calon penerima.",
        link: "/kriteria"
    }
];

// Memecah teks menjadi beberapa kata untuk animasi
function SplitWords({ text }) {
    return (
        <>
            {text.split(" ").map((word, i) => (
                <span className="word-mask" aria-hidden="true" key={i}>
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

        const ctx = gsap.context(() => {
            // Animasi berjalan jika pengguna tidak mengaktifkan reduced motion
            mm.add("(prefers-reduced-motion: no-preference)", () => {

                // Animasi reveal ketika section masuk viewport
                const reveal = (targets, trigger, vars = {}, start = "top 82%") =>
                    gsap.from(targets, {
                        autoAlpha: 0,
                        y: 40,
                        duration: 0.9,
                        ease: "power3.out",
                        clearProps: "transform,opacity,visibility",
                        ...vars,
                        scrollTrigger: {
                            trigger,
                            start,
                            toggleActions: "play none none none"
                        }
                    });

                // GLOBAL: progress bar dan navbar
                gsap.to(".scroll-progress", {
                    scaleX: 1,
                    ease: "none",
                    scrollTrigger: {
                        start: 0,
                        end: "max",
                        scrub: 0.3
                    }
                });

                ScrollTrigger.create({
                    start: 80,
                    onUpdate: (self) => {
                        document
                            .querySelector(".navbar")
                            ?.classList.toggle(
                                "navbar-scrolled",
                                self.scroll() > 80
                            );
                    }
                });

                // HERO SECTION
                const heroTl = gsap.timeline({
                    defaults: { ease: "power4.out" }
                });

                heroTl
                    .from(".hero-label", {
                        y: 20,
                        autoAlpha: 0,
                        letterSpacing: "0.25em",
                        duration: 1.2
                    })
                    .from(
                        ".hero h1 .word",
                        {
                            yPercent: 110,
                            duration: 1,
                            stagger: 0.08
                        },
                        "-=0.8"
                    )
                    .from(
                        ".hero-description",
                        {
                            y: 30,
                            autoAlpha: 0,
                            duration: 0.9
                        },
                        "-=0.6"
                    )
                    .from(
                        ".hero-button",
                        {
                            y: 25,
                            autoAlpha: 0,
                            scale: 0.85,
                            duration: 0.8,
                            stagger: 0.12,
                            ease: "back.out(1.7)"
                        },
                        "-=0.5"
                    );

                // Parallax background hero
                gsap.to(".hero", {
                    backgroundPositionY: "70%",
                    ease: "none",
                    scrollTrigger: {
                        trigger: ".hero",
                        start: "top top",
                        end: "bottom top",
                        scrub: true
                    }
                });

                // Teks hero bergerak saat scroll
                gsap.to(".hero-overlay", {
                    y: -60,
                    autoAlpha: 0.15,
                    ease: "none",
                    scrollTrigger: {
                        trigger: ".hero",
                        start: "center top",
                        end: "bottom top",
                        scrub: true
                    }
                });

                // Efek magnetic pada tombol hero
                const heroBtn = document.querySelector(".hero-button");

                if (
                    heroBtn &&
                    window.matchMedia("(hover: hover)").matches
                ) {
                    const moveX = gsap.quickTo(heroBtn, "x", {
                        duration: 0.5,
                        ease: "power3"
                    });

                    const moveY = gsap.quickTo(heroBtn, "y", {
                        duration: 0.5,
                        ease: "power3"
                    });

                    const onMove = (e) => {
                        const r = heroBtn.getBoundingClientRect();

                        moveX(
                            (e.clientX - (r.left + r.width / 2)) * 0.3
                        );

                        moveY(
                            (e.clientY - (r.top + r.height / 2)) * 0.3
                        );
                    };

                    const onLeave = () => {
                        moveX(0);
                        moveY(0);
                    };

                    heroBtn.addEventListener("mousemove", onMove);
                    heroBtn.addEventListener("mouseleave", onLeave);

                    cleanups.push(() => {
                        heroBtn.removeEventListener("mousemove", onMove);
                        heroBtn.removeEventListener("mouseleave", onLeave);
                    });
                }

                // SERVICES SECTION
                reveal(
                    ".services-header > *",
                    ".services",
                    { stagger: 0.15 }
                );

                reveal(
                    ".service-card",
                    ".services-grid",
                    {
                        y: 60,
                        stagger: 0.15
                    },
                    "top 88%"
                );

                // FEATURES SECTION
                reveal(
                    ".features-text > *",
                    ".features",
                    {
                        x: -60,
                        y: 0,
                        stagger: 0.15
                    }
                );

                reveal(
                    ".features-card",
                    ".features-cards",
                    {
                        y: 70,
                        rotateX: -12,
                        transformOrigin: "50% 100%",
                        stagger: 0.18
                    },
                    "top 88%"
                );

                // Animasi ikon kartu fitur
                gsap.from(".features-card-icon", {
                    scale: 0,
                    rotate: -45,
                    duration: 0.7,
                    ease: "back.out(2)",
                    stagger: 0.18,
                    delay: 0.3,
                    scrollTrigger: {
                        trigger: ".features-cards",
                        start: "top 88%"
                    }
                });

                // STEPS SECTION
                reveal(
                    ".steps-header > *",
                    ".steps",
                    { stagger: 0.15 }
                );

                reveal(
                    ".step-item",
                    ".steps-line",
                    {
                        y: 60,
                        stagger: 0.25
                    },
                    "top 88%"
                );

                // Step aktif ketika masuk viewport
                gsap.utils.toArray(".step-item").forEach((item) => {
                    ScrollTrigger.create({
                        trigger: item,
                        start: "top 65%",
                        toggleClass: {
                            targets: item,
                            className: "is-active"
                        }
                    });
                });

                // DONOR SECTION
                reveal(
                    ".donor-content > *",
                    ".donor-section",
                    { stagger: 0.15 }
                );

                // EVENT SECTION
                reveal(
                    ".event-content > *",
                    ".event-section",
                    { stagger: 0.15 }
                );

                // INFORMATION SECTION
                reveal(
                    ".information-header > *",
                    ".information",
                    { stagger: 0.15 }
                );

                reveal(
                    ".information-card",
                    ".information-cards",
                    {
                        y: 80,
                        scale: 0.94,
                        stagger: 0.18
                    },
                    "top 88%"
                );

                // Hover tilt kartu informasi
                if (window.matchMedia("(hover: hover)").matches) {
                    gsap.utils
                        .toArray(".information-card")
                        .forEach((card) => {
                            const rotX = gsap.quickTo(
                                card,
                                "rotationX",
                                {
                                    duration: 0.5,
                                    ease: "power3"
                                }
                            );

                            const rotY = gsap.quickTo(
                                card,
                                "rotationY",
                                {
                                    duration: 0.5,
                                    ease: "power3"
                                }
                            );

                            gsap.set(card, {
                                transformPerspective: 900
                            });

                            const onMove = (e) => {
                                const r = card.getBoundingClientRect();

                                const px =
                                    (e.clientX - r.left) / r.width - 0.5;

                                const py =
                                    (e.clientY - r.top) / r.height - 0.5;

                                rotY(px * 10);
                                rotX(-py * 10);
                            };

                            const onLeave = () => {
                                rotX(0);
                                rotY(0);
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

        // Refresh posisi animasi setelah halaman dimuat
        const refresh = () => ScrollTrigger.refresh();

        window.addEventListener("load", refresh);

        return () => {
            window.removeEventListener("load", refresh);

            cleanups.forEach((fn) => fn());

            mm.revert();
            ctx.revert();
        };
    }, []);

    return (
        <div ref={pageRef}>
            <div className="scroll-progress" />

            <Navbar />

            <main>
                {/* HERO SECTION */}
                <section className="hero" id="beranda">
                    <div className="hero-overlay">
                        <p className="hero-label">
                            PLATFORM ZAKAT DAN SISTEM PAKAR ZAKATARA
                        </p>

                        <h1 aria-label="Pastikan Zakat Sampai Kepada yang Berhak">
                            <SplitWords text="Pastikan Zakat Sampai Kepada yang Berhak" />
                        </h1>

                        <p className="hero-description">
                            ZAKATARA membantu proses penentuan kelayakan calon
                            penerima zakat sekaligus memudahkan masyarakat
                            menunaikan zakat, infak, sedekah, dan donasi.
                        </p>

                        <div className="hero-actions">
                            <Link
                                to="/register"
                                className="hero-button"
                            >
                                Cek Kelayakan Mustahiq
                            </Link>

                            <Link
                                to="/register"
                                className="hero-button hero-button-secondary"
                            >
                                Bayar Zakat & Donasi
                            </Link>
                        </div>
                    </div>
                </section>

                {/* LAYANAN ZAKATARA */}
                <section className="services" id="layanan">
                    <div className="services-header">
                        <p className="services-label">
                            LAYANAN ZAKATARA
                        </p>

                        <h2>
                            Satu Platform untuk Berbagai Kebaikan
                        </h2>

                        <p>
                            ZAKATARA menyediakan layanan untuk membantu
                            proses penentuan penerima zakat serta memudahkan
                            masyarakat dalam menyalurkan zakat, infak,
                            sedekah, dan donasi.
                        </p>
                    </div>

                    <div className="services-grid">
                        {services.map((service) => (
                            <article
                                className={`service-card ${
                                    service.featured ? "service-pakar" : ""
                                }`}
                                key={service.title}
                            >
                                <span className="service-icon">
                                    {service.icon}
                                </span>

                                <h3>{service.title}</h3>

                                <p>{service.description}</p>

                                <Link to={service.link}>
                                    {service.button} →
                                </Link>
                            </article>
                        ))}
                    </div>
                </section>

                {/* FEATURES SECTION */}
                <section className="features" id="tentang">
                    <div className="features-text">
                        <p className="fea-label">
                            TENTANG SISTEM
                        </p>

                        <h2>
                            Apa itu Sistem Pakar Penentuan Mustahiq?
                        </h2>

                        <p>
                            Sistem ini merupakan aplikasi berbasis website
                            yang membantu proses penentuan kelayakan calon
                            mustahik berdasarkan kriteria penerima zakat
                            yang telah ditetapkan. Sistem menggunakan
                            pendekatan sistem pakar berbasis aturan untuk
                            membantu proses seleksi secara lebih terarah.
                        </p>
                    </div>

                    <div className="features-cards">
                        {features.map((feature) => (
                            <article
                                className="features-card"
                                key={feature.title}
                            >
                                <div className="features-card-icon">
                                    <img src={feature.icon} alt="" />
                                </div>

                                <h3>{feature.title}</h3>

                                <p>{feature.description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                {/* STEPS SECTION */}
                <section className="steps" id="cara-kerja">
                    <div className="steps-header">
                        <p className="steps-label">
                            CARA KERJA
                        </p>

                        <h2>
                            Bagaimana Sistem Menentukan Mustahik?
                        </h2>

                        <p>
                            Proses penentuan dilakukan melalui beberapa
                            tahapan berdasarkan data, kriteria, dan aturan
                            sistem pakar.
                        </p>
                    </div>

                    <div className="steps-line">
                        {steps.map((step, index) => (
                            <div
                                className="step-item"
                                key={step.title}
                            >
                                <div className="step-top">
                                    <span className="step-number">
                                        0{index + 1}
                                    </span>

                                    <span className="step-dot"></span>
                                </div>

                                <div className="steps-content">
                                    <h3>{step.title}</h3>
                                    <p>{step.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* AJAKAN UNTUK PEMBERI */}
                <section className="donor-section" id="pemberi">
                    <div className="donor-content">
                        <p className="donor-label">
                            UNTUK PARA MUZAKKI
                        </p>

                        <h2>
                            Tunaikan Zakat dan Tebarkan Kebaikan
                            Bersama ZAKATARA
                        </h2>

                        <p>
                            Buat akun sebagai Pemberi Zakat untuk menikmati
                            layanan pembayaran zakat, mengikuti donasi,
                            serta berpartisipasi dalam berbagai event sosial.
                        </p>

                        <Link
                            to="/register"
                            className="donor-button"
                        >
                            Daftar sebagai Pemberi →
                        </Link>
                    </div>
                </section>

                {/* EVENT DONASI */}
                <section className="event-section" id="event">
                    <div className="event-content">
                        <p className="event-label">
                            PROGRAM KEBAIKAN
                        </p>

                        <h2>
                            Mari Berbagi Kebaikan Melalui Event Donasi
                        </h2>

                        <p>
                            Ikuti berbagai kegiatan dan program donasi
                            melalui ZAKATARA. Daftarkan akun sebagai Pemberi
                            untuk mengakses layanan donasi dan berpartisipasi
                            dalam event yang tersedia.
                        </p>

                        <Link
                            to="/register"
                            className="event-button"
                        >
                            Mulai Berpartisipasi →
                        </Link>
                    </div>
                </section>

                {/* INFORMATION SECTION */}
                <section className="information" id="informasi">
                    <div className="information-header">
                        <p className="information-label">
                            INFORMASI
                        </p>

                        <h2>
                            Kenali Lebih Lanjut tentang Zakat dan
                            Penerima Zakat yang Berhak
                        </h2>

                        <p>
                            Informasi penting seputar zakat, mustahiq,
                            dan proses penentuan kelayakan yang perlu
                            Anda ketahui.
                        </p>
                    </div>

                    <div className="information-cards">
                        {informationCards.map((card) => (
                            <Link
                                to={card.link}
                                className="information-card"
                                key={card.number}
                            >
                                <span className="information-number">
                                    {card.number}
                                </span>

                                <h3>{card.title}</h3>

                                <p>{card.description}</p>

                                <span className="information-link">
                                    Pelajari Selengkapnya →
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}

export default LandingPage;
