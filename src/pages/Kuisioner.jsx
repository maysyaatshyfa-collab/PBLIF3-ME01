import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const API_URL = import.meta.env.VITE_API_URL;
const QUESTIONS_PER_PAGE = 5;
const NIK_STORAGE_KEY = "zakatara_nik_penerima";

async function readResponse(response, actionName) {
    const responseText = await response.text();

    console.log(`[${actionName}] Status:`, response.status);
    console.log(`[${actionName}] Respons:`, responseText);

    let result;

    try {
        result = responseText ? JSON.parse(responseText) : {};
    } catch {
        throw new Error(
            `Respons server saat ${actionName} bukan JSON.`
        );
    }

    if (!response.ok) {
        throw new Error(
            result.message || `Gagal ${actionName}.`
        );
    }

    return result;
}

function normalisasiTipe(tipe) {
    const tipeJawaban = String(tipe || "")
        .trim()
        .toLowerCase();

    const tipeMap = {
        pilihan: "radio",
        radio: "radio",
        dropdown: "dropdown",
        checkbox: "checkbox",
        singkat: "text",
        text: "text",
        paragraf: "textarea",
        angka: "number",
        nominal: "number",
        number: "number",
        tanggal: "date",
        waktu: "time",
        skala: "number",
        file: "file",
    };

    return tipeMap[tipeJawaban] || tipeJawaban;
}

function jawabanSudahDiisi(value) {
    if (Array.isArray(value)) {
        return value.length > 0;
    }

    return (
        value !== undefined &&
        value !== null &&
        String(value).trim() !== ""
    );
}

function nilaiAktif(value) {
    return (
        value === true ||
        value === 1 ||
        ["1", "true", "ya", "yes"].includes(
            String(value ?? "").trim().toLowerCase()
        )
    );
}

function parseOptions(options) {
    if (typeof options === "string") {
        try {
            options = JSON.parse(options);
        } catch {
            return [];
        }
    }

    return Array.isArray(options) ? options : [];
}

function jawabanMemerlukanBukti(question, answer) {
    if (
        !question ||
        !(question.showEvidence || question.uploadWajib)
    ) {
        return false;
    }

    const values = Array.isArray(answer) ? answer : [answer];

    return values.some((value) => {
        const text = String(value || "").trim().toLowerCase();

        return (
            text === "ya" ||
            text.startsWith("ya,") ||
            text.includes("ada bentuk penugasan lainnya") ||
            text.includes("ada bukti lain") ||
            text.includes("memiliki dokumen")
        );
    });
}

function Kuisioner() {
    const navigate = useNavigate();
    const location = useLocation();

    // Ambil NIK dari navigasi atau localStorage.
    // localStorage menjadi cadangan ketika halaman di-refresh.
    const nikPenerima = String(
        location.state?.nik ||
        localStorage.getItem(NIK_STORAGE_KEY) ||
        ""
    ).trim();

    const [step, setStep] = useState("screening");

    const [screening, setScreening] = useState(null);
    const [selectedCodes, setSelectedCodes] = useState([]);

    const [questions, setQuestions] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);

    const [answers, setAnswers] = useState({});
    const [evidence, setEvidence] = useState({});

    const [errorMessage, setErrorMessage] = useState("");
    const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // ==================================================
    // MENYIMPAN NIK DARI LOCATION STATE KE LOCAL STORAGE
    // ==================================================

    useEffect(() => {
        if (location.state?.nik) {
            const nik = String(location.state.nik).trim();

            if (nik) {
                localStorage.setItem(NIK_STORAGE_KEY, nik);
            }
        }
    }, [location.state]);

    // ==================================================
    // MENGAMBIL PERTANYAAN SCREENING
    // ==================================================

    useEffect(() => {
        let isMounted = true;

        const fetchScreening = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/screening`
                );

                const result = await readResponse(
                    response,
                    "mengambil pertanyaan screening"
                );

                const dataScreening = Array.isArray(result.data)
                    ? result.data
                    : [];

                if (isMounted) {
                    setScreening(dataScreening[0] || null);
                }
            } catch (error) {
                console.error(
                    "Gagal mengambil screening:",
                    error
                );

                if (isMounted) {
                    setErrorMessage(
                        error.message ||
                        "Gagal mengambil pertanyaan screening."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoadingQuestions(false);
                }
            }
        };

        fetchScreening();

        return () => {
            isMounted = false;
        };
    }, []);

    // ==================================================
    // MEMILIH SATU KONDISI SCREENING
    // ==================================================

    const handleScreeningChange = (kode) => {
        setSelectedCodes([kode]);
        setErrorMessage("");
    };

    // ==================================================
    // MEMPROSES PILIHAN SCREENING
    // ==================================================

    const handleContinueScreening = async () => {
        if (isSubmitting) return;

        if (!nikPenerima) {
            setErrorMessage(
                "NIK calon penerima tidak ditemukan. Silakan ulangi proses pendaftaran."
            );
            return;
        }

        if (selectedCodes.length !== 1) {
            setErrorMessage(
                "Silakan pilih satu kondisi screening terlebih dahulu."
            );
            return;
        }

        if (!screening) {
            setErrorMessage(
                "Data pertanyaan screening tidak tersedia."
            );
            return;
        }

        setIsSubmitting(true);
        setErrorMessage("");

        try {
            const selectedOption = screening.opsi_kondisi.find(
                (option) => option.kode === selectedCodes[0]
            );

            if (!selectedOption) {
                throw new Error(
                    "Pilihan screening tidak ditemukan."
                );
            }

            // SIMPAN JAWABAN SCREENING
            const responseScreening = await fetch(
                `${API_URL}/jawaban-screening`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        nik_penerima: nikPenerima,
                        id_screening: screening.id_screening,
                        kode_kondisi: selectedCodes,
                    }),
                }
            );

            await readResponse(
                responseScreening,
                "menyimpan jawaban screening"
            );

            // JIKA MEMILIH TIDAK ADA KONDISI
            if (selectedCodes[0] === "S1-I") {
                setQuestions([]);
                setCurrentPage(1);
                setStep("none");
                return;
            }

            // AMBIL PERTANYAAN SESUAI ASNAF
            const idKriteria = Number(
                selectedOption.id_kriteria
            );

            if (
                !Number.isInteger(idKriteria) ||
                idKriteria <= 0
            ) {
                throw new Error(
                    "Kriteria asnaf dari pilihan screening tidak valid."
                );
            }

            const response = await fetch(
                `${API_URL}/admin/pertanyaan?id_kriteria=${idKriteria}`
            );

            const result = await readResponse(
                response,
                `mengambil pertanyaan kriteria ${idKriteria}`
            );

            const data = Array.isArray(result.data)
                ? result.data
                : [];

            const combinedQuestions = data.map((item) => ({
                id: Number(item.id_pertanyaan),
                id_kriteria: Number(item.id_kriteria),
                asnaf: selectedOption.asnaf || "Asnaf",
                question: item.pertanyaan,
                type: normalisasiTipe(item.tipe_jawaban),
                options: parseOptions(item.opsi_jawaban),
                required: nilaiAktif(item.wajib_diisi),
                showEvidence: nilaiAktif(
                    item.tampilkan_upload_jika_ya
                ),
                uploadWajib: nilaiAktif(item.upload_wajib),
                labelUpload:
                    item.label_upload || "Bukti Pendukung",
                urutan: Number(item.urutan) || 1,
            }));

            combinedQuestions.sort(
                (a, b) =>
                    a.urutan - b.urutan ||
                    a.id - b.id
            );

            setQuestions(combinedQuestions);
            setAnswers({});
            setEvidence({});
            setCurrentPage(1);
            setStep("questions");

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        } catch (error) {
            console.error(
                "Gagal memproses screening:",
                error
            );

            setErrorMessage(
                error.message ||
                "Gagal memuat pertanyaan lanjutan."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // ==================================================
    // PAGINATION
    // ==================================================

    const totalPages = Math.ceil(
        questions.length / QUESTIONS_PER_PAGE
    );

    const startIndex =
        (currentPage - 1) * QUESTIONS_PER_PAGE;

    const currentQuestions = questions.slice(
        startIndex,
        startIndex + QUESTIONS_PER_PAGE
    );

    // ==================================================
    // MENGISI JAWABAN
    // ==================================================

    const handleAnswer = (questionId, value) => {
        setAnswers((previous) => ({
            ...previous,
            [questionId]: value,
        }));

        const question = questions.find(
            (item) => item.id === questionId
        );

        if (!jawabanMemerlukanBukti(question, value)) {
            setEvidence((previous) => {
                const updated = { ...previous };
                delete updated[questionId];
                return updated;
            });
        }

        setErrorMessage("");
    };

    // ==================================================
    // JAWABAN CHECKBOX
    // ==================================================

    const handleCheckboxAnswer = (
        questionId,
        option,
        checked
    ) => {
        const previousValue = answers[questionId] || [];

        const updatedValue = checked
            ? [...previousValue, option]
            : previousValue.filter(
                (item) => item !== option
            );

        handleAnswer(questionId, updatedValue);
    };

    // ==================================================
    // UPLOAD BUKTI PENDUKUNG
    // ==================================================

    const handleEvidence = (questionId, file) => {
        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "application/pdf",
        ];

        if (!allowedTypes.includes(file.type)) {
            setErrorMessage(
                "Format file harus JPG, PNG, atau PDF."
            );
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setErrorMessage(
                "Ukuran file maksimal 10 MB."
            );
            return;
        }

        setEvidence((previous) => ({
            ...previous,
            [questionId]: file,
        }));

        setErrorMessage("");
    };

    // ==================================================
    // VALIDASI PERTANYAAN
    // ==================================================

    const validateQuestions = (questionList) => {
        const unansweredQuestions = questionList.filter(
            (question) => {
                if (!question.required) return false;

                if (question.type === "file") {
                    return !evidence[question.id];
                }

                return !jawabanSudahDiisi(
                    answers[question.id]
                );
            }
        );

        const missingEvidence = questionList.filter(
            (question) =>
                question.uploadWajib &&
                jawabanMemerlukanBukti(
                    question,
                    answers[question.id]
                ) &&
                !evidence[question.id]
        );

        if (unansweredQuestions.length > 0) {
            setErrorMessage(
                "Masih ada pertanyaan wajib yang belum dijawab atau file yang belum diunggah."
            );
            return false;
        }

        if (missingEvidence.length > 0) {
            setErrorMessage(
                "Ada bukti pendukung wajib yang belum diunggah."
            );
            return false;
        }

        setErrorMessage("");
        return true;
    };

    // ==================================================
    // HALAMAN BERIKUTNYA
    // ==================================================

    const handleNext = () => {
        if (!validateQuestions(currentQuestions)) return;

        if (currentPage < totalPages) {
            setCurrentPage((previous) => previous + 1);

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        }
    };

    // ==================================================
    // HALAMAN SEBELUMNYA
    // ==================================================

    const handlePrevious = () => {
        setErrorMessage("");

        if (currentPage > 1) {
            setCurrentPage((previous) => previous - 1);

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        }
    };

    // ==================================================
    // KEMBALI KE SCREENING
    // ==================================================

    const handleBackToScreening = () => {
        setStep("screening");
        setErrorMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // ==================================================
    // MENGIRIM JAWABAN DAN MENJALANKAN EVALUASI
    // ==================================================

    const handleSubmit = async () => {
        if (isSubmitting) return;

        if (!nikPenerima) {
            setErrorMessage(
                "NIK calon penerima tidak ditemukan. Silakan ulangi proses pendaftaran."
            );
            return;
        }

        if (!validateQuestions(questions)) return;

        const jawabanKuesioner = questions
            .filter(
                (question) =>
                    question.type !== "file" &&
                    jawabanSudahDiisi(answers[question.id])
            )
            .map((question) => ({
                id_pertanyaan: Number(question.id),
                nilai_jawaban: answers[question.id],
            }));

        if (jawabanKuesioner.length === 0) {
            setErrorMessage(
                "Belum ada jawaban yang dapat disimpan."
            );
            return;
        }

        setErrorMessage("");
        setIsSubmitting(true);

        try {
            // 1. SIMPAN JAWABAN KUESIONER
            const response = await fetch(
                `${API_URL}/jawaban-kuesioner`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        nik_penerima: nikPenerima,
                        jawaban: jawabanKuesioner,
                    }),
                }
            );

            const jawabanData = await readResponse(
                response,
                "menyimpan jawaban kuesioner"
            );

            const tokenPengajuan =
                jawabanData.pengajuan?.token_verifikasi;

            if (!tokenPengajuan) {
                throw new Error(
                    "Token pengajuan tidak ditemukan dari server."
                );
            }

            // 2. UPLOAD BUKTI PENDUKUNG
            for (const question of questions) {
                const file = evidence[question.id];

                if (!file) continue;

                const formData = new FormData();

                formData.append("file", file);
                formData.append(
                    "nik_penerima",
                    nikPenerima
                );
                formData.append(
                    "id_pertanyaan",
                    String(question.id)
                );
                formData.append(
                    "id_kriteria",
                    String(question.id_kriteria)
                );

                const uploadResponse = await fetch(
                    `${API_URL}/bukti-pendukung`,
                    {
                        method: "POST",
                        body: formData,
                    }
                );

                await readResponse(
                    uploadResponse,
                    `mengunggah bukti pertanyaan ${question.id}`
                );
            }

            // 3. JALANKAN EVALUASI SISTEM PAKAR
            const evaluasiResponse = await fetch(
                `${API_URL}/evaluasi-pakar/${encodeURIComponent(nikPenerima)}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            const evaluasiData = await readResponse(
                evaluasiResponse,
                "menjalankan evaluasi sistem pakar"
            );

            console.log(
                "HASIL EVALUASI SISTEM PAKAR:",
                evaluasiData
            );

            // 4. HAPUS NIK SETELAH SELURUH PROSES BERHASIL
            localStorage.removeItem(NIK_STORAGE_KEY);

            // 5. ARAHKAN KE HALAMAN PENGAJUAN
            navigate(
                `/pengajuan/${encodeURIComponent(tokenPengajuan)}`
            );

        } catch (error) {
            console.error(
                "Gagal menyimpan dan mengevaluasi pengajuan:",
                error
            );

            setErrorMessage(
                error.message ||
                "Terjadi kesalahan saat memproses pengajuan."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // ==================================================
    // TAMPILAN PERTANYAAN LANJUTAN
    // ==================================================

    const renderQuestion = (question, index) => {
        const tampilkanBukti = jawabanMemerlukanBukti(
            question,
            answers[question.id]
        );

        return (
            <div className="question-card" key={question.id}>
                <div className="question-number">
                    Pertanyaan {startIndex + index + 1}
                </div>

                <h3>
                    {question.question}

                    {question.required && (
                        <span style={{ color: "red" }}> *</span>
                    )}
                </h3>

                {question.type === "radio" && (
                    <div className="answer-options">
                        {question.options.length > 0 ? (
                            question.options.map((option) => (
                                <label
                                    key={option}
                                    className="answer-option"
                                >
                                    <input
                                        type="radio"
                                        name={`question-${question.id}`}
                                        value={option}
                                        checked={
                                            answers[question.id] === option
                                        }
                                        onChange={() =>
                                            handleAnswer(
                                                question.id,
                                                option
                                            )
                                        }
                                    />

                                    <span>{option}</span>
                                </label>
                            ))
                        ) : (
                            <p>
                                Belum ada opsi jawaban tersedia untuk
                                pertanyaan ini.
                            </p>
                        )}
                    </div>
                )}

                {question.type === "dropdown" && (
                    question.options.length > 0 ? (
                        <select
                            className="answer-input"
                            value={answers[question.id] || ""}
                            onChange={(event) =>
                                handleAnswer(
                                    question.id,
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                Pilih jawaban
                            </option>

                            {question.options.map((option) => (
                                <option
                                    key={option}
                                    value={option}
                                >
                                    {option}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <p>Belum ada opsi jawaban tersedia.</p>
                    )
                )}

                {question.type === "checkbox" && (
                    <div className="answer-options">
                        {question.options.length > 0 ? (
                            question.options.map((option) => (
                                <label
                                    key={option}
                                    className="answer-option"
                                >
                                    <input
                                        type="checkbox"
                                        checked={(
                                            answers[question.id] || []
                                        ).includes(option)}
                                        onChange={(event) =>
                                            handleCheckboxAnswer(
                                                question.id,
                                                option,
                                                event.target.checked
                                            )
                                        }
                                    />

                                    <span>{option}</span>
                                </label>
                            ))
                        ) : (
                            <p>
                                Belum ada opsi jawaban tersedia.
                            </p>
                        )}
                    </div>
                )}

                {question.type === "text" && (
                    <input
                        type="text"
                        className="answer-input"
                        value={answers[question.id] || ""}
                        onChange={(event) =>
                            handleAnswer(
                                question.id,
                                event.target.value
                            )
                        }
                        placeholder="Masukkan jawaban Anda"
                    />
                )}

                {question.type === "textarea" && (
                    <textarea
                        className="answer-input"
                        rows={4}
                        value={answers[question.id] || ""}
                        onChange={(event) =>
                            handleAnswer(
                                question.id,
                                event.target.value
                            )
                        }
                        placeholder="Masukkan jawaban Anda"
                    />
                )}

                {question.type === "number" && (
                    <input
                        type="number"
                        className="answer-input"
                        min="0"
                        value={answers[question.id] || ""}
                        onChange={(event) =>
                            handleAnswer(
                                question.id,
                                event.target.value
                            )
                        }
                        placeholder="Masukkan nominal atau angka"
                    />
                )}

                {question.type === "date" && (
                    <input
                        type="date"
                        className="answer-input"
                        value={answers[question.id] || ""}
                        onChange={(event) =>
                            handleAnswer(
                                question.id,
                                event.target.value
                            )
                        }
                    />
                )}

                {question.type === "time" && (
                    <input
                        type="time"
                        className="answer-input"
                        value={answers[question.id] || ""}
                        onChange={(event) =>
                            handleAnswer(
                                question.id,
                                event.target.value
                            )
                        }
                    />
                )}

                {question.type === "file" && (
                    <div className="evidence-upload">
                        <label>{question.labelUpload}</label>

                        <p>
                            Jika tersedia, unggah bukti pendukung
                            yang sesuai.
                        </p>

                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            onChange={(event) =>
                                handleEvidence(
                                    question.id,
                                    event.target.files[0]
                                )
                            }
                        />

                        {evidence[question.id] && (
                            <small>
                                File dipilih:{" "}
                                {evidence[question.id].name}
                            </small>
                        )}
                    </div>
                )}

                {tampilkanBukti && (
                    <div className="evidence-upload">
                        <label>{question.labelUpload}</label>

                        <p>
                            Silakan unggah bukti pendukung jika tersedia.
                        </p>

                        {question.uploadWajib && (
                            <small>
                                Bukti wajib diunggah.
                            </small>
                        )}

                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            onChange={(event) =>
                                handleEvidence(
                                    question.id,
                                    event.target.files[0]
                                )
                            }
                        />

                        {evidence[question.id] && (
                            <small>
                                File dipilih:{" "}
                                {evidence[question.id].name}
                            </small>
                        )}
                    </div>
                )}
            </div>
        );
    };

    // ==================================================
    // LOADING
    // ==================================================

    if (isLoadingQuestions) {
        return (
            <>
                <Navbar />

                <main className="kuesioner-page">
                    <section className="kuesioner-header">
                        <h1>Kuesioner Kelayakan Mustahiq</h1>
                        <p>Memuat pertanyaan screening...</p>
                    </section>
                </main>

                <Footer />
            </>
        );
    }

    // ==================================================
    // TAMPILAN UTAMA
    // ==================================================

    return (
        <>
            <Navbar />

            <main className="kuesioner-page">
                <section className="kuesioner-header">
                    <h1>Kuesioner Kelayakan Mustahiq</h1>

                    <p>
                        Jawablah pertanyaan sesuai dengan kondisi
                        Anda yang sebenarnya.
                    </p>
                </section>

                {errorMessage && (
                    <div className="popup-overlay">
                        <div
                            className="popup-alert"
                            role="alertdialog"
                            aria-modal="true"
                            aria-labelledby="popup-title"
                        >
                            <div className="popup-alert-icon">
                                !
                            </div>

                            <h3 id="popup-title">
                                Perhatian!
                            </h3>

                            <p>{errorMessage}</p>

                            <button
                                type="button"
                                onClick={() => setErrorMessage("")}
                            >
                                Mengerti
                            </button>
                        </div>
                    </div>
                )}

                {/* TAHAP 1: SCREENING */}

                {step === "screening" && (
                    <section className="question-container">
                        {screening ? (
                            <>
                                <div className="question-card screening-card">
                                    <div className="question-number">
                                        Screening
                                    </div>

                                    <h3>
                                        {screening.pertanyaan}

                                        <span
                                            style={{
                                                color: "red",
                                                marginLeft: "4px",
                                            }}
                                        >
                                            *
                                        </span>
                                    </h3>

                                    <p>
                                        Wajib diisi. Pilih satu kondisi
                                        yang paling sesuai dengan keadaan
                                        Anda saat ini.
                                        <span style={{ color: "red" }}>
                                            *
                                        </span>
                                    </p>

                                    <div className="screening-options">
                                        {screening.opsi_kondisi.map(
                                            (option) => (
                                                <label
                                                    key={option.kode}
                                                    className="screening-option"
                                                >
                                                    <input
                                                        type="radio"
                                                        name="screening"
                                                        value={option.kode}
                                                        checked={
                                                            selectedCodes[0] ===
                                                            option.kode
                                                        }
                                                        onChange={() =>
                                                            handleScreeningChange(
                                                                option.kode
                                                            )
                                                        }
                                                    />

                                                    <span>
                                                        {option.kondisi}
                                                    </span>
                                                </label>
                                            )
                                        )}
                                    </div>

                                    <small className="screening-note">
                                        Screening hanya digunakan untuk
                                        menampilkan pertanyaan lanjutan.
                                        Pilihan ini belum menjadi hasil
                                        akhir penentuan mustahik.
                                    </small>
                                </div>

                                <div className="question-navigation">
                                    <button
                                        type="button"
                                        onClick={handleContinueScreening}
                                        disabled={
                                            isSubmitting ||
                                            selectedCodes.length !== 1
                                        }
                                    >
                                        {isSubmitting
                                            ? "Memproses..."
                                            : "Lanjut"}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <p>
                                Pertanyaan screening belum tersedia.
                            </p>
                        )}
                    </section>
                )}

                {/* TAHAP KHUSUS: TIDAK ADA KONDISI */}

                {step === "none" && (
                    <section className="question-container">
                        <div className="question-card">
                            <h3>
                                Tidak Ada Kondisi yang Dipilih
                            </h3>

                            <p>
                                Anda memilih "Tidak ada kondisi di atas".
                                Oleh karena itu, tidak ada pertanyaan
                                lanjutan asnaf yang ditampilkan.
                            </p>

                            <p>
                                Silakan hubungi petugas atau admin
                                untuk mendapatkan informasi lebih lanjut
                                mengenai proses pengajuan.
                            </p>
                        </div>

                        <div className="question-navigation">
                            <button
                                type="button"
                                onClick={handleBackToScreening}
                            >
                                Kembali ke Screening
                            </button>
                        </div>
                    </section>
                )}

                {/* TAHAP 2: PERTANYAAN LANJUTAN */}

                {step === "questions" && (
                    <>
                        <section className="kuesioner-header">
                            <div className="progress-info">
                                <span>
                                    Halaman {currentPage} dari {totalPages}
                                </span>

                                <span>
                                    {questions.length} Pertanyaan
                                </span>
                            </div>

                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{
                                        width: `${
                                            totalPages > 0
                                                ? (currentPage / totalPages) * 100
                                                : 0
                                        }%`,
                                    }}
                                />
                            </div>

                            <p>
                                Bagian pertanyaan ditampilkan berdasarkan
                                kondisi yang Anda pilih pada screening.
                            </p>
                        </section>

                        {questions.length === 0 ? (
                            <section className="question-container">
                                <div className="question-card">
                                    <h3>
                                        Pertanyaan lanjutan belum tersedia
                                    </h3>

                                    <p>
                                        Belum ada pertanyaan yang terdaftar
                                        untuk kondisi yang dipilih.
                                        Silakan kembali ke screening atau
                                        hubungi admin.
                                    </p>
                                </div>

                                <div className="question-navigation">
                                    <button
                                        type="button"
                                        onClick={handleBackToScreening}
                                    >
                                        Kembali
                                    </button>
                                </div>
                            </section>
                        ) : (
                            <>
                                <section className="question-container">
                                    {currentQuestions.map(
                                        (question, index) => (
                                            <div key={question.id}>
                                                {renderQuestion(
                                                    question,
                                                    index
                                                )}
                                            </div>
                                        )
                                    )}
                                </section>

                                <div className="question-navigation">
                                    <button
                                        type="button"
                                        onClick={
                                            currentPage === 1
                                                ? handleBackToScreening
                                                : handlePrevious
                                        }
                                        disabled={isSubmitting}
                                    >
                                        {currentPage === 1
                                            ? "Kembali ke Screening"
                                            : "Sebelumnya"}
                                    </button>

                                    {currentPage < totalPages ? (
                                        <button
                                            type="button"
                                            onClick={handleNext}
                                            disabled={isSubmitting}
                                        >
                                            Berikutnya
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleSubmit}
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting
                                                ? "Memproses Pengajuan..."
                                                : "Selesai"}
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </>
                )}
            </main>

            <Footer />
        </>
    );
}

export default Kuisioner;
