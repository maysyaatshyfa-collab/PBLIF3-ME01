import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const API_URL = import.meta.env.VITE_API_URL;
const QUESTIONS_PER_PAGE = 5;

async function readResponse(response, actionName) {
    const responseText = await response.text();

    console.log(`[${actionName}] Status:`, response.status);
    console.log(`[${actionName}] Respons:`, responseText);

    let result;

    try {
        result = responseText ? JSON.parse(responseText) : {};
    } catch {
        throw new Error(`Respons server saat ${actionName} bukan JSON.`);
    }

    if (!response.ok) {
        throw new Error(result.message || `Gagal ${actionName}.`);
    }

    return result;
}

function normalisasiTipe(tipe) {
    const tipeJawaban = String(tipe || "").trim().toLowerCase();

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

function Kuisioner() {
    const navigate = useNavigate();
    const location = useLocation();

    const nikPenerima = location.state?.nik;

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

    // Mengambil pertanyaan screening
    useEffect(() => {
        let isMounted = true;

        const fetchScreening = async () => {
            try {
                const response = await fetch(`${API_URL}/screening`);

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
                console.error("Gagal mengambil screening:", error);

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

    // Memilih kondisi screening
    const handleScreeningChange = (kode, checked) => {
        setSelectedCodes((previous) => {
            // S1-I harus dipilih sendiri
            if (kode === "S1-I") {
                return checked ? ["S1-I"] : [];
            }

            // Pilihan kondisi lain menghapus S1-I
            const withoutNone = previous.filter(
                (item) => item !== "S1-I"
            );

            if (checked) {
                return [...withoutNone, kode];
            }

            return withoutNone.filter(
                (item) => item !== kode
            );
        });

        setErrorMessage("");
    };

    // Memproses pilihan screening
    const handleContinueScreening = async () => {
        if (isSubmitting) return;

        if (!nikPenerima) {
            setErrorMessage(
                "NIK calon penerima tidak ditemukan. Silakan ulangi proses pendaftaran."
            );
            return;
        }

        if (!selectedCodes.length) {
            setErrorMessage(
                "Silakan pilih minimal satu kondisi screening."
            );
            return;
        }

        setIsSubmitting(true);
        setErrorMessage("");

        try {
            // Menyimpan jawaban screening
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

            // Jika memilih S1-I
            if (
                selectedCodes.length === 1 &&
                selectedCodes[0] === "S1-I"
            ) {
                setStep("none");
                return;
            }

            const selectedOptions = screening.opsi_kondisi.filter(
                (option) => selectedCodes.includes(option.kode)
            );

            // Mengambil ID kriteria yang berbeda
            const criteriaList = [
                ...new Set(
                    selectedOptions
                        .map((option) => Number(option.id_kriteria))
                        .filter(
                            (id) => Number.isInteger(id) && id > 0
                        )
                ),
            ];

            // Mengambil pertanyaan setiap asnaf
            const questionResults = await Promise.all(
                criteriaList.map(async (idKriteria) => {
                    const response = await fetch(
                        `${API_URL}/admin/pertanyaan?id_kriteria=${idKriteria}`
                    );

                    const result = await readResponse(
                        response,
                        `mengambil pertanyaan kriteria ${idKriteria}`
                    );

                    const optionAsnaf = selectedOptions.find(
                        (option) =>
                            Number(option.id_kriteria) === idKriteria
                    );

                    const data = Array.isArray(result.data)
                        ? result.data
                        : [];

                    return data.map((item) => ({
                        id: Number(item.id_pertanyaan),
                        id_kriteria: Number(item.id_kriteria),
                        asnaf: optionAsnaf?.asnaf || "Asnaf",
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
                })
            );

            const combinedQuestions = questionResults.flat();

            combinedQuestions.sort(
                (a, b) =>
                    a.id_kriteria - b.id_kriteria ||
                    a.urutan - b.urutan ||
                    a.id - b.id
            );

            setQuestions(combinedQuestions);
            setCurrentPage(1);
            setStep("questions");
        } catch (error) {
            console.error("Gagal memproses screening:", error);

            setErrorMessage(
                error.message ||
                "Gagal memuat pertanyaan lanjutan."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const totalPages = Math.ceil(
        questions.length / QUESTIONS_PER_PAGE
    );

    const startIndex =
        (currentPage - 1) * QUESTIONS_PER_PAGE;

    const currentQuestions = questions.slice(
        startIndex,
        startIndex + QUESTIONS_PER_PAGE
    );

    // Mengisi jawaban
    const handleAnswer = (questionId, value) => {
        setAnswers((previous) => ({
            ...previous,
            [questionId]: value,
        }));

        // Hapus file hanya jika jawaban dikosongkan.
        // Jika jawaban berubah dari "Ya" ke pilihan lain, file tetap disimpan.
        if (!jawabanSudahDiisi(value)) {
            setEvidence((previous) => {
                const updated = { ...previous };
                delete updated[questionId];
                return updated;
            });
        }

        setErrorMessage("");
    };

    // Jawaban checkbox pertanyaan lanjutan
    const handleCheckboxAnswer = (
        questionId,
        option,
        checked
    ) => {
        const previousValue = answers[questionId] || [];

        const updatedValue = checked
            ? [...previousValue, option]
            : previousValue.filter((item) => item !== option);

        handleAnswer(questionId, updatedValue);
    };

    // Upload bukti pendukung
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

    // Validasi pertanyaan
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
                jawabanSudahDiisi(answers[question.id]) &&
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

    // Kembali ke screening
    const handleBackToScreening = () => {
        setStep("screening");
        setErrorMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Mengirim jawaban kuesioner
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

        if (
            jawabanKuesioner.length === 0 &&
            Object.keys(evidence).length === 0
        ) {
            setErrorMessage(
                "Belum ada jawaban yang dapat disimpan."
            );
            return;
        }

        setErrorMessage("");
        setIsSubmitting(true);

        try {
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

            // Upload bukti pendukung
            for (const question of questions) {
                const file = evidence[question.id];

                if (!file) continue;

                const formData = new FormData();

                formData.append("file", file);
                formData.append("nik_penerima", nikPenerima);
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

            navigate(
                `/pengajuan/${encodeURIComponent(tokenPengajuan)}`
            );
        } catch (error) {
            console.error(
                "Gagal menyimpan kuesioner:",
                error
            );

            setErrorMessage(
                error.message ||
                "Terjadi kesalahan saat menyimpan kuesioner."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Tampilan pertanyaan lanjutan
    const renderQuestion = (question, index) => {
        // Bukti muncul setelah pertanyaan dijawab,
        // baik jawabannya berupa isian maupun pilihan.
        const tampilkanBukti =
            (question.showEvidence || question.uploadWajib) &&
            jawabanSudahDiisi(answers[question.id]);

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
                            <option value="">Pilih jawaban</option>

                            {question.options.map((option) => (
                                <option key={option} value={option}>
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
                                File dipilih: {evidence[question.id].name}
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
                            <small>Bukti wajib diunggah.</small>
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
                                File dipilih: {evidence[question.id].name}
                            </small>
                        )}
                    </div>
                )}
            </div>
        );
    };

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
                            <div className="popup-alert-icon">!</div>

                            <h3 id="popup-title">Perhatian!</h3>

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
                                        <span style={{ color: "red", marginLeft: "4px" }}>*</span>
                                    </h3>

                                    <p>
                                        Wajib diisi.
                                        Pilih semua kondisi yang sesuai dengan keadaan Anda saat ini.
                                        <span style={{ color: "red" }}>*</span>
                                    </p>

                                    {/* CLASS KHUSUS SCREENING */}
                                    <div className="screening-options">
                                        {screening.opsi_kondisi.map(
                                            (option) => (
                                                <label
                                                    key={option.kode}
                                                    className="screening-option"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedCodes.includes(
                                                            option.kode
                                                        )}
                                                        onChange={(event) =>
                                                            handleScreeningChange(
                                                                option.kode,
                                                                event.target.checked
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
                                            selectedCodes.length === 0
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
                            <h3>Tidak Ada Kondisi yang Dipilih</h3>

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
                                   {currentQuestions.map((question, index) => (
                                        <div key={question.id}>
                                            {renderQuestion(question, index)}
                                        </div>
                                    ))}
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
                                                ? "Menyimpan..."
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
