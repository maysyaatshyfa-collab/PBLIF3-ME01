
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import asnafImage from "../assets/8asnaf.png";

function AsnafPage() {
    const asnaf = [
        {
            number: "01",
            title: "Fakir",
            description:
                "Mereka yang hampir tidak memiliki apa-apa sehingga tidak mampu memenuhi kebutuhan pokok hidup."
        },
        {
            number: "02",
            title: "Miskin",
            description:
                "Mereka yang memiliki harta atau penghasilan, tetapi tidak cukup untuk memenuhi kebutuhan dasar kehidupan."
        },
        {
            number: "03",
            title: "Amil",
            description:
                "Mereka yang bertugas mengumpulkan, mengelola, mencatat, dan mendistribusikan zakat."
        },
        {
            number: "04",
            title: "Mualaf",
            description:
                "Mereka yang baru masuk Islam dan membutuhkan bantuan untuk menguatkan keimanan dalam tauhid dan syariah."
        },
        {
            number: "05",
            title: "Riqab",
            description:
                "Budak atau hamba sahaya yang ingin memerdekakan dirinya dari perbudakan."
        },
        {
            number: "06",
            title: "Gharimin",
            description:
                "Mereka yang memiliki utang untuk memenuhi kebutuhan hidup dalam mempertahankan jiwa dan kehormatannya, serta tidak mampu melunasinya."
        },
        {
            number: "07",
            title: "Fisabilillah",
            description:
                "Mereka yang berjuang di jalan Allah melalui berbagai kegiatan, seperti dakwah, jihad, dan kegiatan lainnya sesuai ketentuan syariat."
        },
        {
            number: "08",
            title: "Ibnu Sabil",
            description:
                "Musafir yang kehabisan biaya dalam perjalanan untuk melakukan ketaatan kepada Allah dan membutuhkan bantuan untuk melanjutkan perjalanannya."
        }
    ];

    return (
        <>
            <Navbar />

            <main className="information-detail">
                <div className="detail-wrapper">

                    {/* Gambar */}
                    <div className="detail-image-wrapper">
                        <img
                            src={asnafImage}
                            alt="Ilustrasi 8 Asnaf"
                            className="detail-image"
                        />
                    </div>

                    {/* Isi */}
                    <div className="detail-content">
                        <span className="detail-number">02</span>

                        <h1>8 Asnaf</h1>

                        <p className="detail-description">
                            Sebagai instrumen yang masuk dalam salah satu
                            Rukun Islam, zakat tentu saja memiliki aturan
                            mengikat dari segi ilmu fiqihnya, salah satu
                            di antaranya adalah kepada siapa zakat diberikan.
                        </p>

                        <p className="detail-description">
                            Dalam QS. At-Taubah ayat 60, Allah memberikan
                            ketentuan bahwa ada delapan golongan orang yang
                            berhak menerima zakat, yaitu sebagai berikut:
                        </p>

                        <div className="detail-sections">
                            {asnaf.map((item) => (
                                <div
                                    className="detail-section"
                                    key={item.number}
                                >
                                    <h3>
                                        {item.number}. {item.title}
                                    </h3>

                                    <p>{item.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </main>

            {/* Footer */}
            <Footer />
        </>
    );
}

export default AsnafPage;
