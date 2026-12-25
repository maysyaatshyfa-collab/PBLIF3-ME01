/* global process, require, __dirname */


const dns = require("node:dns");
dns.setDefaultResultOrder("ipv4first");

require("dotenv").config(); 

const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const mysql = require("mysql2/promise");
const cors = require("cors");
const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs");
const snap = require("./midtrans");
const nodemailer = require("nodemailer");

// ==================================================
// KONFIGURASI EMAIL ZAKATARA
// ==================================================

const transporter = nodemailer.createTransport({
    host: "172.253.118.108",
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    tls: {
        servername: "smtp.gmail.com",
    },
});

transporter.verify((error, success) => {
    if (error) {
        console.error("Email gagal terhubung:", error);
    } else {
        console.log("Email ZAKATARA berhasil terhubung!");
    }
});


// ==================================================
// KONFIGURASI APLIKASI
// ==================================================

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "https://zakatara.vercel.app",
];

app.use(
    cors({
        origin: allowedOrigins,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        credentials: true,
    })
);

app.use(express.json({ limit: "2mb" }));
const { buatToken, pasangPelindung } = require("./auth");
pasangPelindung(app);

// ======================================
// KONFIGURASI FOLDER UPLOAD
// ======================================

const uploadBase = process.env.UPLOAD_DIR || "/tmp/zakatara-uploads";

const folderEvent = path.join(uploadBase, "event");
const uploadRoot = path.join(uploadBase, "bukti-pendukung");
const folderFotoProfil = path.join(uploadBase, "foto-profil");

fs.mkdirSync(folderEvent, { recursive: true });
fs.mkdirSync(uploadRoot, { recursive: true });
fs.mkdirSync(folderFotoProfil, { recursive: true });

// ======================================
// KONFIGURASI UPLOAD FOTO EVENT
// ======================================

const storageEvent = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, folderEvent);
    },

    filename: (req, file, cb) => {
        const namaFile = crypto.randomUUID() + path.extname(file.originalname);
        cb(null, namaFile);
    }
});

const uploadEvent = multer({
    storage: storageEvent,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const tipeDiizinkan = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (tipeDiizinkan.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Format foto harus JPG, PNG, atau WEBP."));
        }
    }
});



// ======================================
// KONFIGURASI UPLOAD FOTO PROFIL PEMBERI
// ======================================

const storageFotoProfil = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, folderFotoProfil);
    },

    filename: (req, file, cb) => {
        const namaFile =
            crypto.randomUUID() + path.extname(file.originalname);

        cb(null, namaFile);
    }
});

const uploadFotoProfil = multer({
    storage: storageFotoProfil,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const tipeDiizinkan = [
            "image/jpeg",
            "image/png"
        ];

        if (tipeDiizinkan.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Format foto harus JPG atau PNG."));
        }
    }
});


// ==================================================
// VALIDASI ENVIRONMENT
// ==================================================

const requiredEnv = [
    "DB_HOST",
    "DB_PORT",
    "DB_USER",
    "DB_PASSWORD",
    "DB_NAME",
];

const missingEnv = requiredEnv.filter(
    (key) => !process.env[key]
);

if (missingEnv.length > 0) {
    console.error(
        "Konfigurasi .env belum lengkap:",
        missingEnv.join(", ")
    );

    process.exit(1);
}

// ==================================================
// KONEKSI DATABASE
// ==================================================


const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        ca: fs.readFileSync(
            path.join(__dirname, "certs", "ca.pem")
        ),
        rejectUnauthorized: true,
    },
    waitForConnections: true,
    connectionLimit: 10,
});

async function startServer() {
    try {
        await db.query("SELECT 1");

        console.log("Database TiDB berhasil terhubung!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(
                `Backend ZAKATARA berjalan di port ${PORT}`
            );
        });
    } catch (error) {
        console.error(
            "Gagal menghubungkan database:",
            error.message
        );
    }
}

startServer();
    
// ======================================
// KONFIGURASI UPLOAD DOKUMEN
// ======================================

const allowedExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".pdf",
];

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "application/pdf",
];

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadRoot);
    },

    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const uniqueName =
            `${Date.now()}-${crypto.randomBytes(8).toString("hex")}` +
            extension;

        callback(null, uniqueName);
    },
});

const upload = multer({
    storage,

    limits: {
        fileSize: 10 * 1024 * 1024,
    },

    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (
            !allowedExtensions.includes(extension) ||
            !allowedMimeTypes.includes(file.mimetype)
        ) {
            const error = new Error(
                "Format file harus JPG, JPEG, PNG, atau PDF."
            );

            error.status = 400;
            return callback(error);
        }

        callback(null, true);
    },
});

// ======================================
// AKSES FILE UPLOAD
// ======================================

app.use(
    "/uploads",
    express.static(uploadBase)
);

// ==================================================
// FUNGSI BANTU
// ==================================================

function buatNomorPengajuan() {
    const tahun = new Date().getFullYear();

    const kodeAcak = crypto
        .randomBytes(6)
        .toString("hex")
        .toUpperCase();

    return `ZKT-${tahun}-${kodeAcak}`;
}

function buatTokenVerifikasi() {
    return crypto
        .randomBytes(8)
        .toString("hex")
        .toUpperCase();
}

async function hapusFile(jalurFile) {
    if (!jalurFile) return;

    try {
        await fs.promises.unlink(jalurFile);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error(
                "Gagal menghapus file:",
                error.message
            );
        }
    }
}

// ==================================================
// TES BACKEND
// ==================================================

app.get("/api", (req, res) => {
    res.status(200).json({
        message: "Backend ZAKATARA berhasil berjalan!",
    });
});

// ==================================================
// TES KONEKSI DATABASE
// ==================================================

app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT 1 AS connected"
        );

        res.status(200).json({
            message: "Koneksi database berhasil!",
            database: process.env.DB_NAME,
            connected: rows[0].connected,
        });
    } catch (error) {
        console.error(
            "Koneksi database gagal:",
            error.message
        );

        res.status(500).json({
            message: "Koneksi database gagal.",
        });
    }
});






/* ==================================================
   REGISTRASI CALON PENERIMA ZAKAT
   Fungsi:
   1. Memvalidasi data pendaftaran penerima.
   2. Memvalidasi alamat wilayah Indonesia.
   3. Menghitung usia calon penerima.
   4. Mengenkripsi password menggunakan bcrypt.
   5. Menyimpan data ke tabel penerima.
================================================== */

app.post("/api/penerima", async (req, res) => {
    try {

        // ==================================================
        // 1. MENGAMBIL DATA DARI REQUEST FRONTEND
        // ==================================================

        const {
            nik,
            nama_lengkap,
            tempat_lahir,
            tanggal_lahir,
            jenis_kelamin,
            email,
            no_hp,
            provinsi,
            kota,
            kecamatan,
            kelurahan,
            alamat_lengkap,
            status_pernikahan,
            jumlah_tanggungan,
            pekerjaan,
            password,
            konfirmasi_password,
        } = req.body;

        // ==================================================
        // 2. VALIDASI DATA WAJIB
        // ==================================================

        if (
            !nik ||
            !nama_lengkap ||
            !tempat_lahir ||
            !tanggal_lahir ||
            !jenis_kelamin ||
            !no_hp ||
            !password ||
            !konfirmasi_password ||
            !provinsi ||
            !kota ||
            !kecamatan ||
            !kelurahan ||
            !alamat_lengkap ||
            !pekerjaan
        ) {
            return res.status(400).json({
                message: "Data wajib belum lengkap.",
            });
        }

        // ==================================================
        // 3. NORMALISASI DATA
        // ==================================================

        const nikValue = String(nik).trim();
        const namaValue = String(nama_lengkap).trim();
        const tempatValue = String(tempat_lahir).trim();
        const noHpValue = String(no_hp).trim();

        const emailValue = email
            ? String(email).trim().toLowerCase() || null
            : null;

        const provinsiValue = String(provinsi).trim();
        const kotaValue = String(kota).trim();
        const kecamatanValue = String(kecamatan).trim();
        const kelurahanValue = String(kelurahan).trim();
        const alamatValue = String(alamat_lengkap).trim();

        // ==================================================
        // 4. VALIDASI NIK
        // ==================================================

        if (!/^\d{16}$/.test(nikValue)) {
            return res.status(400).json({
                message: "NIK harus terdiri dari 16 digit.",
            });
        }

        // ==================================================
        // 5. VALIDASI IDENTITAS DAN KONTAK
        // ==================================================

        if (
            !namaValue ||
            !tempatValue ||
            !noHpValue ||
            !provinsiValue ||
            !kotaValue ||
            !kecamatanValue ||
            !kelurahanValue ||
            !alamatValue
        ) {
            return res.status(400).json({
                message: "Data identitas dan alamat wajib diisi.",
            });
        }

        // ==================================================
        // 6. VALIDASI JENIS KELAMIN
        // ==================================================

        if (
            !["Laki-laki", "Perempuan"].includes(jenis_kelamin)
        ) {
            return res.status(400).json({
                message: "Jenis kelamin tidak valid.",
            });
        }

        // ==================================================
        // 7. VALIDASI PASSWORD
        // ==================================================

        if (
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                message: "Password minimal 8 karakter.",
            });
        }

        if (password !== konfirmasi_password) {
            return res.status(400).json({
                message: "Password dan konfirmasi password tidak cocok.",
            });
        }

        // ==================================================
        // 8. VALIDASI FORMAT EMAIL
        // ==================================================

        if (
            emailValue &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
        ) {
            return res.status(400).json({
                message: "Format email tidak valid.",
            });
        }

        // ==================================================
        // 9. CEK EMAIL GANDA
        // ==================================================

        if (emailValue) {
            const [emailTerdaftar] = await db.execute(
                `SELECT email FROM penerima
                 WHERE LOWER(email) = LOWER(?)

                 UNION ALL

                 SELECT email FROM pemberi
                 WHERE LOWER(email) = LOWER(?)

                 LIMIT 1`,
                [emailValue, emailValue]
            );

            if (emailTerdaftar.length > 0) {
                return res.status(409).json({
                    message: "Email sudah digunakan. Silakan gunakan email lain.",
                });
            }
        }

        // ==================================================
        // 10. VALIDASI TANGGAL LAHIR DAN PERHITUNGAN USIA
        // ==================================================

        const tanggalLahir = new Date(
            `${tanggal_lahir}T00:00:00`
        );

        const sekarang = new Date();

        if (
            Number.isNaN(tanggalLahir.getTime()) ||
            tanggalLahir > sekarang
        ) {
            return res.status(400).json({
                message: "Tanggal lahir tidak valid.",
            });
        }

        let usia =
            sekarang.getFullYear() -
            tanggalLahir.getFullYear();

        const belumUlangTahun =
            sekarang.getMonth() < tanggalLahir.getMonth() ||
            (
                sekarang.getMonth() === tanggalLahir.getMonth() &&
                sekarang.getDate() < tanggalLahir.getDate()
            );

        if (belumUlangTahun) {
            usia--;
        }

        // ==================================================
        // 11. VALIDASI JUMLAH TANGGUNGAN
        // ==================================================

        const tanggungan = Number(jumlah_tanggungan);

        if (
            !Number.isInteger(tanggungan) ||
            tanggungan < 0
        ) {
            return res.status(400).json({
                message: "Jumlah tanggungan tidak valid.",
            });
        }

        // ==================================================
        // 12. HASH PASSWORD
        // ==================================================

        const passwordHash = await bcrypt.hash(password, 10);

        // ==================================================
        // 13. QUERY INSERT DATA PENERIMA
        // ==================================================

        const sql = `
            INSERT INTO penerima (
                nik,
                nama_lengkap,
                tempat_lahir,
                tanggal_lahir,
                usia,
                jenis_kelamin,
                email,
                no_hp,
                password_hash,
                provinsi,
                kota,
                kecamatan,
                kelurahan,
                alamat_lengkap,
                status_pernikahan,
                jumlah_tanggungan,
                pekerjaan
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        // ==================================================
        // 14. MENYIAPKAN DATA UNTUK DATABASE
        // ==================================================

        const values = [
            nikValue,
            namaValue,
            tempatValue,
            tanggal_lahir,
            usia,
            jenis_kelamin,
            emailValue,
            noHpValue,
            passwordHash,
            provinsiValue,
            kotaValue,
            kecamatanValue,
            kelurahanValue,
            alamatValue,
            status_pernikahan || null,
            tanggungan,
            pekerjaan || null,
        ];

        // ==================================================
        // 15. MENJALANKAN QUERY DATABASE
        // ==================================================

        await db.execute(sql, values);

        // ==================================================
        // 16. MENGIRIM RESPONS BERHASIL
        // ==================================================

        return res.status(201).json({
            message: "Data calon penerima berhasil disimpan.",
        });

    } catch (error) {

        // ==================================================
        // 17. MENANGANI ERROR
        // ==================================================

        console.error(
            "Gagal menyimpan data penerima:",
            error
        );

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "NIK, email, atau nomor HP sudah terdaftar.",
            });
        }

        return res.status(500).json({
            message: "Gagal menyimpan data ke database.",
        });
    }
});

/* ==================================================
   REGISTRASI AKUN MUZAKKI
================================================== */

app.post("/api/pemberi", async (req, res) => {
    let connection;

    try {
        const {
            nama_lengkap,
            alamat_lengkap,
            email,
            no_hp,
            nik,
            npwp,
            password,
            konfirmasi_password,
        } = req.body;

        // 1. Validasi data wajib
        if (
            !nama_lengkap?.trim() ||
            !email?.trim() ||
            !no_hp?.trim() ||
            !password ||
            !konfirmasi_password
        ) {
            return res.status(400).json({
                message: "Data wajib belum lengkap.",
            });
        }

        // 2. Normalisasi data
        const namaValue = nama_lengkap.trim();
        const alamatValue = alamat_lengkap?.trim() || null;
        const emailValue = email.trim().toLowerCase();
        const noHpValue = no_hp.trim();
        const nikValue = nik?.trim() || null;
        const npwpValue = npwp?.trim() || null;

        // 3. Validasi email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(emailValue)) {
            return res.status(400).json({
                message: "Format email tidak valid.",
            });
        }

        // 4. Validasi nomor HP
        if (!/^\d{10,15}$/.test(noHpValue)) {
            return res.status(400).json({
                message: "Nomor HP harus terdiri dari 10-15 digit angka.",
            });
        }

        // 5. Validasi NIK jika diisi
        if (nikValue && !/^\d{16}$/.test(nikValue)) {
            return res.status(400).json({
                message: "NIK harus terdiri dari 16 digit angka.",
            });
        }

        // 6. Validasi NPWP jika diisi
        if (npwpValue && !/^\d{16}$/.test(npwpValue)) {
            return res.status(400).json({
                message: "NPWP harus terdiri dari 16 digit angka.",
            });
        }

        // 7. Validasi password
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password minimal 8 karakter.",
            });
        }

        if (password !== konfirmasi_password) {
            return res.status(400).json({
                message: "Konfirmasi password tidak sesuai.",
            });
        }

        // 8. Enkripsi password
        const passwordHash = await bcrypt.hash(password, 10);

        // 9. Mulai transaksi database
        connection = await db.getConnection();
        await connection.beginTransaction();

        // 10. Ambil ID terbesar dan kunci tabel selama transaksi
        const [idTerakhir] = await connection.query(
            "SELECT MAX(id_pemberi) AS id_terakhir FROM pemberi FOR UPDATE"
        );

        const idBaru = Number(idTerakhir[0].id_terakhir || 0) + 1;

        // 11. Simpan data Pemberi
        await connection.execute(
            `INSERT INTO pemberi (
                id_pemberi,
                nama_lengkap,
                alamat_lengkap,
                email,
                no_hp,
                password,
                nik,
                npwp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                idBaru,
                namaValue,
                alamatValue,
                emailValue,
                noHpValue,
                passwordHash,
                nikValue,
                npwpValue,
            ]
        );

        await connection.commit();

        return res.status(201).json({
            message: "Registrasi akun Muzakki berhasil.",
            akun: {
                id_pemberi: idBaru,
                nama_lengkap: namaValue,
                email: emailValue,
            },
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Gagal registrasi Muzakki:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email, nomor HP, NIK, atau NPWP sudah terdaftar.",
            });
        }

        return res.status(500).json({
            message: "Terjadi kesalahan saat registrasi akun Muzakki.",
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

 // ==================================================
// AMBIL JAWABAN KUESIONER BERDASARKAN NIK
// ==================================================

app.get("/api/jawaban-kuesioner", async (req, res) => {
    try {
        const nik = String(req.query.nik_penerima || "").trim();

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK penerima harus terdiri dari 16 digit.",
            });
        }

        const [rows] = await db.execute(
            `SELECT
                jk.id_jawaban,
                jk.nik_penerima,
                jk.id_pertanyaan,
                jk.id_kriteria,
                pk.pertanyaan,
                kp.nama_kriteria,
                jk.nilai_jawaban
             FROM jawaban_kuesioner AS jk
             LEFT JOIN pertanyaan_kuesioner AS pk
                ON pk.id_pertanyaan = jk.id_pertanyaan
             LEFT JOIN kriteria_pakar AS kp
                ON kp.id_kriteria = jk.id_kriteria
             WHERE jk.nik_penerima = ?
             ORDER BY jk.id_jawaban ASC`,
            [nik]
        );

        return res.status(200).json({
            message: "Jawaban kuesioner berhasil diambil.",
            total: rows.length,
            data: rows,
        });
    } catch (error) {
        console.error("Gagal mengambil jawaban kuesioner:", error.message);
        return res.status(500).json({
            message: "Gagal mengambil jawaban kuesioner.",
        });
    }
});


// ==================================================
// SIMPAN JAWABAN KUESIONER
// ==================================================

app.post("/api/jawaban-kuesioner", async (req, res) => {
    let connection;

    try {
        const { nik_penerima, jawaban } = req.body;

        const nik = String(nik_penerima || "").trim();

        // Validasi NIK
        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK harus terdiri dari 16 digit."
            });
        }

        // Validasi jawaban
        if (!Array.isArray(jawaban) || jawaban.length === 0) {
            return res.status(400).json({
                message: "Jawaban kuesioner belum diisi."
            });
        }

        // Validasi setiap jawaban
        const daftarIdPertanyaan = new Set();

        for (const item of jawaban) {
            const idPertanyaan = Number(item.id_pertanyaan);
            const nilaiJawaban = item.nilai_jawaban;

            if (
                !Number.isInteger(idPertanyaan) ||
                idPertanyaan <= 0 ||
                nilaiJawaban === undefined ||
                nilaiJawaban === null ||
                String(
                    Array.isArray(nilaiJawaban)
                        ? nilaiJawaban.join(",")
                        : nilaiJawaban
                ).trim() === ""
            ) {
                return res.status(400).json({
                    message: "Terdapat jawaban kuesioner yang tidak valid."
                });
            }

            if (daftarIdPertanyaan.has(idPertanyaan)) {
                return res.status(400).json({
                    message: "Terdapat pertanyaan yang dijawab lebih dari satu kali."
                });
            }

            daftarIdPertanyaan.add(idPertanyaan);
        }

        // Ambil data penerima
        const [penerimaRows] = await db.execute(
            `SELECT nik, nama_lengkap, nomor_pengajuan, token_verifikasi
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        if (penerimaRows.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan."
            });
        }

        const penerima = penerimaRows[0];

        // Ambil data pertanyaan
        const idPertanyaanList = jawaban.map(item =>
            Number(item.id_pertanyaan)
        );

        const placeholders = idPertanyaanList.map(() => "?").join(",");

        const [pertanyaanRows] = await db.execute(
            `SELECT
                id_pertanyaan,
                id_kriteria,
                tipe_jawaban,
                opsi_jawaban,
                wajib_diisi
             FROM pertanyaan_kuesioner
             WHERE id_pertanyaan IN (${placeholders})`,
            idPertanyaanList
        );

        if (pertanyaanRows.length !== jawaban.length) {
            return res.status(400).json({
                message: "Ada pertanyaan yang tidak ditemukan."
            });
        }

        // Validasi dan siapkan jawaban
        const pertanyaanMap = new Map(
            pertanyaanRows.map(item => [
                Number(item.id_pertanyaan),
                item
            ])
        );

        const jawabanUntukDisimpan = [];

        for (const item of jawaban) {
            const idPertanyaan = Number(item.id_pertanyaan);
            const pertanyaan = pertanyaanMap.get(idPertanyaan);

            if (!pertanyaan) {
                return res.status(400).json({
                    message: `Pertanyaan dengan ID ${idPertanyaan} tidak ditemukan.`
                });
            }

            let nilaiJawaban = item.nilai_jawaban;

            // Checkbox dapat dikirim sebagai array
            if (Array.isArray(nilaiJawaban)) {
                nilaiJawaban = JSON.stringify(nilaiJawaban);
            } else {
                nilaiJawaban = String(nilaiJawaban).trim();
            }

            if (!nilaiJawaban) {
                return res.status(400).json({
                    message: "Jawaban tidak boleh kosong."
                });
            }

            // Validasi panjang karena kolom nilai_jawaban VARCHAR(255)
            if (nilaiJawaban.length > 255) {
                return res.status(400).json({
                    message: `Jawaban pertanyaan nomor ${idPertanyaan} terlalu panjang.`
                });
            }

            // Validasi pilihan jawaban jika tersedia
            let opsi = pertanyaan.opsi_jawaban;

            if (typeof opsi === "string") {
                try {
                    opsi = JSON.parse(opsi);
                } catch {
                    opsi = null;
                }
            }

            const tipe = String(
                pertanyaan.tipe_jawaban || ""
            ).toLowerCase();

            if (
                opsi &&
                Array.isArray(opsi) &&
                ["pilihan", "dropdown", "select", "radio"].includes(tipe)
            ) {
                if (!opsi.includes(nilaiJawaban)) {
                    return res.status(400).json({
                        message: `Pilihan jawaban pertanyaan nomor ${idPertanyaan} tidak valid.`
                    });
                }
            }

            if (
                tipe === "checkbox" &&
                opsi &&
                Array.isArray(opsi)
            ) {
                let pilihanCheckbox;

                try {
                    pilihanCheckbox = JSON.parse(nilaiJawaban);
                } catch {
                    return res.status(400).json({
                        message: `Format jawaban checkbox pertanyaan nomor ${idPertanyaan} tidak valid.`
                    });
                }

                if (
                    !Array.isArray(pilihanCheckbox) ||
                    pilihanCheckbox.some(pilihan => !opsi.includes(pilihan))
                ) {
                    return res.status(400).json({
                        message: `Pilihan checkbox pertanyaan nomor ${idPertanyaan} tidak valid.`
                    });
                }
            }

            jawabanUntukDisimpan.push({
                id_pertanyaan: idPertanyaan,
                id_kriteria: pertanyaan.id_kriteria,
                nilai_jawaban: nilaiJawaban
            });
        }

        // Mulai transaksi database
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Hapus jawaban lama milik penerima
        await connection.execute(
            `DELETE FROM jawaban_kuesioner
             WHERE nik_penerima = ?`,
            [nik]
        );

        // Ambil ID jawaban terbesar
        const [maxIdRows] = await connection.execute(
            `SELECT COALESCE(MAX(id_jawaban), 0) AS max_id
             FROM jawaban_kuesioner`
        );

        let idJawaban = Number(maxIdRows[0].max_id) + 1;

        // Simpan jawaban dengan ID manual
        for (const item of jawabanUntukDisimpan) {
            await connection.execute(
                `INSERT INTO jawaban_kuesioner (
                    id_jawaban,
                    nik_penerima,
                    id_pertanyaan,
                    id_kriteria,
                    nilai_jawaban
                ) VALUES (?, ?, ?, ?, ?)`,
                [
                    idJawaban,
                    nik,
                    item.id_pertanyaan,
                    item.id_kriteria,
                    item.nilai_jawaban
                ]
            );

            idJawaban++;
        }

        // Buat nomor pengajuan dan token jika belum tersedia
        const nomorPengajuan =
            penerima.nomor_pengajuan || buatNomorPengajuan();

        const tokenVerifikasi =
            penerima.token_verifikasi || buatTokenVerifikasi();

        // Perbarui data pengajuan penerima
        await connection.execute(
            `UPDATE penerima
             SET
                nomor_pengajuan = ?,
                token_verifikasi = ?
             WHERE nik = ?`,
            [
                nomorPengajuan,
                tokenVerifikasi,
                nik
            ]
        );

        // Simpan transaksi
        await connection.commit();

        return res.status(201).json({
            message: "Jawaban kuesioner berhasil disimpan.",
            jumlah_jawaban: jawabanUntukDisimpan.length,
            pengajuan: {
                nik: nik,
                nama_lengkap: penerima.nama_lengkap,
                nomor_pengajuan: nomorPengajuan,
                token_verifikasi: tokenVerifikasi
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(
            "Gagal menyimpan jawaban kuesioner:",
            error
        );

        return res.status(500).json({
            message: "Gagal menyimpan jawaban kuesioner.",
            error: error.message
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});



/* ==================================================
   SIMPAN DOKUMEN PENDUKUNG
================================================== */

app.post(
    "/api/bukti-pendukung",
    upload.single("file"),
    async (req, res) => {
        let connection;
        let transactionStarted = false;

        try {
            const nik = String(req.body.nik_penerima || "").trim();
            const idPertanyaan = Number(req.body.id_pertanyaan);

            // Validasi NIK dan ID pertanyaan
            if (
                !/^\d{16}$/.test(nik) ||
                !Number.isInteger(idPertanyaan) ||
                idPertanyaan <= 0
            ) {
                await hapusFile(req.file?.path);

                return res.status(400).json({
                    message:
                        "NIK penerima dan ID pertanyaan wajib diisi dengan benar.",
                });
            }

            // Validasi file
            if (!req.file) {
                return res.status(400).json({
                    message: "File bukti pendukung wajib diunggah.",
                });
            }

            connection = await db.getConnection();

            // Pastikan penerima terdaftar
            const [penerima] = await connection.execute(
                `SELECT nik
                 FROM penerima
                 WHERE nik = ?
                 LIMIT 1`,
                [nik]
            );

            if (penerima.length === 0) {
                await hapusFile(req.file.path);

                return res.status(404).json({
                    message: "Data calon penerima tidak ditemukan.",
                });
            }

            // Ambil informasi pertanyaan
            const [pertanyaanRows] = await connection.execute(
                `SELECT
                    id_pertanyaan,
                    id_kriteria,
                    tipe_jawaban,
                    tampilkan_upload_jika_ya,
                    upload_wajib,
                    label_upload
                 FROM pertanyaan_kuesioner
                 WHERE id_pertanyaan = ?
                 LIMIT 1`,
                [idPertanyaan]
            );

            if (pertanyaanRows.length === 0) {
                await hapusFile(req.file.path);

                return res.status(404).json({
                    message: "Pertanyaan kuesioner tidak ditemukan.",
                });
            }

            const pertanyaan = pertanyaanRows[0];
            const idKriteria = Number(pertanyaan.id_kriteria);

            // Pastikan pertanyaan menyediakan fasilitas upload
            if (
                !Number(pertanyaan.tampilkan_upload_jika_ya) &&
                !Number(pertanyaan.upload_wajib)
            ) {
                await hapusFile(req.file.path);

                return res.status(400).json({
                    message:
                        "Pertanyaan ini tidak menyediakan unggah bukti pendukung.",
                });
            }

            // Pastikan jawaban pertanyaan sudah tersimpan
            const [jawabanRows] = await connection.execute(
                `SELECT nilai_jawaban
                 FROM jawaban_kuesioner
                 WHERE nik_penerima = ?
                   AND id_pertanyaan = ?
                 LIMIT 1`,
                [nik, idPertanyaan]
            );

            if (jawabanRows.length === 0) {
                await hapusFile(req.file.path);

                return res.status(400).json({
                    message:
                        "Jawaban pertanyaan harus disimpan sebelum mengunggah bukti.",
                });
            }

            // Mulai transaksi database
            await connection.beginTransaction();
            transactionStarted = true;

            // Ambil dokumen lama untuk pertanyaan yang sama
            const [dokumenLama] = await connection.execute(
                `SELECT path_file
                 FROM bukti_pendukung
                 WHERE nik_penerima = ?
                   AND id_pertanyaan = ?`,
                [nik, idPertanyaan]
            );

            // Hapus catatan dokumen lama
            await connection.execute(
                `DELETE FROM bukti_pendukung
                 WHERE nik_penerima = ?
                   AND id_pertanyaan = ?`,
                [nik, idPertanyaan]
            );

            // Ambil ID bukti terbesar
            const [maxIdRows] = await connection.execute(
                `SELECT COALESCE(MAX(id_bukti), 0) AS max_id
                 FROM bukti_pendukung`
            );

            const idBukti = Number(maxIdRows[0].max_id) + 1;

            // Buat path publik file
            const pathPublik =
                `/uploads/bukti-pendukung/${req.file.filename}`;

            // Simpan dokumen baru
            await connection.execute(
                `INSERT INTO bukti_pendukung (
                    id_bukti,
                    nik_penerima,
                    id_pertanyaan,
                    id_kriteria,
                    nama_file,
                    nama_file_simpan,
                    path_file,
                    tipe_file,
                    ukuran_file
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    idBukti,
                    nik,
                    idPertanyaan,
                    idKriteria,
                    req.file.originalname,
                    req.file.filename,
                    pathPublik,
                    req.file.mimetype,
                    req.file.size,
                ]
            );

            // Simpan transaksi
            await connection.commit();
            transactionStarted = false;

            // Hapus file lama setelah database berhasil
            for (const dokumen of dokumenLama) {
                if (dokumen.path_file) {
                    const namaFileLama = path.basename(
                        dokumen.path_file
                    );

                    await hapusFile(
                        path.join(uploadRoot, namaFileLama)
                    );
                }
            }

            return res.status(201).json({
                message:
                    "Dokumen pendukung berhasil disimpan.",
                dokumen: {
                    id_bukti: idBukti,
                    nama_file: req.file.originalname,
                    id_pertanyaan: idPertanyaan,
                    id_kriteria: idKriteria,
                    path_file: pathPublik,
                },
            });

        } catch (error) {
            // Rollback jika transaksi gagal
            if (connection && transactionStarted) {
                await connection.rollback().catch(
                    (rollbackError) => {
                        console.error(
                            "Gagal rollback transaksi dokumen:",
                            rollbackError.message
                        );
                    }
                );
            }

            await hapusFile(req.file?.path);

            console.error(
                "Gagal menyimpan dokumen pendukung:",
                error
            );

            return res.status(500).json({
                message: "Gagal menyimpan dokumen pendukung.",
                error: error.message,
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

/* ==================================================
   FINALISASI KUESIONER SEBELUM EVALUASI PAKAR
================================================== */

app.post("/api/pakar/finalisasi/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                success: false,
                message: "NIK tidak valid."
            });
        }

        // 1. Pastikan penerima sudah memiliki jawaban
        const [kriteriaRows] = await db.execute(
            `SELECT DISTINCT id_kriteria
             FROM jawaban_kuesioner
             WHERE nik_penerima = ?`,
            [nik]
        );

        if (kriteriaRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Belum ada jawaban kuesioner."
            });
        }

        // Satu pengisian hanya boleh menggunakan satu kriteria/asnaf.
        if (kriteriaRows.length > 1) {
            return res.status(400).json({
                success: false,
                message: "Ditemukan jawaban dari lebih dari satu kelompok kriteria. Periksa kembali data kuesioner."
            });
        }

        const idKriteria = kriteriaRows[0].id_kriteria;

        // 2. Periksa pertanyaan wajib yang belum dijawab
        const [pertanyaanBelumDijawab] = await db.execute(
            `SELECT q.id_pertanyaan
             FROM pertanyaan_kuesioner q
             LEFT JOIN jawaban_kuesioner j
                ON j.id_pertanyaan = q.id_pertanyaan
                AND j.id_kriteria = q.id_kriteria
                AND j.nik_penerima = ?
             WHERE q.id_kriteria = ?
                AND q.wajib_diisi = 1
                AND (
                    j.id_jawaban IS NULL
                    OR TRIM(j.nilai_jawaban) = ''
                )`,
            [nik, idKriteria]
        );

        if (pertanyaanBelumDijawab.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Masih ada pertanyaan wajib yang belum dijawab.",
                pertanyaan_belum_dijawab:
                    pertanyaanBelumDijawab.map(item => item.id_pertanyaan)
            });
        }

        // 3. Periksa bukti yang diwajibkan
        // Bukti diwajibkan jika upload_wajib = 1
        // dan jawaban penerima adalah Ya/Iya/Yes.
        const [buktiBelumDiunggah] = await db.execute(
            `SELECT q.id_pertanyaan
             FROM pertanyaan_kuesioner q
             INNER JOIN jawaban_kuesioner j
                ON j.id_pertanyaan = q.id_pertanyaan
                AND j.id_kriteria = q.id_kriteria
                AND j.nik_penerima = ?
             WHERE q.id_kriteria = ?
                AND q.upload_wajib = 1
                AND LOWER(TRIM(j.nilai_jawaban)) IN ('ya', 'iya', 'yes')
                AND NOT EXISTS (
                    SELECT 1
                    FROM bukti_pendukung b
                    WHERE b.nik_penerima = ?
                      AND b.id_pertanyaan = q.id_pertanyaan
                )`,
            [nik, idKriteria, nik]
        );

        if (buktiBelumDiunggah.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Masih ada bukti pendukung wajib yang belum diunggah.",
                bukti_belum_diunggah:
                    buktiBelumDiunggah.map(item => item.id_pertanyaan)
            });
        }

        // 4. Semua data sudah lengkap.
        // Evaluasi IF-THEN akan dijalankan pada tahap berikutnya.
        return res.status(200).json({
            success: true,
            siap_dievaluasi: true,
            id_kriteria: idKriteria,
            message: "Pengisian kuesioner dan bukti pendukung sudah lengkap. Data siap dievaluasi oleh sistem pakar."
        });

    } catch (error) {
        console.error("Error finalisasi kuesioner:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat memeriksa kelengkapan kuesioner."
        });
    }
});

// ==================================================
// AMBIL INFORMASI PENGAJUAN CALON PENERIMA
// ==================================================


app.get("/api/pengajuan/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();

        if (!nik) {
            return res.status(400).json({
                message: "NIK wajib diisi.",
            });
        }

        const [rows] = await db.execute(
            `SELECT
                nama_lengkap,
                nomor_pengajuan,
                DATE_FORMAT(
                    created_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS tanggal_pengajuan,
                status_pengajuan,
                status_akun,
                token_verifikasi,
                golongan_mustahik,
                catatan_admin,
                tanggal_verifikasi
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Data pengajuan tidak ditemukan.",
            });
        }

        const data = rows[0];

        const nomorPengajuan =
            data.nomor_pengajuan || buatNomorPengajuan();

        const tokenVerifikasi =
            data.token_verifikasi || buatTokenVerifikasi();

        if (!data.nomor_pengajuan || !data.token_verifikasi) {
            await db.execute(
                `UPDATE penerima
                 SET nomor_pengajuan = ?,
                     token_verifikasi = ?
                 WHERE nik = ?`,
                [nomorPengajuan, tokenVerifikasi, nik]
            );
        }

        return res.status(200).json({
            message: "Informasi pengajuan berhasil diambil.",
            pengajuan: {
                ...data,
                nomor_pengajuan: nomorPengajuan,
                token_verifikasi: tokenVerifikasi,
            },
        });
    } catch (error) {
        console.error(
            "Gagal mengambil informasi pengajuan:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil informasi pengajuan.",
        });
    }
});



// ==================================================
// CEK STATUS PENGAJUAN DAN HASIL EVALUASI SISTEM PAKAR
// ==================================================

app.get("/api/cek-status/:token", async (req, res) => {
    try {
        const token = String(
            req.params.token || ""
        ).trim().toUpperCase();

        if (!token) {
            return res.status(400).json({
                message: "Token wajib diisi.",
            });
        }

        // 1. Ambil data pengajuan penerima
        const [rows] = await db.execute(
            `SELECT
                nik,
                nama_lengkap,
                nomor_pengajuan,
                DATE_FORMAT(
                    created_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS tanggal_pengajuan,
                status_pengajuan,
                status_akun,
                golongan_mustahik,
                catatan_admin,
                tanggal_verifikasi,
                token_verifikasi
             FROM penerima
             WHERE token_verifikasi = ?
             LIMIT 1`,
            [token]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message:
                    "Token tidak ditemukan. Periksa kembali token Anda.",
            });
        }

        const penerima = rows[0];

        // 2. Ambil evaluasi sistem pakar terbaru
        const [evaluasiRows] = await db.execute(
            `SELECT
                id_evaluasi,
                DATE_FORMAT(
                    tanggal_evaluasi,
                    '%Y-%m-%d %H:%i:%s'
                ) AS tanggal_evaluasi,
                status_evaluasi,
                catatan
             FROM evaluasi_pakar
             WHERE nik_penerima = ?
             ORDER BY id_evaluasi DESC
             LIMIT 1`,
            [penerima.nik]
        );

        let evaluasiPakar = null;
        let detailHasilPakar = [];

        if (evaluasiRows.length > 0) {
            evaluasiPakar = evaluasiRows[0];

            // 3. Ambil detail hasil evaluasi
            const [detailRows] = await db.execute(
                `SELECT
                    id_hasil,
                    id_asnaf,
                    id_aturan,
                    skor,
                    alasan
                 FROM detail_hasil_pakar
                 WHERE id_evaluasi = ?
                 ORDER BY id_hasil ASC`,
                [evaluasiPakar.id_evaluasi]
            );

            detailHasilPakar = detailRows;
        }

        return res.status(200).json({
            message: "Status pengajuan berhasil ditemukan.",
            pengajuan: penerima,
            evaluasi_pakar: evaluasiPakar,
            detail_hasil_pakar: detailHasilPakar,
        });

    } catch (error) {
        console.error(
            "Gagal mengecek status pengajuan:",
            error.message
        );

        return res.status(500).json({
            message:
                "Terjadi kesalahan saat mengecek status pengajuan.",
        });
    }
});

// ================================================
// DAFTAR PENGAJUAN ADMIN
// ================================================
app.get("/api/admin/pengajuan", async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT
                nik,
                nama_lengkap,
                nomor_pengajuan,
                created_at,
                status_pengajuan
             FROM penerima
             WHERE nomor_pengajuan IS NOT NULL
               AND nomor_pengajuan <> ''
             ORDER BY created_at DESC`
        );

        return res.status(200).json({
            message: "Daftar pengajuan berhasil diambil.",
            total: rows.length,
            pengajuan: rows,
        });
    } catch (error) {
        console.error(
            "Gagal mengambil daftar pengajuan:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil daftar pengajuan.",
        });
    }
});



/* ==================================================
   DETAIL PENGAJUAN ADMIN
================================================== */

app.get("/api/admin/pengajuan/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK pengajuan tidak valid.",
            });
        }

        // 1. Ambil data penerima
        const [rows] = await db.execute(
            `SELECT
                nik,
                nama_lengkap,
                tempat_lahir,
                tanggal_lahir,
                usia,
                jenis_kelamin,
                email,
                no_hp,
                provinsi,
                kota,
                kecamatan,
                kelurahan,
                alamat_lengkap,
                status_pernikahan,
                jumlah_tanggungan,
                pekerjaan,
                nomor_pengajuan,
                created_at,
                status_pengajuan,
                status_akun,
                hasil_sistem_pakar,
                file_bukti_pendukung,
                golongan_mustahik,
                catatan_admin,
                tanggal_verifikasi
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Pengajuan tidak ditemukan.",
            });
        }

        const pengajuan = rows[0];

        // 2. Ambil evaluasi sistem pakar terbaru
        const [evaluasiRows] = await db.execute(
            `SELECT
                id_evaluasi,
                nik_penerima,
                tanggal_evaluasi,
                status_evaluasi,
                catatan
             FROM evaluasi_pakar
             WHERE nik_penerima = ?
             ORDER BY tanggal_evaluasi DESC, id_evaluasi DESC
             LIMIT 1`,
            [nik]
        );

        const evaluasiPakar = evaluasiRows[0] || null;

        // 3. Ambil hasil aturan Forward Chaining
        let detailHasilPakar = [];

        if (evaluasiPakar) {
            const [detailRows] = await db.execute(
                `SELECT
                    dhp.id_asnaf,
                    dhp.id_aturan,
                    dhp.skor,
                    dhp.alasan,
                    kp.nama_kriteria AS nama_asnaf
                 FROM detail_hasil_pakar AS dhp
                 LEFT JOIN kriteria_pakar AS kp
                    ON kp.id_kriteria = dhp.id_asnaf
                 WHERE dhp.id_evaluasi = ?
                 ORDER BY dhp.id_asnaf ASC`,
                [evaluasiPakar.id_evaluasi]
            );

            detailHasilPakar = detailRows;
        }

        // 4. Bentuk nama hasil sistem pakar
        let hasilSistemPakar = "-";

        if (detailHasilPakar.length > 0) {
            hasilSistemPakar = detailHasilPakar
                .map((item) => item.nama_asnaf)
                .filter(Boolean)
                .join(", ");
        } else if (
            evaluasiPakar?.status_evaluasi ===
            "Tidak Ada Rekomendasi"
        ) {
            hasilSistemPakar = "Tidak Ada Rekomendasi";
        } else if (evaluasiPakar) {
            hasilSistemPakar = "Belum ada rekomendasi";
        }

        // 5. Masukkan hasil sistem pakar ke data pengajuan
        pengajuan.hasil_sistem_pakar = hasilSistemPakar;

        // 6. Ambil jawaban kuesioner
        const [jawaban] = await db.execute(
            `SELECT
                jk.id_jawaban,
                jk.id_pertanyaan,
                jk.id_kriteria,
                pk.pertanyaan,
                kp.nama_kriteria,
                jk.nilai_jawaban
             FROM jawaban_kuesioner AS jk
             LEFT JOIN pertanyaan_kuesioner AS pk
                ON pk.id_pertanyaan = jk.id_pertanyaan
             LEFT JOIN kriteria_pakar AS kp
                ON kp.id_kriteria = jk.id_kriteria
             WHERE jk.nik_penerima = ?
             ORDER BY jk.id_pertanyaan ASC, jk.id_jawaban ASC`,
            [nik]
        );

        // 7. Ambil dokumen pendukung
        const [dokumen] = await db.execute(
            `SELECT
                bp.id_bukti,
                bp.id_pertanyaan,
                bp.id_kriteria,
                pk.pertanyaan,
                bp.nama_file,
                bp.path_file,
                bp.tipe_file,
                bp.ukuran_file,
                bp.created_at
             FROM bukti_pendukung AS bp
             LEFT JOIN pertanyaan_kuesioner AS pk
                ON pk.id_pertanyaan = bp.id_pertanyaan
             WHERE bp.nik_penerima = ?
             ORDER BY bp.id_pertanyaan ASC, bp.id_bukti ASC`,
            [nik]
        );

        // 8. Kirim seluruh data ke frontend
        return res.status(200).json({
            message: "Detail pengajuan berhasil diambil.",
            pengajuan,
            evaluasi_pakar: evaluasiPakar,
            detail_hasil_pakar: detailHasilPakar,
            jawaban,
            dokumen,
        });

    } catch (error) {
        console.error(
            "Gagal mengambil detail pengajuan:",
            error
        );

        return res.status(500).json({
            message: "Gagal mengambil detail pengajuan.",
        });
    }
});

// ==================================================
// DAFTAR ADMIN
// ==================================================

app.get("/api/admin", async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT
                id_admin,
                nama_lengkap,
                alamat_lengkap,
                email,
                no_hp,
                created_at
             FROM admin
             ORDER BY id_admin DESC`
        );

        return res.status(200).json({
            admins: rows,
        });
    } catch (error) {
        console.error(
            "Gagal mengambil daftar admin:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil daftar admin.",
        });
    }
});


// ==================================================
// TAMBAH ADMIN
// ==================================================

app.post("/api/admin", async (req, res) => {
    try {
        const {
            nama_lengkap,
            alamat_lengkap,
            email,
            no_hp,
            password,
        } = req.body;

        if (
            !nama_lengkap?.trim() ||
            !alamat_lengkap?.trim() ||
            !email?.trim() ||
            !no_hp?.trim() ||
            !password
        ) {
            return res.status(400).json({
                message:
                    "Semua kolom wajib diisi.",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message:
                    "Password minimal 8 karakter.",
            });
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                email.trim()
            )
        ) {
            return res.status(400).json({
                message: "Format email tidak valid.",
            });
        }

        const [existing] = await db.execute(
            `SELECT id_admin
             FROM admin
             WHERE email = ? OR no_hp = ?
             LIMIT 1`,
            [email.trim(), no_hp.trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message:
                    "Email atau nomor HP sudah terdaftar.",
            });
        }

        const passwordHash = await bcrypt.hash(
            password,
            10
        );

        const [result] = await db.execute(
            `INSERT INTO admin (
                nama_lengkap,
                alamat_lengkap,
                email,
                no_hp,
                password
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                nama_lengkap.trim(),
                alamat_lengkap.trim(),
                email.trim(),
                no_hp.trim(),
                passwordHash,
            ]
        );

        const [rows] = await db.execute(
            `SELECT
                id_admin,
                nama_lengkap,
                alamat_lengkap,
                email,
                no_hp,
                created_at
             FROM admin
             WHERE id_admin = ?
             LIMIT 1`,
            [result.insertId]
        );

        return res.status(201).json({
            message: "Admin berhasil ditambahkan.",
            admin: rows[0],
        });
    } catch (error) {
        console.error(
            "Gagal menambahkan admin:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal menambahkan admin.",
        });
    }
});


/* ==================================================
   SIMPAN HASIL VERIFIKASI ADMIN
================================================== */

app.put("/api/admin/pengajuan/:nik/verifikasi", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();
        const { hasil, golongan, catatan } = req.body;

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK pengajuan tidak valid.",
            });
        }

        if (!["Diterima", "Ditolak"].includes(hasil)) {
            return res.status(400).json({
                message: "Hasil verifikasi tidak valid.",
            });
        }

        const daftarGolongan = [
            "Fakir",
            "Miskin",
            "Amil",
            "Muallaf",
            "Riqab",
            "Gharim",
            "Fisabilillah",
            "Ibnu Sabil",
        ];

        if (!daftarGolongan.includes(golongan)) {
            return res.status(400).json({
                message: "Golongan mustahik tidak valid.",
            });
        }

        const [rows] = await db.execute(
            `SELECT nik
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Pengajuan tidak ditemukan.",
            });
        }

        const statusAkun =
            hasil === "Diterima"
                ? "Penerima Lolos"
                : "Calon Penerima";

        await db.execute(
            `UPDATE penerima
             SET status_pengajuan = ?,
                 status_akun = ?,
                 golongan_mustahik = ?,
                 catatan_admin = ?,
                 tanggal_verifikasi = CURRENT_TIMESTAMP
             WHERE nik = ?`,
            [
                hasil,
                statusAkun,
                golongan,
                catatan || null,
                nik,
            ]
        );

        // Ambil data terbaru setelah berhasil disimpan
        const [dataTerbaru] = await db.execute(
            `SELECT
                status_pengajuan,
                status_akun,
                golongan_mustahik,
                catatan_admin,
                tanggal_verifikasi
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        return res.status(200).json({
            message: "Status verifikasi berhasil disimpan.",
            ...dataTerbaru[0],
        });

    } catch (error) {
        console.error(
            "Gagal menyimpan verifikasi:",
            error
        );

        return res.status(500).json({
            message: "Gagal menyimpan hasil verifikasi.",
        });
    }
});


// ==================================================
// LOGIN ADMIN, MUSTAHIQ, MUZAKKI 
// ==================================================

app.post("/api/login", async (req, res) => {
    try {
        const { login, password } = req.body;

        if (!login?.trim() || !password) {
            return res.status(400).json({
                message: "Email/no. HP dan kata sandi wajib diisi.",
            });
        }

        const identifier = login.trim();

        // 1. Periksa akun admin
        const [admins] = await db.execute(
            `SELECT id_admin AS id, nama_lengkap, email,
                    no_hp, password
             FROM admin
             WHERE email = ? OR no_hp = ?
             LIMIT 1`,
            [identifier, identifier]
        );

        if (admins.length > 0) {
            const akun = admins[0];

            if (
                akun.password &&
                await bcrypt.compare(password, akun.password)
            ) {
                return res.json({
                    message: "Login admin berhasil.",
                    role: "admin",
                    token: buatToken("admin", akun.id),
                    akun: {
                        id: akun.id,
                        nama_lengkap: akun.nama_lengkap,
                        email: akun.email,
                    },
                });
            }
        }

        // 2. Periksa akun penerima yang sudah diterima
        const [penerima] = await db.execute(
            `SELECT nik AS id, nama_lengkap, email, no_hp,
                    password_hash, status_pengajuan
             FROM penerima
             WHERE email = ? OR no_hp = ?
             LIMIT 1`,
            [identifier, identifier]
        );

        if (penerima.length > 0) {
            const akun = penerima[0];

            if (akun.status_pengajuan !== "Diterima") {
                return res.status(403).json({
                    message:
                        "Akun belum diterima sebagai penerima zakat.",
                });
            }

            if (
                akun.password_hash &&
                await bcrypt.compare(password, akun.password_hash)
            ) {
                return res.json({
                    message: "Login penerima berhasil.",
                    role: "penerima",
                    token: buatToken("penerima", akun.id),
                    akun: {
                        id: akun.id,
                        nama_lengkap: akun.nama_lengkap,
                        email: akun.email,
                    },
                });
            }
        }

        // 3. Periksa akun pemberi zakat
        const [pemberi] = await db.execute(
            `SELECT id_pemberi AS id, nama_lengkap, email,
                    no_hp, password
             FROM pemberi
             WHERE email = ? OR no_hp = ?
             LIMIT 1`,
            [identifier, identifier]
        );

        if (pemberi.length > 0) {
            const akun = pemberi[0];

            if (
                akun.password &&
                await bcrypt.compare(password, akun.password)
            ) {
                return res.json({
                   message: "Login pemberi berhasil.",
                   role: "pemberi",
                   token: buatToken("pemberi", akun.id),
                   akun: {
                   id: akun.id,
                   id_pemberi: akun.id,
                   nama_lengkap: akun.nama_lengkap,
                   email: akun.email,
                   no_hp: akun.no_hp,
                },
});
            }
        }

        return res.status(401).json({
            message: "Email/no. HP atau kata sandi tidak sesuai.",
        });
    } catch (error) {
        console.error("Gagal login:", error.message);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server.",
        });
    }
});


// ==================================================
// LUPA KATA SANDI
// ==================================================

app.post("/api/forgot-password", async (req, res) => {
    try {
        const { email } = req.body;

        if (!email?.trim()) {
            return res.status(400).json({
                message: "Email wajib diisi.",
            });
        }

        const emailUser = email.trim().toLowerCase();

        // Cari akun berdasarkan email
        let akun = null;
        let tabel = "";
        let kolomId = "";

        // 1. Cari admin
        const [admins] = await db.execute(
            `SELECT id_admin AS id, nama_lengkap, email
             FROM admin WHERE LOWER(email) = ? LIMIT 1`,
            [emailUser]
        );

        if (admins.length > 0) {
            akun = admins[0];
            tabel = "admin";
            kolomId = "id_admin";
        }

        // 2. Cari penerima
        if (!akun) {
            const [penerima] = await db.execute(
                `SELECT nik AS id, nama_lengkap, email
                 FROM penerima WHERE LOWER(email) = ? LIMIT 1`,
                [emailUser]
            );

            if (penerima.length > 0) {
                akun = penerima[0];
                tabel = "penerima";
                kolomId = "nik";
            }
        }

        // 3. Cari pemberi
        if (!akun) {
            const [pemberi] = await db.execute(
                `SELECT id_pemberi AS id, nama_lengkap, email
                 FROM pemberi WHERE LOWER(email) = ? LIMIT 1`,
                [emailUser]
            );

            if (pemberi.length > 0) {
                akun = pemberi[0];
                tabel = "pemberi";
                kolomId = "id_pemberi";
            }
        }

        // Pesan dibuat sama agar email terdaftar tidak mudah ditebak
        const pesanUmum = {
            message:
                "Jika email terdaftar, tautan reset kata sandi akan dikirim ke email tersebut.",
        };

        if (!akun) {
            return res.json(pesanUmum);
        }

        // Buat token acak
        const token = crypto.randomBytes(32).toString("hex");

        // Simpan hash token, bukan token aslinya
        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Token berlaku 15 menit
        const expiry = new Date(Date.now() + 15 * 60 * 1000);

        await db.execute(
            `UPDATE ${tabel}
             SET reset_token = ?, reset_token_expiry = ?
             WHERE ${kolomId} = ?`,
            [tokenHash, expiry, akun.id]
        );

        // Alamat halaman reset di frontend
        const frontendURL =
            process.env.FRONTEND_URL || "http://localhost:5174";

        const resetLink =
            `${frontendURL}/reset-password?token=${token}`;

        
// Kirim email

await transporter.sendMail({
    from: `"ZAKATARA" <${process.env.EMAIL_USER}>`,
    to: akun.email,
    subject: "Reset Kata Sandi ZAKATARA",

    html: `
        <div style="font-family: Arial, sans-serif; max-width: 550px; margin: auto; padding: 25px; border: 1px solid #eee; border-radius: 12px;">

            <h2 style="color: #F7941D;">
                ZAKATARA
            </h2>

            <p>Halo, ${akun.nama_lengkap}.</p>

            <p>
                Kami menerima permintaan untuk mengatur ulang
                kata sandi akun ZAKATARA kamu.
            </p>

            <p>
                Klik tombol berikut untuk membuat kata sandi baru:
            </p>

            <a href="${resetLink}"
                style="display: inline-block; background: #F7941D; color: white; padding: 12px 22px; text-decoration: none; border-radius: 8px;">
                Reset Kata Sandi
            </a>

            <p style="margin-top: 20px;">
                Tautan ini hanya berlaku selama 15 menit.
            </p>

            <p>
                Jika kamu tidak meminta reset kata sandi,
                abaikan email ini.
            </p>

            <hr />

            <small style="color: #888;">
                Email otomatis dari Sistem ZAKATARA.
            </small>
        </div>
    `,
});


        return res.json(pesanUmum);

    } catch (error) {
        console.error("Gagal mengirim email reset:", error);

        return res.status(500).json({
            message: "Gagal mengirim email reset kata sandi.",
        });
    }
});


// ==================================================
// RESET KATA SANDI BARU
// ==================================================

app.post("/api/reset-password", async (req, res) => {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                message: "Token dan kata sandi baru wajib diisi.",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Kata sandi minimal 8 karakter.",
            });
        }

        // Hash token dari tautan email
        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Periksa token di masing-masing tabel
        const daftarTabel = [
            {
                tabel: "admin",
                kolomId: "id_admin",
                kolomPassword: "password",
            },
            {
                tabel: "penerima",
                kolomId: "nik",
                kolomPassword: "password_hash",
            },
            {
                tabel: "pemberi",
                kolomId: "id_pemberi",
                kolomPassword: "password",
            },
        ];

        let akun = null;
        let tabelAkun = null;

        for (const item of daftarTabel) {
            const [hasil] = await db.execute(
                `SELECT ${item.kolomId} AS id
                 FROM ${item.tabel}
                 WHERE reset_token = ?
                 AND reset_token_expiry > NOW()
                 LIMIT 1`,
                [tokenHash]
            );

            if (hasil.length > 0) {
                akun = hasil[0];
                tabelAkun = item;
                break;
            }
        }

        if (!akun) {
            return res.status(400).json({
                message:
                    "Tautan reset tidak valid atau sudah kedaluwarsa.",
            });
        }

        // Enkripsi kata sandi baru
        const passwordHash = await bcrypt.hash(password, 10);

        // Simpan kata sandi baru dan hapus token
        await db.execute(
            `UPDATE ${tabelAkun.tabel}
             SET ${tabelAkun.kolomPassword} = ?,
                 reset_token = NULL,
                 reset_token_expiry = NULL
             WHERE ${tabelAkun.kolomId} = ?`,
            [passwordHash, akun.id]
        );

        return res.json({
            message: "Kata sandi berhasil diperbarui. Silakan login kembali.",
        });

    } catch (error) {
        console.error("Gagal reset kata sandi:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server.",
        });
    }
});

/* ==================================================
   UPDATE PROFIL PENERIMA
================================================== */

app.put("/api/penerima/profil/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK tidak valid.",
            });
        }

        const {
            nama_lengkap,
            tempat_lahir,
            tanggal_lahir,
            jenis_kelamin,
            email,
            no_hp,
            provinsi,
            kota,
            kecamatan,
            kelurahan,
            alamat_lengkap,
            status_pernikahan,
            jumlah_tanggungan,
            pekerjaan,
        } = req.body;

        // Validasi data wajib
        if (
            !nama_lengkap?.trim() ||
            !tempat_lahir?.trim() ||
            !tanggal_lahir ||
            !["Laki-laki", "Perempuan"].includes(jenis_kelamin) ||
            !no_hp?.trim()
        ) {
            return res.status(400).json({
                message: "Data profil wajib belum lengkap.",
            });
        }

        // Validasi tanggal lahir
        const tanggalLahir = String(tanggal_lahir || "").trim();

        if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalLahir)) {
            return res.status(400).json({
                message: "Format tanggal lahir harus YYYY-MM-DD.",
            });
        }

        const [tahun, bulan, hari] = tanggalLahir.split("-").map(Number);

        const tanggal = new Date(tahun, bulan - 1, hari);
        const sekarang = new Date();

        // Pastikan tanggal benar-benar valid
        if (
            tanggal.getFullYear() !== tahun ||
            tanggal.getMonth() !== bulan - 1 ||
            tanggal.getDate() !== hari ||
            tanggal > sekarang
        ) {
            return res.status(400).json({
                message: "Tanggal lahir tidak valid.",
            });
        }

        // Hitung ulang usia
        let usia =
            sekarang.getFullYear() - tanggal.getFullYear();

        if (
            sekarang.getMonth() < tanggal.getMonth() ||
            (
                sekarang.getMonth() === tanggal.getMonth() &&
                sekarang.getDate() < tanggal.getDate()
            )
        ) {
            usia--;
        }

        // Validasi jumlah tanggungan
        const tanggungan = Number(jumlah_tanggungan ?? 0);

        if (
            !Number.isInteger(tanggungan) ||
            tanggungan < 0
        ) {
            return res.status(400).json({
                message: "Jumlah tanggungan tidak valid.",
            });
        }

        const nama = nama_lengkap.trim();
        const tempat = tempat_lahir.trim();
        const noHp = no_hp.trim();
        const emailValue = email?.trim()
            ? email.trim().toLowerCase()
            : null;

        // Pastikan penerima tersedia
        const [rows] = await db.execute(
            `SELECT nik FROM penerima WHERE nik = ? LIMIT 1`,
            [nik]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan.",
            });
        }

        // Perbarui hanya kolom profil yang diizinkan
        await db.execute(
            `UPDATE penerima SET
                nama_lengkap = ?,
                tempat_lahir = ?,
                tanggal_lahir = ?,
                usia = ?,
                jenis_kelamin = ?,
                email = ?,
                no_hp = ?,
                provinsi = ?,
                kota = ?,
                kecamatan = ?,
                kelurahan = ?,
                alamat_lengkap = ?,
                status_pernikahan = ?,
                jumlah_tanggungan = ?,
                pekerjaan = ?
             WHERE nik = ?`,
            [
                nama,
                tempat,
                tanggal_lahir,
                usia,
                jenis_kelamin,
                emailValue,
                noHp,
                provinsi?.trim() || null,
                kota?.trim() || null,
                kecamatan?.trim() || null,
                kelurahan?.trim() || null,
                alamat_lengkap?.trim() || null,
                status_pernikahan?.trim() || null,
                tanggungan,
                pekerjaan?.trim() || null,
                nik,
            ]
        );

        // Ambil profil terbaru setelah berhasil disimpan
        const [profil] = await db.execute(
            `SELECT
                nik,
                nama_lengkap,
                tempat_lahir,
                tanggal_lahir,
                usia,
                jenis_kelamin,
                email,
                no_hp,
                provinsi,
                kota,
                kecamatan,
                kelurahan,
                alamat_lengkap,
                status_pernikahan,
                jumlah_tanggungan,
                pekerjaan
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        return res.status(200).json({
            message: "Profil berhasil diperbarui.",
            penerima: profil[0],
        });
    } catch (error) {
        console.error("Gagal memperbarui profil:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email atau data unik lainnya sudah digunakan.",
            });
        }

        return res.status(500).json({
            message: "Gagal memperbarui profil.",
        });
    }
});


// ==================================================
// MEMBUAT SIGNED UPLOAD URL RAPIDFILE - PENERIMA
// ==================================================

app.post("/api/penerima/create-upload/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();
        const { name, size, type } = req.body;

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK penerima tidak valid."
            });
        }

        if (!name || !Number.isInteger(size) || size <= 0 || size > 5 * 1024 * 1024) {
            return res.status(400).json({
                message: "Ukuran foto maksimal 5 MB."
            });
        }

        if (!["image/jpeg", "image/png"].includes(type)) {
            return res.status(400).json({
                message: "Format foto harus JPG atau PNG."
            });
        }

        if (!process.env.RAPIDFILE_SECRET_KEY) {
            return res.status(500).json({
                message: "Konfigurasi Rapidfile belum tersedia."
            });
        }

        const [penerima] = await db.execute(
            "SELECT nik FROM penerima WHERE nik = ? LIMIT 1",
            [nik]
        );

        if (penerima.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan."
            });
        }

        const rapidResponse = await fetch(
            "https://api.rapidfile.cc/v1/uploads",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${process.env.RAPIDFILE_SECRET_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: `foto-penerima-${nik}-${Date.now()}.jpg`,
                    size,
                    type,
                    acl: "public",
                    metadata: {
                        nik,
                        jenis: "foto_profil_penerima"
                    }
                })
            }
        );

        const hasil = await rapidResponse.json();

        if (!rapidResponse.ok || !hasil.upload?.url) {
            console.error("Rapidfile create upload error:", hasil);

            return res.status(rapidResponse.status || 500).json({
                message: hasil.error || "Gagal membuat URL upload Rapidfile."
            });
        }

        return res.status(200).json({
            message: "URL upload berhasil dibuat.",
            upload: hasil.upload
        });

    } catch (error) {
        console.error("Gagal membuat upload Rapidfile:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan saat menyiapkan upload foto."
        });
    }
});


// ==================================================
// SIMPAN URL FOTO RAPIDFILE KE DATABASE PENERIMA
// ==================================================

app.post("/api/penerima/save-foto/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();
        const { foto_profil } = req.body;

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK penerima tidak valid."
            });
        }

        let urlFoto;

        try {
            urlFoto = new URL(foto_profil);
        } catch {
            return res.status(400).json({
                message: "URL foto tidak valid."
            });
        }

        if (
            urlFoto.protocol !== "https:" ||
            urlFoto.hostname !== "cdn.rapidfile.cc"
        ) {
            return res.status(400).json({
                message: "URL foto bukan berasal dari CDN Rapidfile."
            });
        }

        const [penerima] = await db.execute(
            "SELECT nik FROM penerima WHERE nik = ? LIMIT 1",
            [nik]
        );

        if (penerima.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan."
            });
        }

        await db.execute(
            `UPDATE penerima
             SET foto_profil = ?
             WHERE nik = ?`,
            [urlFoto.toString(), nik]
        );

        return res.status(200).json({
            message: "Foto profil berhasil disimpan.",
            foto_profil: urlFoto.toString()
        });

    } catch (error) {
        console.error("Gagal menyimpan URL foto penerima:", error);

        return res.status(500).json({
            message: "Gagal menyimpan foto profil."
        });
    }
});

/* ==================================================
   DASHBOARD PENERIMA
================================================== */

app.get("/api/penerima/dashboard/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK tidak valid.",
            });
        }

        // Ambil data penerima
        const [penerimaRows] = await db.execute(
            `SELECT
               nik,
              nomor_pengajuan,
              nama_lengkap,
              tempat_lahir,
              tanggal_lahir,
              usia,
              jenis_kelamin,
              email,
              no_hp,
              provinsi,
              kota,
              kecamatan,
              kelurahan,
              alamat_lengkap,
              status_pernikahan,
              jumlah_tanggungan,
              pekerjaan,
              foto_profil,
              status_akun,
              status_pengajuan,
              created_at,
              golongan_mustahik
              FROM penerima
              WHERE nik = ?
              LIMIT 1`,
             [nik]
        );

        if (penerimaRows.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan.",
            });
        }

        const penerima = penerimaRows[0];

        // Hitung total bantuan yang sudah disalurkan
        const [totalRows] = await db.execute(
            `SELECT
                COALESCE(SUM(nominal_bantuan), 0)
                    AS total_bantuan,
                COUNT(*) AS jumlah_bantuan
             FROM distribusi_dana
             WHERE nik_penerima = ?`,
            [nik]
        );

        // Ambil bantuan terakhir
        const [terakhirRows] = await db.execute(
            `SELECT
                id_distribusi,
                nominal_bantuan,
                keterangan_bantuan,
                tanggal_penyaluran
             FROM distribusi_dana
             WHERE nik_penerima = ?
             ORDER BY tanggal_penyaluran DESC,
                      id_distribusi DESC
             LIMIT 1`,
            [nik]
        );

        // Ambil riwayat bantuan
        const [riwayatRows] = await db.execute(
            `SELECT
                id_distribusi,
                nominal_bantuan,
                keterangan_bantuan,
                tanggal_penyaluran
             FROM distribusi_dana
             WHERE nik_penerima = ?
             ORDER BY tanggal_penyaluran DESC,
                      id_distribusi DESC`,
            [nik]
        );

        return res.status(200).json({
            message: "Data dashboard berhasil diambil.",
            penerima,
            statistik: {
                total_bantuan: Number(
                    totalRows[0].total_bantuan
                ),
                jumlah_bantuan: Number(
                    totalRows[0].jumlah_bantuan
                ),
            },
            bantuan_terakhir: terakhirRows[0] || null,
            riwayat_bantuan: riwayatRows,
        });
    } catch (error) {
        console.error(
            "Gagal mengambil dashboard penerima:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil data dashboard.",
        });
    }
});

// ===============================
// GET DATA ADMIN
// ===============================
app.get("/api/admin", async (req, res) => {
  try {
    const [admins] = await db.execute(`
      SELECT
        id_admin,
        nama_lengkap,
        alamat_lengkap,
        email,
        no_hp,
        created_at
      FROM admin
      ORDER BY created_at DESC
    `);

    return res.status(200).json({
      message: "Data admin berhasil diambil.",
      total: admins.length,
      admins,
    });
  } catch (error) {
    console.error("Gagal mengambil data admin:", error);

    return res.status(500).json({
      message: "Gagal mengambil data admin.",
    });
  }
});


 // ==================================================
 // API SCREENING KUESIONER
 // ==================================================

 // GET: Mengambil pertanyaan screening yang tersedia
 app.get("/api/screening", async (req, res) => {
     try {
         const [rows] = await db.execute(
             `SELECT
                 id_screening,
                 kode_screening,
                 pertanyaan,
                 opsi_kondisi,
                 wajib_diisi,
                 urutan
              FROM screening_kuesioner
              ORDER BY urutan ASC, id_screening ASC`
         );

         const data = rows.map((item) => {
             let opsi = item.opsi_kondisi;

             if (typeof opsi === "string") {
                 try {
                     opsi = JSON.parse(opsi);
                 } catch {
                     opsi = [];
                 }
             }

             return {
                 ...item,
                 opsi_kondisi: Array.isArray(opsi) ? opsi : [],
                 wajib_diisi: Boolean(item.wajib_diisi),
             };
         });

         return res.status(200).json({
             message: "Pertanyaan screening berhasil diambil.",
             total: data.length,
             data,
         });

     } catch (error) {
         console.error(
             "Gagal mengambil pertanyaan screening:",
             error.message
         );

         return res.status(500).json({
             message: "Gagal mengambil pertanyaan screening.",
         });
     }
 });




/* ==================================================
   SIMPAN JAWABAN SCREENING
   Calon penerima hanya boleh memilih SATU kondisi.
================================================== */

app.post("/api/jawaban-screening", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const {
            nik_penerima,
            id_screening,
            kode_kondisi,
        } = req.body;

        const nik = String(nik_penerima || "").trim();
        const idScreening = Number(id_screening);

        // ==================================================
        // 1. VALIDASI NIK
        // ==================================================

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK penerima harus terdiri dari 16 digit.",
            });
        }

        // ==================================================
        // 2. VALIDASI ID SCREENING
        // ==================================================

        if (
            !Number.isInteger(idScreening) ||
            idScreening <= 0
        ) {
            return res.status(400).json({
                message: "ID screening tidak valid.",
            });
        }

        // ==================================================
        // 3. VALIDASI PILIHAN SCREENING
        // Hanya boleh memilih satu kondisi.
        // ==================================================

        if (
            !Array.isArray(kode_kondisi) ||
            kode_kondisi.length !== 1 ||
            typeof kode_kondisi[0] !== "string" ||
            !kode_kondisi[0].trim()
        ) {
            return res.status(400).json({
                message:
                    "Calon penerima hanya boleh memilih satu kondisi screening.",
            });
        }

        const kodeKondisi = kode_kondisi[0].trim();

        // ==================================================
        // 4. KONEKSI DATABASE
        // ==================================================

        connection = await db.getConnection();

        // ==================================================
        // 5. PASTIKAN PENERIMA TERDAFTAR
        // Tidak menggunakan kolom jenis_data.
        // ==================================================

        const [penerima] = await connection.execute(
            `SELECT nik
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        if (penerima.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan.",
            });
        }

        // ==================================================
        // 6. AMBIL DATA SCREENING
        // ==================================================

        const [screeningRows] = await connection.execute(
            `SELECT
                id_screening,
                kode_screening,
                opsi_kondisi
             FROM screening_kuesioner
             WHERE id_screening = ?
             LIMIT 1`,
            [idScreening]
        );

        if (screeningRows.length === 0) {
            return res.status(404).json({
                message: "Pertanyaan screening tidak ditemukan.",
            });
        }

        // ==================================================
        // 7. PARSE PILIHAN KONDISI
        // ==================================================

        let opsiKondisi = screeningRows[0].opsi_kondisi;

        if (typeof opsiKondisi === "string") {
            try {
                opsiKondisi = JSON.parse(opsiKondisi);
            } catch {
                return res.status(500).json({
                    message:
                        "Format pilihan screening pada database tidak valid.",
                });
            }
        }

        if (!Array.isArray(opsiKondisi)) {
            return res.status(500).json({
                message:
                    "Data pilihan kondisi screening tidak valid.",
            });
        }

        // ==================================================
        // 8. VALIDASI KODE KONDISI
        // ==================================================

        const pilihanValid = opsiKondisi.some(
            (item) =>
                String(item.kode || "").trim() === kodeKondisi
        );

        if (!pilihanValid) {
            return res.status(400).json({
                message:
                    "Pilihan kondisi tidak tersedia pada screening.",
            });
        }

        // ==================================================
        // 9. MULAI TRANSAKSI DATABASE
        // ==================================================

        await connection.beginTransaction();
        transactionStarted = true;

        // Hapus jawaban lama untuk NIK dan screening yang sama.
        await connection.execute(
            `DELETE FROM jawaban_screening
             WHERE nik_penerima = ?
               AND id_screening = ?`,
            [nik, idScreening]
        );

        // ==================================================
        // 10. SIMPAN SATU JAWABAN SCREENING
        // ==================================================

        await connection.execute(
            `INSERT INTO jawaban_screening (
                nik_penerima,
                id_screening,
                kode_kondisi
            ) VALUES (?, ?, ?)`,
            [nik, idScreening, kodeKondisi]
        );

        // ==================================================
        // 11. COMMIT TRANSAKSI
        // ==================================================

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            message: "Jawaban screening berhasil disimpan.",
            jumlah_jawaban: 1,
            data: {
                nik_penerima: nik,
                id_screening: idScreening,
                kode_kondisi: kodeKondisi,
            },
        });

    } catch (error) {

        // ==================================================
        // 12. ROLLBACK JIKA TERJADI ERROR
        // ==================================================

        if (connection && transactionStarted) {
            await connection.rollback().catch(() => {});
        }

        console.error(
            "Gagal menyimpan jawaban screening:",
            error
        );

        return res.status(500).json({
            message: "Gagal menyimpan jawaban screening.",
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});




/* ==================================================
   PROSES EVALUASI SISTEM PAKAR
   Metode: Forward Chaining
================================================== */

app.post("/api/evaluasi-pakar/:nik", async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const nik = String(req.params.nik || "").trim();

        // 1. Validasi NIK
        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK penerima tidak valid."
            });
        }

        connection = await db.getConnection();

        // 2. Pastikan penerima tersedia
        const [penerimaRows] = await connection.execute(
            `SELECT nik, nama_lengkap
             FROM penerima
             WHERE nik = ?
             LIMIT 1`,
            [nik]
        );

        if (penerimaRows.length === 0) {
            return res.status(404).json({
                message: "Data penerima tidak ditemukan."
            });
        }

        // 3. Ambil screening terakhir
        const [screeningRows] = await connection.execute(
            `SELECT id_screening, kode_kondisi
             FROM jawaban_screening
             WHERE nik_penerima = ?
             ORDER BY id_jawaban_screening DESC
             LIMIT 1`,
            [nik]
        );

        if (screeningRows.length === 0) {
            return res.status(400).json({
                message: "Jawaban screening belum tersedia."
            });
        }

        const kodeKondisi = String(
            screeningRows[0].kode_kondisi || ""
        ).trim();

        // 4. Pemetaan screening ke asnaf
        const daftarAsnaf = {
            "S1-A": {
                id_asnaf: 1,
                nama_asnaf: "Fakir",
                id_kriteria: 1
            },
            "S1-B": {
                id_asnaf: 2,
                nama_asnaf: "Miskin",
                id_kriteria: 2
            },
            "S1-C": {
                id_asnaf: 3,
                nama_asnaf: "Amil",
                id_kriteria: 3
            },
            "S1-D": {
                id_asnaf: 4,
                nama_asnaf: "Mualaf",
                id_kriteria: 4
            },
            "S1-E": {
                id_asnaf: 5,
                nama_asnaf: "Gharim",
                id_kriteria: 5
            },
            "S1-F": {
                id_asnaf: 6,
                nama_asnaf: "Ibnu Sabil",
                id_kriteria: 6
            },
            "S1-G": {
                id_asnaf: 7,
                nama_asnaf: "Riqab",
                id_kriteria: 7
            },
            "S1-H": {
                id_asnaf: 8,
                nama_asnaf: "Fisabilillah",
                id_kriteria: 8
            }
        };

        const hasilAsnaf = daftarAsnaf[kodeKondisi];

        if (!hasilAsnaf && kodeKondisi !== "S1-I") {
            return res.status(400).json({
                message: "Kode kondisi screening tidak dikenali."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        let statusEvaluasi = "Perlu Verifikasi";
        let catatan = "";
        let jumlahPertanyaan = 0;
        let jumlahTerjawab = 0;
        let aturanTerpenuhi = null;

        // 5. Jika pemohon memilih tidak ada kondisi asnaf
        if (kodeKondisi === "S1-I") {
            statusEvaluasi = "Tidak Ada Rekomendasi";

            catatan =
                "Pemohon memilih tidak ada kondisi yang sesuai " +
                "dengan delapan golongan asnaf pada screening awal. " +
                "Sistem tidak memberikan indikasi asnaf berdasarkan " +
                "screening tersebut. Admin tetap dapat melakukan pemeriksaan.";

        } else {

            // 6. Hitung kelengkapan pertanyaan wajib
            const [totalRows] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM pertanyaan_kuesioner
                 WHERE id_kriteria = ?
                   AND wajib_diisi = 1`,
                [hasilAsnaf.id_kriteria]
            );

            const [jawabanCountRows] = await connection.execute(
                `SELECT COUNT(DISTINCT j.id_pertanyaan) AS terjawab
                 FROM jawaban_kuesioner j
                 INNER JOIN pertanyaan_kuesioner p
                    ON p.id_pertanyaan = j.id_pertanyaan
                 WHERE j.nik_penerima = ?
                   AND p.id_kriteria = ?
                   AND p.wajib_diisi = 1`,
                [nik, hasilAsnaf.id_kriteria]
            );

            jumlahPertanyaan = Number(totalRows[0].total);
            jumlahTerjawab = Number(
                jawabanCountRows[0].terjawab
            );

            // 7. Ambil seluruh jawaban kuesioner pemohon
            const [jawabanRows] = await connection.execute(
                `SELECT id_pertanyaan, nilai_jawaban
                 FROM jawaban_kuesioner
                 WHERE nik_penerima = ?`,
                [nik]
            );

            const jawabanMap = new Map();

            jawabanRows.forEach((row) => {
                jawabanMap.set(
                    Number(row.id_pertanyaan),
                    row.nilai_jawaban
                );
            });

            // 8. Fungsi normalisasi nilai jawaban
            const normalisasiNilai = (nilai) => {
                if (nilai === null || nilai === undefined) {
                    return null;
                }

                if (typeof nilai !== "string") {
                    return nilai;
                }

                const teks = nilai.trim();

                try {
                    // Mendukung jawaban checkbox berbentuk JSON
                    if (
                        teks.startsWith("[") ||
                        teks.startsWith("{") ||
                        teks.startsWith('"')
                    ) {
                        return JSON.parse(teks);
                    }
                } catch (error) {
                    // Jika bukan JSON, gunakan teks aslinya
                }

                return teks;
            };

            // 9. Ambil aturan substantif yang aktif
            const [aturanRows] = await connection.execute(
                `SELECT
                    id_aturan,
                    kode_aturan,
                    nama_aturan,
                    operator_kondisi
                 FROM aturan_pakar
                 WHERE id_asnaf = ?
                   AND kode_aturan LIKE 'R-PAK-%'
                   AND aktif = 1
                 ORDER BY id_aturan ASC`,
                [hasilAsnaf.id_asnaf]
            );

            // 10. Periksa setiap aturan IF-THEN
            for (const aturan of aturanRows) {

                const [detailRows] = await connection.execute(
                    `SELECT
                        sumber_kondisi,
                        id_pertanyaan,
                        kode_kondisi,
                        operator,
                        nilai_kondisi
                     FROM detail_aturan_pakar
                     WHERE id_aturan = ?
                     ORDER BY id_detail ASC`,
                    [aturan.id_aturan]
                );

                if (detailRows.length === 0) {
                    continue;
                }

                const hasilKondisi = [];

                for (const detail of detailRows) {
                    let terpenuhi = false;

                    // Kondisi dari screening
                    if (detail.sumber_kondisi === "SCREENING") {
                        const nilaiScreening = String(
                            detail.nilai_kondisi || ""
                        ).trim();

                        if (detail.operator === "=") {
                            terpenuhi =
                                kodeKondisi === nilaiScreening;
                        }
                    }

                    // Kondisi dari jawaban kuesioner
                    if (detail.sumber_kondisi === "PERTANYAAN") {
                        const idPertanyaan = Number(
                            detail.id_pertanyaan
                        );

                        const jawabanMentah =
                            jawabanMap.get(idPertanyaan);

                        const jawaban = normalisasiNilai(
                            jawabanMentah
                        );

                        const nilaiAturan = String(
                            detail.nilai_kondisi || ""
                        ).trim();

                        // Operator sama dengan
                        if (detail.operator === "=") {
                            terpenuhi =
                                String(jawaban ?? "").trim() ===
                                nilaiAturan;
                        }

                        // Operator jawaban wajib terisi
                        else if (detail.operator === "NOT_EMPTY") {
                            if (Array.isArray(jawaban)) {
                                terpenuhi = jawaban.length > 0;
                            } else if (typeof jawaban === "string") {
                                terpenuhi =
                                    jawaban.trim().length > 0;
                            } else if (
                                jawaban !== null &&
                                jawaban !== undefined
                            ) {
                                terpenuhi = true;
                            }
                        }

                        // Operator minimal satu pilihan checkbox
                        else if (
                            detail.operator === "ARRAY_NOT_EMPTY"
                        ) {
                            let daftarPilihan = jawaban;

                            if (typeof daftarPilihan === "string") {
                                daftarPilihan = daftarPilihan
                                    .split(",")
                                    .map((item) => item.trim())
                                    .filter(Boolean);
                            }

                            terpenuhi =
                                Array.isArray(daftarPilihan) &&
                                daftarPilihan.length > 0;
                        }
                    }

                    hasilKondisi.push(terpenuhi);
                }

                // 11. Terapkan operator AND atau OR
                let aturanCocok = false;

                if (aturan.operator_kondisi === "AND") {
                    aturanCocok =
                        hasilKondisi.length > 0 &&
                        hasilKondisi.every(Boolean);
                } else if (aturan.operator_kondisi === "OR") {
                    aturanCocok =
                        hasilKondisi.some(Boolean);
                }

                if (aturanCocok) {
                    aturanTerpenuhi = aturan;
                    break;
                }
            }

            // 12. Buat catatan hasil evaluasi
            if (aturanTerpenuhi) {
                catatan =
                    `Hasil evaluasi sistem pakar menunjukkan ` +
                    `bahwa kondisi pemohon memenuhi aturan ` +
                    `${aturanTerpenuhi.kode_aturan} ` +
                    `(${aturanTerpenuhi.nama_aturan}). ` +
                    `Sistem memberikan indikasi golongan ` +
                    `${hasilAsnaf.nama_asnaf}. ` +
                    `Jawaban dan bukti pendukung tetap harus ` +
                    `diperiksa serta diverifikasi oleh admin.`;
            } else {
                catatan =
                    `Screening awal menunjukkan indikasi ` +
                    `${hasilAsnaf.nama_asnaf}, tetapi belum ada ` +
                    `aturan IF-THEN aktif yang seluruh kondisinya ` +
                    `terpenuhi berdasarkan jawaban kuesioner. ` +
                    `Hasil belum dapat memberikan rekomendasi ` +
                    `berdasarkan aturan sistem pakar. ` +
                    `Admin perlu memeriksa jawaban pemohon.`;
            }

            catatan +=
                ` Kelengkapan jawaban wajib: ${jumlahTerjawab} ` +
                `dari ${jumlahPertanyaan} pertanyaan.`;
        }

        // 13. Cari evaluasi terakhir
        const [evaluasiLama] = await connection.execute(
            `SELECT id_evaluasi
             FROM evaluasi_pakar
             WHERE nik_penerima = ?
             ORDER BY id_evaluasi DESC
             LIMIT 1`,
            [nik]
        );

        let idEvaluasi;

        if (evaluasiLama.length > 0) {
            idEvaluasi = evaluasiLama[0].id_evaluasi;

            await connection.execute(
                `UPDATE evaluasi_pakar
                 SET
                    tanggal_evaluasi = CURRENT_TIMESTAMP,
                    status_evaluasi = ?,
                    catatan = ?
                 WHERE id_evaluasi = ?`,
                [
                    statusEvaluasi,
                    catatan,
                    idEvaluasi
                ]
            );

            await connection.execute(
                `DELETE FROM detail_hasil_pakar
                 WHERE id_evaluasi = ?`,
                [idEvaluasi]
            );

        } else {
            const [insertEvaluasi] = await connection.execute(
                `INSERT INTO evaluasi_pakar (
                    nik_penerima,
                    status_evaluasi,
                    catatan
                ) VALUES (?, ?, ?)`,
                [
                    nik,
                    statusEvaluasi,
                    catatan
                ]
            );

            idEvaluasi = insertEvaluasi.insertId;
        }

        // 14. Simpan hasil hanya jika aturan substantif terpenuhi
        if (aturanTerpenuhi && hasilAsnaf) {
            await connection.execute(
                `INSERT INTO detail_hasil_pakar (
                    id_evaluasi,
                    id_asnaf,
                    id_aturan,
                    skor,
                    alasan
                ) VALUES (?, ?, ?, ?, ?)`,
                [
                    idEvaluasi,
                    hasilAsnaf.id_asnaf,
                    aturanTerpenuhi.id_aturan,
                    0,
                    catatan
                ]
            );
        }

        // 15. Selesaikan transaksi
        await connection.commit();
        transactionStarted = false;

        return res.status(200).json({
            message: "Evaluasi sistem pakar berhasil diproses.",
            evaluasi: {
                id_evaluasi: idEvaluasi,
                nik_penerima: nik,
                status_evaluasi: statusEvaluasi,
                kode_kondisi: kodeKondisi,
                nama_asnaf: aturanTerpenuhi
                    ? hasilAsnaf.nama_asnaf
                    : null,
                kode_aturan: aturanTerpenuhi
                    ? aturanTerpenuhi.kode_aturan
                    : null,
                aturan_terpenuhi: Boolean(aturanTerpenuhi),
                jumlah_pertanyaan: jumlahPertanyaan,
                jumlah_terjawab: jumlahTerjawab,
                catatan
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback().catch(() => {});
        }

        console.error(
            "Gagal menjalankan evaluasi sistem pakar:",
            error
        );

        return res.status(500).json({
            message: "Gagal menjalankan evaluasi sistem pakar.",
            error: error.message
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// ==================================================
// AMBIL JAWABAN SCREENING BERDASARKAN NIK
// ==================================================

app.get("/api/jawaban-screening/:nik", async (req, res) => {
    try {
        const nik = String(req.params.nik || "").trim();

        // Validasi NIK
        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                message: "NIK harus terdiri dari 16 digit.",
            });
        }

        // Ambil jawaban screening beserta pertanyaannya
        const [rows] = await db.execute(
            `SELECT
                js.id_jawaban_screening,
                js.nik_penerima,
                js.id_screening,
                sk.kode_screening,
                sk.pertanyaan,
                js.kode_kondisi,
                js.created_at
             FROM jawaban_screening js
             JOIN screening_kuesioner sk
                ON js.id_screening = sk.id_screening
             WHERE js.nik_penerima = ?
             ORDER BY js.id_jawaban_screening ASC`,
            [nik]
        );

        return res.status(200).json({
            message: rows.length > 0
                ? "Jawaban screening berhasil diambil."
                : "Penerima belum memiliki jawaban screening.",
            total: rows.length,
            data: rows,
        });

    } catch (error) {
        console.error(
            "Gagal mengambil jawaban screening:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil jawaban screening.",
        });
    }
});

// ==================================================
// API KRITERIA PAKAR
// ==================================================

const LABEL_ASNAF_KRITERIA = {
    fakir: "Fakir",
    miskin: "Miskin",
    amil: "Amil",
    mualaf: "Mualaf",
    muallaf: "Mualaf",
    gharim: "Gharim",
    "ibnu-sabil": "Ibnu Sabil",
    riqab: "Riqab",
    fisabilillah: "Fisabilillah",
};

// GET: Mengambil seluruh data kriteria atau berdasarkan asnaf
app.get("/api/admin/kriteria", async (req, res) => {
    try {
        const asnaf = String(req.query.asnaf || "")
            .trim()
            .toLowerCase();

        let sql = `
            SELECT
                id_kriteria,
                nama_kriteria,
                bobot_kriteria
            FROM kriteria_pakar
        `;

        const values = [];

        // Jika parameter asnaf dikirim, filter berdasarkan nama asnaf
        if (asnaf) {
            const namaAsnaf = LABEL_ASNAF_KRITERIA[asnaf];

            if (!namaAsnaf) {
                return res.status(400).json({
                    message: "Golongan asnaf tidak valid.",
                });
            }

            sql += ` WHERE LOWER(nama_kriteria) = LOWER(?)`;
            values.push(namaAsnaf);
        }

        sql += ` ORDER BY id_kriteria ASC`;

        const [rows] = await db.execute(sql, values);

        return res.status(200).json({
            total: rows.length,
            data: rows,
        });

    } catch (error) {
        console.error(
            "Gagal mengambil data kriteria:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil data kriteria.",
        });
    }
});

// ==================================================
// AMBIL SEMUA PERTANYAAN BERDASARKAN URUTAN KRITERIA
// ==================================================

app.get("/api/admin/pertanyaan/semua", async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                p.id_pertanyaan,
                p.id_kriteria,
                k.nama_kriteria,
                p.pertanyaan,
                p.tipe_jawaban,
                p.opsi_jawaban,
                p.wajib_diisi,
                p.tampilkan_upload_jika_ya,
                p.upload_wajib,
                p.label_upload,
                p.urutan
            FROM pertanyaan_kuesioner p
            INNER JOIN kriteria_pakar k
                ON p.id_kriteria = k.id_kriteria
            ORDER BY
                k.id_kriteria ASC,
                p.urutan ASC,
                p.id_pertanyaan ASC
        `);

        const data = rows.map((item) => {
            let opsi = item.opsi_jawaban;

            if (typeof opsi === "string") {
                try {
                    opsi = JSON.parse(opsi);
                } catch {
                    opsi = [];
                }
            }

            return {
                ...item,
                opsi_jawaban: Array.isArray(opsi) ? opsi : [],
                wajib_diisi: Boolean(item.wajib_diisi),
                tampilkan_upload_jika_ya: Boolean(
                    item.tampilkan_upload_jika_ya
                ),
                upload_wajib: Boolean(item.upload_wajib),
            };
        });

        return res.status(200).json({
            total: data.length,
            data,
        });

    } catch (error) {
        console.error(
            "Gagal mengambil semua pertanyaan:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil semua pertanyaan.",
        });
    }
});

// ==================================================
// 19. AMBIL PERTANYAAN BERDASARKAN ID KRITERIA
// ==================================================

app.get(
    "/api/admin/pertanyaan",
    async (req, res) => {
        try {
            const idKriteria = Number(
                req.query.id_kriteria
            );

            // Validasi ID kriteria
            if (
                !Number.isInteger(idKriteria) ||
                idKriteria <= 0
            ) {
                return res.status(400).json({
                    message:
                        "ID kriteria tidak valid.",
                });
            }

            // Ambil pertanyaan berdasarkan ID kriteria
            const [rows] = await db.execute(
                `SELECT
                    id_pertanyaan,
                    id_kriteria,
                    pertanyaan,
                    tipe_jawaban,
                    opsi_jawaban,
                    wajib_diisi,
                    tampilkan_upload_jika_ya,
                    upload_wajib,
                    label_upload,
                    urutan
                 FROM pertanyaan_kuesioner
                 WHERE id_kriteria = ?
                ORDER BY urutan ASC, id_pertanyaan ASC`,
                [idKriteria]
            );

            // Normalisasi data dari database
            const data = rows.map((item) => {
                let opsiJawaban = item.opsi_jawaban;

                if (typeof opsiJawaban === "string") {
                    try {
                        opsiJawaban = JSON.parse(
                            opsiJawaban
                        );
                    } catch {
                        opsiJawaban = [];
                    }
                }

                if (!Array.isArray(opsiJawaban)) {
                    opsiJawaban = [];
                }

                return {
                    ...item,

                    opsi_jawaban: opsiJawaban,

                    wajib_diisi: Boolean(
                        item.wajib_diisi
                    ),

                    tampilkan_upload_jika_ya: Boolean(
                        item.tampilkan_upload_jika_ya
                    ),

                    upload_wajib: Boolean(
                        item.upload_wajib
                    ),
                };
            });

            // Kirim respons ke frontend
            return res.status(200).json({
                total: data.length,
                data,
            });

        } catch (error) {
            console.error(
                "Gagal mengambil pertanyaan:",
                error.message
            );

            return res.status(500).json({
                message:
                    "Gagal mengambil pertanyaan.",
            });
        }
    }
);


// ==================================================
// 20. TAMBAH PERTANYAAN
// ==================================================

app.post(
    "/api/admin/pertanyaan",
    async (req, res) => {
        try {
            const {
                id_kriteria,
                pertanyaan,
                tipe_jawaban = "singkat",
                opsi_jawaban = null,
                wajib_diisi = true,
                tampilkan_upload_jika_ya = false,
                upload_wajib = false,
                label_upload = "Unggah bukti pendukung",
                urutan = 1,
            } = req.body;

            const idKriteria = Number(id_kriteria);

            const teksPertanyaan = String(
                pertanyaan || ""
            ).trim();

            const tipeDiizinkan = [
                "singkat",
                "paragraf",
                "pilihan",
                "checkbox",
                "dropdown",
                "tanggal",
                "waktu",
                "file",
                "skala",
            ];

            if (
                !Number.isInteger(idKriteria) ||
                idKriteria <= 0 ||
                !teksPertanyaan
            ) {
                return res.status(400).json({
                    message:
                        "Kriteria dan teks pertanyaan wajib diisi.",
                });
            }

            if (
                !tipeDiizinkan.includes(tipe_jawaban)
            ) {
                return res.status(400).json({
                    message:
                        "Tipe jawaban tidak valid.",
                });
            }

            if (
                ["pilihan", "checkbox", "dropdown"].includes(
                    tipe_jawaban
                ) &&
                (
                    !Array.isArray(opsi_jawaban) ||
                    opsi_jawaban.filter(
                        (opsi) =>
                            String(opsi).trim() !== ""
                    ).length < 2
                )
            ) {
                return res.status(400).json({
                    message:
                        "Tipe pilihan harus memiliki minimal dua opsi.",
                });
            }

            const [kriteria] = await db.execute(
                `SELECT id_kriteria
                 FROM kriteria_pakar
                 WHERE id_kriteria = ?`,
                [idKriteria]
            );

            if (kriteria.length === 0) {
                return res.status(404).json({
                    message:
                        "Kriteria tidak ditemukan.",
                });
            }

            const [hasil] = await db.execute(
                `INSERT INTO pertanyaan_kuesioner (
                    id_kriteria,
                    pertanyaan,
                    tipe_jawaban,
                    opsi_jawaban,
                    wajib_diisi,
                    tampilkan_upload_jika_ya,
                    upload_wajib,
                    label_upload,
                    urutan
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    idKriteria,
                    teksPertanyaan,
                    tipe_jawaban,
                    opsi_jawaban == null
                        ? null
                        : JSON.stringify(opsi_jawaban),
                    wajib_diisi ? 1 : 0,
                    tampilkan_upload_jika_ya ? 1 : 0,
                    upload_wajib ? 1 : 0,
                    String(
                        label_upload ||
                        "Unggah bukti pendukung"
                    ),
                    Math.max(
                        1,
                        Number(urutan) || 1
                    ),
                ]
            );

            return res.status(201).json({
                message:
                    "Pertanyaan berhasil ditambahkan.",
                id_pertanyaan: hasil.insertId,
            });
        } catch (error) {
            console.error(
                "Gagal menambahkan pertanyaan:",
                error.message
            );

            return res.status(500).json({
                message:
                    "Gagal menambahkan pertanyaan.",
            });
        }
    }
);

// ==================================================
// 21. UBAH PERTANYAAN
// ==================================================

app.put(
    "/api/admin/pertanyaan/:id",
    async (req, res) => {
        try {
            const idPertanyaan = Number(
                req.params.id
            );

            const {
                id_kriteria,
                pertanyaan,
                tipe_jawaban = "singkat",
                opsi_jawaban = null,
                wajib_diisi = true,
                tampilkan_upload_jika_ya = false,
                upload_wajib = false,
                label_upload = "Unggah bukti pendukung",
                urutan = 1,
            } = req.body;

            const idKriteria = Number(id_kriteria);

            const teksPertanyaan = String(
                pertanyaan || ""
            ).trim();

            const tipeDiizinkan = [
                "singkat",
                "paragraf",
                "pilihan",
                "checkbox",
                "dropdown",
                "tanggal",
                "waktu",
                "file",
                "skala",
            ];

            if (
                !Number.isInteger(idPertanyaan) ||
                idPertanyaan <= 0 ||
                !Number.isInteger(idKriteria) ||
                idKriteria <= 0 ||
                !teksPertanyaan
            ) {
                return res.status(400).json({
                    message:
                        "ID, kriteria, dan pertanyaan wajib valid.",
                });
            }

            if (
                !tipeDiizinkan.includes(tipe_jawaban)
            ) {
                return res.status(400).json({
                    message:
                        "Tipe jawaban tidak valid.",
                });
            }

            if (
                ["pilihan", "checkbox", "dropdown"].includes(
                    tipe_jawaban
                ) &&
                (
                    !Array.isArray(opsi_jawaban) ||
                    opsi_jawaban.filter(
                        (opsi) =>
                            String(opsi).trim() !== ""
                    ).length < 2
                )
            ) {
                return res.status(400).json({
                    message:
                        "Tipe pilihan harus memiliki minimal dua opsi.",
                });
            }

            const [kriteria] = await db.execute(
                `SELECT id_kriteria
                 FROM kriteria_pakar
                 WHERE id_kriteria = ?`,
                [idKriteria]
            );

            if (kriteria.length === 0) {
                return res.status(404).json({
                    message:
                        "Kriteria tidak ditemukan.",
                });
            }

            const [hasil] = await db.execute(
                `UPDATE pertanyaan_kuesioner
                 SET
                    id_kriteria = ?,
                    pertanyaan = ?,
                    tipe_jawaban = ?,
                    opsi_jawaban = ?,
                    wajib_diisi = ?,
                    tampilkan_upload_jika_ya = ?,
                    upload_wajib = ?,
                    label_upload = ?,
                    urutan = ?
                 WHERE id_pertanyaan = ?`,
                [
                    idKriteria,
                    teksPertanyaan,
                    tipe_jawaban,
                    opsi_jawaban == null
                        ? null
                        : JSON.stringify(opsi_jawaban),
                    wajib_diisi ? 1 : 0,
                    tampilkan_upload_jika_ya ? 1 : 0,
                    upload_wajib ? 1 : 0,
                    String(
                        label_upload ||
                        "Unggah bukti pendukung"
                    ),
                    Math.max(
                        1,
                        Number(urutan) || 1
                    ),
                    idPertanyaan,
                ]
            );

            if (hasil.affectedRows === 0) {
                const [cek] = await db.execute(
                    `SELECT id_pertanyaan
                     FROM pertanyaan_kuesioner
                     WHERE id_pertanyaan = ?`,
                    [idPertanyaan]
                );

                if (cek.length === 0) {
                    return res.status(404).json({
                        message:
                            "Pertanyaan tidak ditemukan.",
                    });
                }
            }

            return res.json({
                message:
                    "Pertanyaan berhasil diperbarui.",
            });
        } catch (error) {
            console.error(
                "Gagal memperbarui pertanyaan:",
                error.message
            );

            return res.status(500).json({
                message:
                    "Gagal memperbarui pertanyaan.",
            });
        }
    }
);


 // ==================================================
// 22. HAPUS PERTANYAAN
// ==================================================

app.delete(
    "/api/admin/pertanyaan/:id",
    async (req, res) => {
        const idPertanyaan = Number(req.params.id);

        if (
            !Number.isInteger(idPertanyaan) ||
            idPertanyaan <= 0
        ) {
            return res.status(400).json({
                message: "ID pertanyaan tidak valid.",
            });
        }

        let connection;

        try {
            connection = await db.getConnection();

            await connection.beginTransaction();

            // Pastikan pertanyaan tersedia.
            const [pertanyaan] = await connection.execute(
                `SELECT id_pertanyaan
                 FROM pertanyaan_kuesioner
                 WHERE id_pertanyaan = ?
                 FOR UPDATE`,
                [idPertanyaan]
            );

            if (pertanyaan.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    message: "Pertanyaan tidak ditemukan.",
                });
            }

            // Periksa apakah pertanyaan sudah memiliki jawaban.
            const [jawaban] = await connection.execute(
                `SELECT id_jawaban
                 FROM jawaban_kuesioner
                 WHERE id_pertanyaan = ?
                 LIMIT 1`,
                [idPertanyaan]
            );

            const [dokumen] = await connection.execute(
                `SELECT id_bukti
                 FROM bukti_pendukung
                 WHERE id_pertanyaan = ?
                 LIMIT 1`,
                [idPertanyaan]
            );

            if (jawaban.length > 0 || dokumen.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    message:
                        "Pertanyaan tidak dapat dihapus karena sudah memiliki jawaban atau bukti pendukung.",
                });
            }

            const [hasil] = await connection.execute(
                `DELETE FROM pertanyaan_kuesioner
                 WHERE id_pertanyaan = ?`,
                [idPertanyaan]
            );

            if (hasil.affectedRows === 0) {
                await connection.rollback();

                return res.status(404).json({
                    message: "Pertanyaan tidak ditemukan.",
                });
            }

            await connection.commit();

            return res.status(200).json({
                message: "Pertanyaan berhasil dihapus.",
            });
        } catch (error) {
            if (connection) {
                await connection.rollback().catch(() => {});
            }

            console.error(
                "Gagal menghapus pertanyaan:",
                error.message
            );

            return res.status(500).json({
                message: "Gagal menghapus pertanyaan.",
            });
        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);


// ==================================================
// 23. DAFTAR TRANSAKSI ADMIN
// ==================================================

app.get(
    "/api/admin/transaksi",
    async (req, res) => {
        try {
            const [rows] = await db.execute(
                `SELECT
                    td.id_transaksi,
                    td.id_pemberi,
                    p.nama_lengkap AS nama_pemberi,
                    td.id_event,
                    td.jenis_dana,
                    td.nominal,
                    td.metode_pembayaran,
                    td.status_pembayaran,
                    td.tanggal_bayar
                 FROM transaksi_donasi td
                 LEFT JOIN pemberi p
                    ON td.id_pemberi = p.id_pemberi
                 ORDER BY
                    td.tanggal_bayar DESC,
                    td.id_transaksi DESC`
            );

            const [summaryRows] = await db.execute(
                `SELECT
                    COUNT(*) AS total_transaksi,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN status_pembayaran = 'Success'
                                THEN nominal
                                ELSE 0
                            END
                        ),
                        0
                    ) AS total_nominal_berhasil,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN status_pembayaran = 'Pending'
                                THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS total_menunggu,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN status_pembayaran = 'Success'
                                THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS total_berhasil,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN status_pembayaran = 'Failed'
                                THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS total_gagal,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN tanggal_bayar >=
                                    DATE_FORMAT(
                                        CURDATE(),
                                        '%Y-%m-01'
                                    )
                                AND tanggal_bayar <
                                    DATE_FORMAT(
                                        CURDATE() + INTERVAL 1 MONTH,
                                        '%Y-%m-01'
                                    )
                                THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS transaksi_bulan_ini

                 FROM transaksi_donasi`
            );

            return res.status(200).json({
                message:
                    "Data transaksi berhasil diambil.",
                total: rows.length,
                transaksi: rows,
                statistik: summaryRows[0],
            });
        } catch (error) {
            console.error(
                "Gagal mengambil data transaksi:",
                error.message
            );

            return res.status(500).json({
                message:
                    "Gagal mengambil data transaksi.",
            });
        }
    }
);



/* ================================================
   DAFTAR PENERIMA YANG SUDAH DIVERIFIKASI
================================================ */

app.get("/api/penerima", async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                nik,
                nama_lengkap,
                tempat_lahir,
                tanggal_lahir,
                usia,
                jenis_kelamin,
                email,
                no_hp,
                kecamatan,
                kelurahan,
                alamat_lengkap,
                foto_profil,
                status_akun,
                status_pengajuan,
                golongan_mustahik,
                tanggal_verifikasi,
                created_at
            FROM penerima
            WHERE status_pengajuan = 'Diterima'
            ORDER BY tanggal_verifikasi DESC, created_at DESC
        `);

        return res.status(200).json({
            message: "Daftar penerima terverifikasi berhasil diambil.",
            total: rows.length,
            penerima: rows,
        });
    } catch (error) {
        console.error(
            "Gagal mengambil daftar penerima:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil daftar penerima.",
        });
    }
});


// ================================================
// PENYALURAN DANA
// ================================================

// GET: Mengambil seluruh riwayat penyaluran dana
app.get("/api/admin/penyaluran", async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                d.id_distribusi,
                d.nik_penerima,
                p.nama_lengkap,
                p.golongan_mustahik,
                d.nominal_bantuan,
                d.keterangan_bantuan,
                d.tanggal_penyaluran,
                d.id_admin,
                a.nama_lengkap AS nama_admin
            FROM distribusi_dana d
            JOIN penerima p
                ON d.nik_penerima = p.nik
            JOIN admin a
                ON d.id_admin = a.id_admin
            ORDER BY
                d.tanggal_penyaluran DESC,
                d.id_distribusi DESC
        `);

        return res.status(200).json({
            message: "Riwayat penyaluran berhasil diambil.",
            total: rows.length,
            penyaluran: rows,
        });
    } catch (error) {
        console.error(
            "Gagal mengambil riwayat penyaluran:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil riwayat penyaluran dana.",
        });
    }
});


// POST: Menyimpan penyaluran dana
app.post("/api/admin/penyaluran", async (req, res) => {
    try {
        const {
            nik_penerima,
            nominal_bantuan,
            keterangan_bantuan,
            id_admin,
        } = req.body;

        const nominal = Number(nominal_bantuan);
        const adminId = Number(id_admin);

        if (
            !nik_penerima?.trim() ||
            !Number.isFinite(nominal) ||
            nominal <= 0 ||
            !Number.isInteger(adminId) ||
            adminId <= 0
        ) {
            return res.status(400).json({
                message: "Data penyaluran belum lengkap atau tidak valid.",
            });
        }

        // Pastikan penerima sudah diverifikasi
        const [penerima] = await db.execute(
            `SELECT nik
             FROM penerima
             WHERE nik = ?
               AND status_pengajuan = 'Diterima'
             LIMIT 1`,
            [nik_penerima.trim()]
        );

        if (penerima.length === 0) {
            return res.status(404).json({
                message: "Penerima tidak ditemukan atau belum diverifikasi.",
            });
        }

        // Pastikan admin terdaftar
        const [admin] = await db.execute(
            `SELECT id_admin
             FROM admin
             WHERE id_admin = ?
             LIMIT 1`,
            [adminId]
        );

        if (admin.length === 0) {
            return res.status(404).json({
                message: "Admin tidak ditemukan.",
            });
        }

        // Simpan data penyaluran
        const [hasil] = await db.execute(
            `INSERT INTO distribusi_dana (
                nik_penerima,
                nominal_bantuan,
                keterangan_bantuan,
                id_admin
            ) VALUES (?, ?, ?, ?)`,
            [
                nik_penerima.trim(),
                nominal,
                keterangan_bantuan?.trim() || null,
                adminId,
            ]
        );

        return res.status(201).json({
            message: "Penyaluran dana berhasil disimpan.",
            id_distribusi: hasil.insertId,
        });

    } catch (error) {
        console.error(
            "Gagal menyimpan penyaluran dana:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal menyimpan penyaluran dana.",
        });
    }
});

// ================================================
// PENYALURAN DANA SECARA MASSAL
// ================================================

app.post("/api/admin/penyaluran/massal", async (req, res) => {
    let connection;

    try {
        const {
            penerima,
            keterangan_bantuan,
            id_admin,
        } = req.body;

        const adminId = Number(id_admin);

        // Validasi data utama
        if (
            !Array.isArray(penerima) ||
            penerima.length === 0 ||
            penerima.length > 2000 ||
            !Number.isInteger(adminId) ||
            adminId <= 0
        ) {
            return res.status(400).json({
                message: "Data penyaluran massal tidak valid.",
            });
        }

        // Validasi setiap penerima dan nominal
        const dataPenyaluran = penerima.map((item) => ({
            nik: String(item.nik_penerima || "").trim(),
            nominal: Number(item.nominal_bantuan),
        }));

        const nikUnik = new Set(dataPenyaluran.map((item) => item.nik));

        const dataTidakValid = dataPenyaluran.some(
            (item) =>
                !item.nik ||
                item.nik.length !== 16 ||
                !Number.isFinite(item.nominal) ||
                item.nominal <= 0
        );

        if (dataTidakValid || nikUnik.size !== dataPenyaluran.length) {
            return res.status(400).json({
                message: "NIK atau nominal bantuan tidak valid. Pastikan tidak ada penerima yang dipilih dua kali.",
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Pastikan admin terdaftar
        const [admin] = await connection.execute(
            `SELECT id_admin
             FROM admin
             WHERE id_admin = ?
             LIMIT 1`,
            [adminId]
        );

        if (admin.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Admin tidak ditemukan.",
            });
        }

        // Pastikan seluruh penerima sudah diverifikasi
        const daftarNik = dataPenyaluran.map((item) => item.nik);
        const tandaTanya = daftarNik.map(() => "?").join(", ");

        const [penerimaTerverifikasi] = await connection.execute(
            `SELECT nik
             FROM penerima
             WHERE status_pengajuan = 'Diterima'
               AND nik IN (${tandaTanya})`,
            daftarNik
        );

        if (penerimaTerverifikasi.length !== dataPenyaluran.length) {
            await connection.rollback();

            return res.status(400).json({
                message: "Ada penerima yang tidak ditemukan atau belum terverifikasi. Tidak ada data yang disimpan.",
            });
        }

        // Siapkan data untuk disimpan sekaligus
        const values = [];
        const placeholders = dataPenyaluran.map(() => "(?, ?, ?, ?)");

        dataPenyaluran.forEach((item) => {
            values.push(
                item.nik,
                item.nominal,
                keterangan_bantuan?.trim() || null,
                adminId
            );
        });

        // Simpan seluruh penyaluran
        await connection.execute(
            `INSERT INTO distribusi_dana (
                nik_penerima,
                nominal_bantuan,
                keterangan_bantuan,
                id_admin
            ) VALUES ${placeholders.join(", ")}`,
            values
        );

        await connection.commit();

        const totalDana = dataPenyaluran.reduce(
            (total, item) => total + item.nominal,
            0
        );

        return res.status(201).json({
            message: "Penyaluran dana massal berhasil disimpan.",
            jumlah_penerima: dataPenyaluran.length,
            total_dana: totalDana,
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(
            "Gagal menyimpan penyaluran massal:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal menyimpan penyaluran dana massal.",
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// ================================================
// DAFTAR PEMBERI ZAKAT
// ================================================

app.get("/api/pemberi", async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                id_pemberi,
                nama_lengkap,
                email,
                no_hp,
                foto_profil,
                created_at
            FROM pemberi
            ORDER BY created_at DESC
        `);

        return res.status(200).json({
            message: "Data pemberi berhasil diambil.",
            total: rows.length,
            pemberi: rows,
        });
    } catch (error) {
        console.error(
            "Gagal mengambil data pemberi:",
            error.message
        );

        return res.status(500).json({
            message: "Gagal mengambil data pemberi.",
        });
    }
});



// ================================================
// MIDDLEWARE ERROR UPLOAD DAN SERVER
// ================================================
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof multer.MulterError) {
        const message =
            error.code === "LIMIT_FILE_SIZE"
                ? "Ukuran file maksimal 10 MB."
                : "Upload dokumen gagal.";

        return res.status(400).json({ message });
    }

    console.error("Error server:", error.message);

    return res.status(500).json({
        message: "Terjadi kesalahan pada server.",
    });
});


/* ================================================
   STATISTIK DASHBOARD ADMIN
================================================ */
app.get("/api/admin/dashboard", async (req, res) => {
    try {
        // 1. Menghitung pengajuan yang masih menunggu verifikasi
        const [pengajuanRows] = await db.execute(`
            SELECT COUNT(*) AS total
            FROM penerima
            WHERE status_pengajuan = 'Menunggu Verifikasi'
        `);

        // 2. Menghitung seluruh pemberi zakat
        const [pemberiRows] = await db.execute(`
            SELECT COUNT(*) AS total
            FROM pemberi
        `);

        // 3. Menghitung total transaksi yang pembayarannya berhasil
        const [zakatRows] = await db.execute(`
            SELECT COALESCE(SUM(nominal), 0) AS total
            FROM transaksi_donasi
            WHERE LOWER(status_pembayaran) IN (
                'berhasil',
                'lunas',
                'sukses'
            )
        `);

        // 4. Menghitung jumlah pengajuan setiap bulan
        const [grafikRows] = await db.execute(`
            SELECT
                DATE_FORMAT(created_at, '%Y-%m') AS periode,
                COUNT(*) AS jumlah
            FROM penerima
            WHERE created_at >= DATE_FORMAT(
                DATE_SUB(CURDATE(), INTERVAL 11 MONTH),
                '%Y-%m-01'
            )
            GROUP BY DATE_FORMAT(created_at, '%Y-%m')
            ORDER BY periode ASC
        `);

        const namaBulan = [
            "Jan", "Feb", "Mar", "Apr",
            "Mei", "Jun", "Jul", "Agu",
            "Sep", "Okt", "Nov", "Des"
        ];

        const grafikPengajuan = grafikRows.map((row) => {
            const [tahun, bulan] = row.periode.split("-");

            return {
                bulan: `${namaBulan[Number(bulan) - 1]} ${tahun}`,
                jumlah: Number(row.jumlah),
            };
        });

        return res.status(200).json({
            pengajuanMenunggu: Number(pengajuanRows[0].total),
            totalPemberi: Number(pemberiRows[0].total),
            totalZakat: Number(zakatRows[0].total),
            grafikPengajuan,
        });
    } catch (error) {
        console.error("Gagal mengambil statistik dashboard:", error);

        return res.status(500).json({
            message: "Gagal mengambil statistik dashboard.",
        });
    }
});

// ==================================================
// AMBIL DAFTAR EVENT DONASI
// ==================================================

app.get("/api/event", async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                id_event,
                nama_event,
                deskripsi,
                kategori,
                DATE_FORMAT(tanggal_event, '%Y-%m-%d') AS tanggal_event,
                lokasi,
                gambar,
                target_dana,
                dana_terkumpul,
                status_event
            FROM event_donasi
            WHERE status_event = 'Aktif'
            ORDER BY created_at DESC
        `);

        return res.status(200).json({
            message: "Data event berhasil diambil.",
            total: rows.length,
            data: rows,
        });

    } catch (error) {
        console.error(
            "Gagal mengambil data event:",
            error
        );

        return res.status(500).json({
            message: "Gagal mengambil data event.",
        });
    }
});


// ==================================================
// AMBIL DETAIL EVENT BERDASARKAN ID
// ==================================================

app.get("/api/event/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await db.execute(`
            SELECT
                id_event,
                nama_event,
                deskripsi,
                kategori,
                DATE_FORMAT(tanggal_event, '%Y-%m-%d') AS tanggal_event,
                lokasi,
                gambar,
                target_dana,
                dana_terkumpul,
                status_event
            FROM event_donasi
            WHERE id_event = ?
            LIMIT 1
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Event tidak ditemukan."
            });
        }

        return res.status(200).json({
            message: "Detail event berhasil diambil.",
            data: rows[0]
        });

    } catch (error) {
        console.error("Gagal mengambil detail event:", error);

        return res.status(500).json({
            message: "Gagal mengambil detail event."
        });
    }
});


// ==================================================
// TAMBAH SATU ATAU BEBERAPA EVENT DONASI
// ==================================================

app.post("/api/admin/event", async (req, res) => {
    try {
        // Bisa menerima satu objek atau array beberapa event
        const events = Array.isArray(req.body)
            ? req.body
            : [req.body];

        if (!events.length) {
            return res.status(400).json({
                message: "Data event tidak boleh kosong."
            });
        }

        const dataEvent = [];

        // Validasi setiap event
        for (let i = 0; i < events.length; i++) {
            const event = events[i];

            if (
                !event ||
                typeof event.nama_event !== "string" ||
                !event.nama_event.trim() ||
                typeof event.kategori !== "string" ||
                !event.kategori.trim() ||
                event.target_dana === undefined ||
                event.target_dana === null ||
                event.target_dana === "" ||
                event.id_admin === undefined ||
                event.id_admin === null ||
                event.id_admin === ""
            ) {
                return res.status(400).json({
                    message: `Data wajib event ke-${i + 1} belum lengkap.`
                });
            }

            const target = Number(event.target_dana);
            const adminId = Number(event.id_admin);

            if (!Number.isFinite(target) || target <= 0) {
                return res.status(400).json({
                    message: `Target dana event ke-${i + 1} harus lebih dari 0.`
                });
            }

            if (!Number.isInteger(adminId) || adminId <= 0) {
                return res.status(400).json({
                    message: `ID admin event ke-${i + 1} tidak valid.`
                });
            }

            dataEvent.push({
                nama_event: event.nama_event.trim(),
                deskripsi: event.deskripsi || null,
                kategori: event.kategori.trim(),
                tanggal_event: event.tanggal_event || null,
                lokasi: event.lokasi || null,
                gambar: event.gambar || null,
                target_dana: target,
                id_admin: adminId
            });
        }

        // Periksa semua ID admin
        const adminIds = [...new Set(
            dataEvent.map(event => event.id_admin)
        )];

        const placeholders = adminIds.map(() => "?").join(", ");

        const [admin] = await db.execute(
            `SELECT id_admin FROM admin
             WHERE id_admin IN (${placeholders})`,
            adminIds
        );

        const adminTerdaftar = admin.map(
            item => Number(item.id_admin)
        );

        const adminTidakAda = adminIds.filter(
            id => !adminTerdaftar.includes(id)
        );

        if (adminTidakAda.length > 0) {
            return res.status(404).json({
                message: "Ada ID admin yang tidak ditemukan.",
                id_admin_tidak_ditemukan: adminTidakAda
            });
        }

        // Siapkan query untuk memasukkan banyak event
        const values = [];
        const placeholdersEvent = dataEvent.map(() => {
            return "(?, ?, ?, ?, ?, ?, ?, 0, 'Aktif', ?)";
        }).join(", ");

        dataEvent.forEach(event => {
            values.push(
                event.nama_event,
                event.deskripsi,
                event.kategori,
                event.tanggal_event,
                event.lokasi,
                event.gambar,
                event.target_dana,
                event.id_admin
            );
        });

        // Simpan seluruh event sekaligus
        const [hasil] = await db.execute(
            `INSERT INTO event_donasi (
                nama_event,
                deskripsi,
                kategori,
                tanggal_event,
                lokasi,
                gambar,
                target_dana,
                dana_terkumpul,
                status_event,
                id_admin
            ) VALUES ${placeholdersEvent}`,
            values
        );

        return res.status(201).json({
            message: `${hasil.affectedRows} event berhasil ditambahkan.`,
            total: hasil.affectedRows,
            id_event_awal: hasil.insertId
        });

    } catch (error) {
        console.error("Gagal menambahkan event:", error);

        return res.status(500).json({
            message: "Gagal menambahkan event.",
            error: error.message
        });
    }
});

// ======================================
// TAMBAH EVENT DENGAN FOTO
// ======================================

app.post(
    "/api/admin/event/upload",
    uploadEvent.single("gambar"),
    async (req, res) => {
        try {
            const {
                nama_event,
                deskripsi,
                kategori,
                tanggal_event,
                lokasi,
                target_dana,
                id_admin
            } = req.body;

            if (
                !nama_event?.trim() ||
                !kategori?.trim() ||
                !target_dana ||
                !id_admin
            ) {
                return res.status(400).json({
                    message: "Data event wajib diisi."
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: "Foto event wajib diunggah."
                });
            }

            const target = Number(target_dana);
            const adminId = Number(id_admin);

            if (!Number.isFinite(target) || target <= 0) {
                return res.status(400).json({
                    message: "Target dana tidak valid."
                });
            }

            const [admin] = await db.execute(
                "SELECT id_admin FROM admin WHERE id_admin = ?",
                [adminId]
            );

            if (!admin.length) {
                return res.status(404).json({
                    message: "Admin tidak ditemukan."
                });
            }

            const gambar = `/uploads/event/${req.file.filename}`;

            const [hasil] = await db.execute(
                `INSERT INTO event_donasi (
                    nama_event,
                    deskripsi,
                    kategori,
                    tanggal_event,
                    lokasi,
                    gambar,
                    target_dana,
                    dana_terkumpul,
                    status_event,
                    id_admin
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'Aktif', ?)`,
                [
                    nama_event.trim(),
                    deskripsi || null,
                    kategori.trim(),
                    tanggal_event || null,
                    lokasi || null,
                    gambar,
                    target,
                    adminId
                ]
            );

            return res.status(201).json({
                message: "Event dan foto berhasil ditambahkan.",
                id_event: hasil.insertId,
                gambar
            });

        } catch (error) {
            console.error("Gagal upload event:", error);

            return res.status(500).json({
                message: "Gagal menambahkan event.",
                error: error.message
            });
        }
    }
);

// ==================================================
// ADMIN - AMBIL SEMUA EVENT (AKTIF DAN NONAKTIF)
// ==================================================
app.get("/api/admin/event", async (req, res) => {
    console.log("REQUEST MASUK KE GET ADMIN EVENT");

    try {
        const [rows] = await db.execute(`
            SELECT
                id_event,
                nama_event,
                deskripsi,
                kategori,
                DATE_FORMAT(tanggal_event, '%Y-%m-%d') AS tanggal_event,
                lokasi,
                gambar,
                target_dana,
                dana_terkumpul,
                status_event
            FROM event_donasi
            ORDER BY created_at DESC
        `);

        return res.status(200).json({
            message: "Data kegiatan berhasil diambil.",
            total: rows.length,
            data: rows,
        });

    } catch (error) {
        console.error("Gagal mengambil data kegiatan:", error);

        return res.status(500).json({
            message: "Gagal mengambil data kegiatan.",
        });
    }
});


// ==================================================
// ADMIN - EDIT DATA EVENT
// Foto bersifat opsional saat mengedit
// ==================================================

app.put(
    "/api/admin/event/:id",
    uploadEvent.single("gambar"),
    async (req, res) => {
        try {
            const idEvent = Number(req.params.id);

            if (!Number.isInteger(idEvent) || idEvent <= 0) {
                return res.status(400).json({
                    message: "ID event tidak valid.",
                });
            }

            const {
                nama_event,
                deskripsi,
                kategori,
                tanggal_event,
                lokasi,
                target_dana,
            } = req.body;

            if (
                !nama_event?.trim() ||
                !kategori?.trim() ||
                target_dana === undefined ||
                target_dana === ""
            ) {
                return res.status(400).json({
                    message: "Nama, kategori, dan target dana wajib diisi.",
                });
            }

            const target = Number(target_dana);

            if (!Number.isFinite(target) || target <= 0) {
                return res.status(400).json({
                    message: "Target dana harus lebih dari 0.",
                });
            }

            // Pastikan event tersedia
            const [eventRows] = await db.execute(
                `SELECT id_event, gambar, dana_terkumpul
                 FROM event_donasi
                 WHERE id_event = ?
                 LIMIT 1`,
                [idEvent]
            );

            if (eventRows.length === 0) {
                return res.status(404).json({
                    message: "Kegiatan tidak ditemukan.",
                });
            }

            // Target tidak boleh lebih kecil dari dana terkumpul
            if (target < Number(eventRows[0].dana_terkumpul || 0)) {
                return res.status(400).json({
                    message: "Target dana tidak boleh lebih kecil dari dana yang sudah terkumpul.",
                });
            }

            // Jika tidak upload foto baru, gunakan foto lama
            const gambar = req.file
                ? `/uploads/event/${req.file.filename}`
                : eventRows[0].gambar;

            await db.execute(
                `UPDATE event_donasi
                 SET nama_event = ?,
                     deskripsi = ?,
                     kategori = ?,
                     tanggal_event = ?,
                     lokasi = ?,
                     gambar = ?,
                     target_dana = ?
                 WHERE id_event = ?`,
                [
                    nama_event.trim(),
                    deskripsi?.trim() || null,
                    kategori.trim(),
                    tanggal_event || null,
                    lokasi?.trim() || null,
                    gambar,
                    target,
                    idEvent,
                ]
            );

            return res.status(200).json({
                message: "Kegiatan berhasil diperbarui.",
                gambar,
            });

        } catch (error) {
            console.error("Gagal mengedit kegiatan:", error);

            return res.status(500).json({
                message: "Gagal memperbarui kegiatan.",
            });
        }
    }
);


// ==================================================
// ADMIN - UBAH STATUS EVENT
// ==================================================

app.patch("/api/admin/event/:id/status", async (req, res) => {
    try {
        const idEvent = Number(req.params.id);
        const { status_event } = req.body;

        if (!Number.isInteger(idEvent) || idEvent <= 0) {
            return res.status(400).json({
                message: "ID event tidak valid.",
            });
        }

        if (!["Aktif", "Nonaktif"].includes(status_event)) {
            return res.status(400).json({
                message: "Status event harus Aktif atau Nonaktif.",
            });
        }

        const [hasil] = await db.execute(
            `UPDATE event_donasi
             SET status_event = ?
             WHERE id_event = ?`,
            [status_event, idEvent]
        );

        if (hasil.affectedRows === 0) {
            return res.status(404).json({
                message: "Kegiatan tidak ditemukan.",
            });
        }

        return res.status(200).json({
            message: `Kegiatan berhasil ${status_event === "Aktif" ? "diaktifkan" : "dinonaktifkan"}.`,
            status_event,
        });

    } catch (error) {
        console.error("Gagal mengubah status kegiatan:", error);

        return res.status(500).json({
            message: "Gagal mengubah status kegiatan.",
        });
    }
});



// ==================================================
// MIDTRANS - MEMBUAT PEMBAYARAN DONASI EVENT
// ==================================================

app.post("/api/donasi/create", async (req, res) => {
    try {
        const { id_pemberi, id_event, nominal } = req.body;

        // Validasi input
        const jumlah = Number(nominal);

        if (
            !id_pemberi ||
            !id_event ||
            !Number.isSafeInteger(jumlah) ||
            jumlah < 1000
        ) {
            return res.status(400).json({
                message: "Data donasi tidak valid. Minimal donasi Rp1.000."
            });
        }

        // Cek data pemberi
        const [pemberiRows] = await db.execute(
            `SELECT id_pemberi, nama_lengkap, email, no_hp
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [id_pemberi]
        );

        if (pemberiRows.length === 0) {
            return res.status(404).json({
                message: "Data pemberi tidak ditemukan."
            });
        }

        const pemberi = pemberiRows[0];

        // Cek event masih aktif
        const [eventRows] = await db.execute(
            `SELECT id_event, nama_event
             FROM event_donasi
             WHERE id_event = ? AND status_event = 'Aktif'
             LIMIT 1`,
            [id_event]
        );

        if (eventRows.length === 0) {
            return res.status(404).json({
                message: "Event tidak ditemukan atau sudah tidak aktif."
            });
        }

        const event = eventRows[0];

        // Membuat order ID unik
        const orderId =
            "DON-EVENT-" +
            Date.now() +
            "-" +
            crypto.randomBytes(4).toString("hex").toUpperCase();

        // Simpan transaksi dengan status Pending
        const [hasilInsert] = await db.execute(
            `INSERT INTO transaksi_donasi
             (id_pemberi, id_event, jenis_dana, nominal,
              metode_pembayaran, status_pembayaran, order_id)
             VALUES (?, ?, 'Donasi Event', ?, 'Midtrans', 'Pending', ?)`,
            [id_pemberi, id_event, jumlah, orderId]
        );

        try {
            // Membuat transaksi Midtrans Snap
            const parameter = {
                transaction_details: {
                    order_id: orderId,
                    gross_amount: jumlah
                },
                customer_details: {
                    first_name: pemberi.nama_lengkap,
                    email: pemberi.email,
                    phone: pemberi.no_hp
                },
                item_details: [
                    {
                        id: String(event.id_event),
                        price: jumlah,
                        quantity: 1,
                        name: ("Donasi " + event.nama_event).substring(0, 50)
                    }
                ]
            };

            const transaksi = await snap.createTransaction(parameter);

            // Simpan token dan URL pembayaran
            await db.execute(
                `UPDATE transaksi_donasi
                 SET snap_token = ?, redirect_url = ?
                 WHERE id_transaksi = ?`,
                [
                    transaksi.token,
                    transaksi.redirect_url,
                    hasilInsert.insertId
                ]
            );

            return res.json({
                message: "Transaksi berhasil dibuat.",
                order_id: orderId,
                snap_token: transaksi.token,
                redirect_url: transaksi.redirect_url
            });

        } catch (errorMidtrans) {
            await db.execute(
                `UPDATE transaksi_donasi
                 SET status_pembayaran = 'Failed'
                 WHERE id_transaksi = ?`,
                [hasilInsert.insertId]
            );

            throw errorMidtrans;
        }

    } catch (error) {
        console.error("Gagal membuat pembayaran:", error);

        return res.status(500).json({
            message: "Gagal membuat transaksi pembayaran.",
            error: error.message
        });
    }
});


// ==================================================
// MIDTRANS - MEMBUAT PEMBAYARAN ZAKAT
// ==================================================

app.post("/api/zakat/create", async (req, res) => {
    try {
        const { id_pemberi, jenis_zakat, nominal } = req.body;

        const jumlah = Number(nominal);

        // Jenis zakat yang diizinkan
        const daftarJenisZakat = [
            "Zakat Penghasilan",
            "Zakat Maal",
            "Zakat Fitrah"
        ];

        // Validasi data
        if (
            !id_pemberi ||
            !daftarJenisZakat.includes(jenis_zakat) ||
            !Number.isSafeInteger(jumlah) ||
            jumlah < 1000
        ) {
            return res.status(400).json({
                message: "Data pembayaran zakat tidak valid."
            });
        }

        // Ambil data pemberi
        const [pemberiRows] = await db.execute(
            `SELECT id_pemberi, nama_lengkap, email, no_hp
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [id_pemberi]
        );

        if (pemberiRows.length === 0) {
            return res.status(404).json({
                message: "Data pemberi tidak ditemukan."
            });
        }

        const pemberi = pemberiRows[0];

        // Buat order ID unik
        const orderId =
            "ZKT-" +
            Date.now() +
            "-" +
            crypto.randomBytes(4).toString("hex").toUpperCase();

        // Simpan transaksi zakat.
        // id_event dibuat NULL karena transaksi ini bukan donasi event.
        const [hasilInsert] = await db.execute(
            `INSERT INTO transaksi_donasi
             (
                id_pemberi,
                id_event,
                jenis_dana,
                nominal,
                metode_pembayaran,
                status_pembayaran,
                order_id
             )
             VALUES (?, NULL, ?, ?, 'Midtrans', 'Pending', ?)`,
            [
                id_pemberi,
                jenis_zakat,
                jumlah,
                orderId
            ]
        );

        try {
            // Buat transaksi Midtrans Snap
            const parameter = {
                transaction_details: {
                    order_id: orderId,
                    gross_amount: jumlah
                },
                customer_details: {
                    first_name: pemberi.nama_lengkap,
                    email: pemberi.email || "",
                    phone: pemberi.no_hp || ""
                },
                item_details: [
                    {
                        id: jenis_zakat.replace(/\s+/g, "-").toLowerCase(),
                        price: jumlah,
                        quantity: 1,
                        name: jenis_zakat
                    }
                ]
            };

            const transaksi = await snap.createTransaction(parameter);

            // Simpan token dan URL pembayaran
            await db.execute(
                `UPDATE transaksi_donasi
                 SET snap_token = ?,
                     redirect_url = ?
                 WHERE id_transaksi = ?`,
                [
                    transaksi.token,
                    transaksi.redirect_url,
                    hasilInsert.insertId
                ]
            );

            return res.json({
                message: "Transaksi zakat berhasil dibuat.",
                order_id: orderId,
                snap_token: transaksi.token,
                redirect_url: transaksi.redirect_url
            });

        } catch (errorMidtrans) {
            await db.execute(
                `UPDATE transaksi_donasi
                 SET status_pembayaran = 'Failed'
                 WHERE id_transaksi = ?`,
                [hasilInsert.insertId]
            );

            throw errorMidtrans;
        }

    } catch (error) {
        console.error("Gagal membuat pembayaran zakat:", error);

        return res.status(500).json({
            message: "Gagal membuat transaksi pembayaran zakat.",
            error: error.message
        });
    }
});


// ==================================================
// MIDTRANS - NOTIFIKASI PEMBAYARAN (WEBHOOK)
// ==================================================

app.post("/api/donasi/notification", async (req, res) => {
    let connection;

    try {
        const notification = req.body;
        console.log("========== MIDTRANS NOTIFICATION ==========");
console.log("Body:", notification);
console.log("===========================================");

        const {
            order_id,
            status_code,
            gross_amount,
            signature_key,
            transaction_status,
            fraud_status,
            transaction_id,
            payment_type
        } = notification;

        // ==========================================
        // 1. VALIDASI DATA NOTIFIKASI
        // ==========================================

        if (
            !order_id ||
            !status_code ||
            !gross_amount ||
            !signature_key ||
            !transaction_status
        ) {
            return res.status(400).json({
                message: "Data notifikasi Midtrans tidak lengkap."
            });
        }

     // ==========================================
// 2. AMBIL SIGNATURE SECRET KEY MIDTRANS
// ==========================================

const signatureKey = process.env.MIDTRANS_SIGNATURE_KEY;

if (!signatureKey) {
    console.error("MIDTRANS_SIGNATURE_KEY belum dikonfigurasi.");

    return res.status(500).json({
        message: "Signature Secret Key Midtrans belum dikonfigurasi."
    });
}

        // ==========================================
        // 3. VERIFIKASI SIGNATURE MIDTRANS
        // ==========================================

        const signatureAsli = crypto
            .createHash("sha512")
            .update(
                order_id +
                status_code +
                gross_amount +
                signatureKey
            )
            .digest("hex");

        const signatureValid =
            /^[a-f0-9]{128}$/i.test(signature_key) &&
            crypto.timingSafeEqual(
                Buffer.from(signatureAsli, "hex"),
                Buffer.from(signature_key, "hex")
            );

        if (!signatureValid) {
            console.error(
                "Signature notifikasi Midtrans tidak valid."
            );

            return res.status(403).json({
                message: "Signature notifikasi tidak valid."
            });
        }

        // ==========================================
        // 4. TANGANI TEST NOTIFICATION MIDTRANS
        // ==========================================

        if (order_id.startsWith("payment_notif_test_")) {
            console.log(
                "Test notification Midtrans berhasil diterima."
            );

            return res.status(200).json({
                message: "Test notification berhasil diterima."
            });
        }

        // ==========================================
        // 5. TENTUKAN STATUS PEMBAYARAN
        // ==========================================

        let statusBaru = null;

        if (transaction_status === "settlement") {
            statusBaru = "Success";

        } else if (
            transaction_status === "capture" &&
            fraud_status === "accept"
        ) {
            statusBaru = "Success";

        } else if (
            transaction_status === "pending" ||
            (
                transaction_status === "capture" &&
                fraud_status === "challenge"
            )
        ) {
            statusBaru = "Pending";

        } else if (
            transaction_status === "deny" ||
            transaction_status === "cancel" ||
            transaction_status === "expire" ||
            transaction_status === "failure"
        ) {
            statusBaru = "Failed";
        }

        if (!statusBaru) {
            console.log(
                "Status Midtrans belum diproses:",
                transaction_status
            );

            return res.status(200).json({
                message: "Notifikasi diterima, status tidak mengubah transaksi."
            });
        }

        // ==========================================
        // 6. HUBUNGKAN KE DATABASE
        // ==========================================

        connection = await db.getConnection();

        await connection.beginTransaction();

        // ==========================================
        // 7. CARI DAN KUNCI TRANSAKSI
        // ==========================================

        const [transaksiRows] = await connection.execute(
            `SELECT
                id_transaksi,
                id_event,
                nominal,
                status_pembayaran
             FROM transaksi_donasi
             WHERE order_id = ?
             LIMIT 1
             FOR UPDATE`,
            [order_id]
        );

        if (transaksiRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Transaksi tidak ditemukan."
            });
        }

        const transaksi = transaksiRows[0];

        // ==========================================
        // 8. VALIDASI NOMINAL PEMBAYARAN
        // ==========================================

        const nominalDatabase = Math.round(
            Number(transaksi.nominal) * 100
        );

        const nominalMidtrans = Math.round(
            Number(gross_amount) * 100
        );

        if (
            !Number.isFinite(nominalDatabase) ||
            !Number.isFinite(nominalMidtrans) ||
            nominalDatabase !== nominalMidtrans
        ) {
            await connection.rollback();

            console.error(
                "Nominal transaksi tidak cocok:",
                order_id
            );

            return res.status(400).json({
                message: "Nominal pembayaran tidak sesuai."
            });
        }

        // ==========================================
        // 9. CEGAH PEMROSESAN SUCCESS BERULANG
        // ==========================================

        const statusLama = transaksi.status_pembayaran;

        if (statusLama === "Success") {

            await connection.execute(
                `UPDATE transaksi_donasi
                 SET midtrans_transaction_id = ?,
                     payment_type = ?,
                     fraud_status = ?
                 WHERE id_transaksi = ?`,
                [
                    transaction_id || null,
                    payment_type || null,
                    fraud_status || null,
                    transaksi.id_transaksi
                ]
            );

            await connection.commit();

            return res.status(200).json({
                message: "Transaksi sudah berhasil diproses sebelumnya."
            });
        }

        // ==========================================
        // 10. UPDATE STATUS TRANSAKSI
        // ==========================================

        await connection.execute(
            `UPDATE transaksi_donasi
             SET status_pembayaran = ?,
                 tanggal_bayar = CASE
                     WHEN ? = 'Success'
                     THEN COALESCE(tanggal_bayar, NOW())
                     ELSE tanggal_bayar
                 END,
                 midtrans_transaction_id = ?,
                 payment_type = ?,
                 fraud_status = ?
             WHERE id_transaksi = ?`,
            [
                statusBaru,
                statusBaru,
                transaction_id || null,
                payment_type || null,
                fraud_status || null,
                transaksi.id_transaksi
            ]
        );

       
// ==========================================
// 11. TAMBAHKAN DANA EVENT JIKA SUCCESS
// ==========================================

if (statusBaru === "Success" && transaksi.id_event !== null) {

    await connection.execute(
        `UPDATE event_donasi
         SET dana_terkumpul =
             COALESCE(dana_terkumpul, 0) + ?
         WHERE id_event = ?`,
        [
            transaksi.nominal,
            transaksi.id_event
        ]
    );

    console.log(
        "Dana event berhasil diperbarui:",
        transaksi.id_event,
        transaksi.nominal
    );

} else if (statusBaru === "Success") {

    console.log(
        "Pembayaran zakat berhasil:",
        order_id,
        transaksi.nominal
    );
}

        // ==========================================
        // 12. SIMPAN PERUBAHAN DATABASE
        // ==========================================

        await connection.commit();

        console.log(
            `Notifikasi Midtrans berhasil: ${order_id} - ${statusBaru}`
        );

        return res.status(200).json({
            message: "Notifikasi pembayaran berhasil diproses.",
            order_id,
            status_pembayaran: statusBaru
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error(
            "Gagal memproses notifikasi Midtrans:",
            error
        );

        return res.status(500).json({
            message: "Gagal memproses notifikasi pembayaran."
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});



// ==================================================
// RIWAYAT DONASI PEMBERI
// ==================================================

app.get("/api/pemberi/:id_pemberi/riwayat-donasi", async (req, res) => {
    try {
        const idPemberi = Number(req.params.id_pemberi);

        if (!Number.isInteger(idPemberi) || idPemberi <= 0) {
            return res.status(400).json({
                message: "ID pemberi tidak valid."
            });
        }

        const [rows] = await db.execute(
            `SELECT
                td.id_transaksi,
                td.id_pemberi,
                td.id_event,
                ed.nama_event,
                td.jenis_dana,
                td.nominal,
                td.metode_pembayaran,
                td.status_pembayaran,
                td.tanggal_bayar,
                td.tanggal_dibuat,
                td.order_id,
                td.payment_type
             FROM transaksi_donasi td
             LEFT JOIN event_donasi ed
                ON td.id_event = ed.id_event
             WHERE td.id_pemberi = ?
             ORDER BY td.id_transaksi DESC`,
            [idPemberi]
        );

        return res.status(200).json({
            message: "Riwayat donasi berhasil diambil.",
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("Gagal mengambil riwayat donasi:", error);

        return res.status(500).json({
            message: "Gagal mengambil riwayat donasi."
        });
    }
});



// ==================================================
// AMBIL PROFIL PEMBERI
// ==================================================

app.get("/api/pemberi/dashboard/:id_pemberi", async (req, res) => {
    try {
        const idPemberi = Number(req.params.id_pemberi);

        if (!Number.isInteger(idPemberi) || idPemberi <= 0) {
            return res.status(400).json({
                message: "ID pemberi tidak valid."
            });
        }

        const [rows] = await db.execute(
            `SELECT
                nama_lengkap,
                alamat_lengkap,
                email,
                no_hp,
                nik,
                npwp,
                foto_profil
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [idPemberi]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Data pemberi tidak ditemukan."
            });
        }

        return res.status(200).json({
            message: "Profil pemberi berhasil diambil.",
            pemberi: rows[0]
        });

    } catch (error) {
        console.error("Gagal mengambil profil pemberi:", error);

        return res.status(500).json({
            message: "Gagal mengambil profil pemberi."
        });
    }
});


// ==================================================
// UPDATE PROFIL PEMBERI
// ==================================================

app.put("/api/pemberi/profil/:id_pemberi", async (req, res) => {
    try {
        const idPemberi = Number(req.params.id_pemberi);

        if (!Number.isInteger(idPemberi) || idPemberi <= 0) {
            return res.status(400).json({
                message: "ID pemberi tidak valid."
            });
        }

        const {
            nama_lengkap,
            alamat_lengkap,
            email,
            no_hp,
            nik,
            npwp
        } = req.body;

        if (
            !nama_lengkap?.trim() ||
            !email?.trim() ||
            !no_hp?.trim()
        ) {
            return res.status(400).json({
                message: "Nama, email, dan nomor HP wajib diisi."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                message: "Format email tidak valid."
            });
        }

        if (!/^\d{10,15}$/.test(no_hp.trim())) {
            return res.status(400).json({
                message: "Nomor HP harus terdiri dari 10-15 digit."
            });
        }

        if (nik?.trim() && !/^\d{16}$/.test(nik.trim())) {
            return res.status(400).json({
                message: "NIK harus terdiri dari 16 digit."
            });
        }

        if (npwp?.trim() && !/^\d{16}$/.test(npwp.trim())) {
            return res.status(400).json({
                message: "NPWP harus terdiri dari 16 digit."
            });
        }

        const [cek] = await db.execute(
            `SELECT id_pemberi
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [idPemberi]
        );

        if (cek.length === 0) {
            return res.status(404).json({
                message: "Data pemberi tidak ditemukan."
            });
        }

        await db.execute(
            `UPDATE pemberi SET
                nama_lengkap = ?,
                alamat_lengkap = ?,
                email = ?,
                no_hp = ?,
                nik = ?,
                npwp = ?
             WHERE id_pemberi = ?`,
            [
                nama_lengkap.trim(),
                alamat_lengkap?.trim() || null,
                email.trim().toLowerCase(),
                no_hp.trim(),
                nik?.trim() || null,
                npwp?.trim() || null,
                idPemberi
            ]
        );

        const [profil] = await db.execute(
            `SELECT
                nama_lengkap,
                alamat_lengkap,
                email,
                no_hp,
                nik,
                npwp,
                foto_profil
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [idPemberi]
        );

        return res.status(200).json({
            message: "Profil berhasil diperbarui.",
            pemberi: profil[0]
        });

    } catch (error) {
        console.error("Gagal memperbarui profil pemberi:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email, nomor HP, NIK, atau NPWP sudah digunakan."
            });
        }

        return res.status(500).json({
            message: "Gagal memperbarui profil pemberi."
        });
    }
});


// ==================================================
// MEMBUAT SIGNED UPLOAD URL RAPIDFILE - PEMBERI
// ==================================================

app.post("/api/pemberi/create-upload/:id_pemberi", async (req, res) => {
    try {
        const idPemberi = Number(req.params.id_pemberi);
        const { name, size, type } = req.body;

        if (!Number.isInteger(idPemberi) || idPemberi <= 0) {
            return res.status(400).json({
                message: "ID pemberi tidak valid."
            });
        }

        if (!name || !Number.isInteger(size) || size <= 0 || size > 5 * 1024 * 1024) {
            return res.status(400).json({
                message: "Ukuran foto maksimal 5 MB."
            });
        }

        if (!["image/jpeg", "image/png"].includes(type)) {
            return res.status(400).json({
                message: "Format foto harus JPG atau PNG."
            });
        }

        if (!process.env.RAPIDFILE_SECRET_KEY) {
            return res.status(500).json({
                message: "Konfigurasi Rapidfile belum tersedia."
            });
        }

        const [pemberi] = await db.execute(
            `SELECT id_pemberi
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [idPemberi]
        );

        if (pemberi.length === 0) {
            return res.status(404).json({
                message: "Data pemberi tidak ditemukan."
            });
        }

        const rapidResponse = await fetch(
            "https://api.rapidfile.cc/v1/uploads",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${process.env.RAPIDFILE_SECRET_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: `foto-pemberi-${idPemberi}-${Date.now()}`,
                    size,
                    type,
                    acl: "public",
                    metadata: {
                        id_pemberi: idPemberi,
                        jenis: "foto_profil_pemberi"
                    }
                })
            }
        );

        const hasil = await rapidResponse.json();

        if (!rapidResponse.ok || !hasil.upload?.url) {
            console.error("Rapidfile create upload error:", hasil);

            return res.status(rapidResponse.status || 500).json({
                message: hasil.error || "Gagal membuat URL upload Rapidfile."
            });
        }

        return res.status(200).json({
            message: "URL upload berhasil dibuat.",
            upload: hasil.upload
        });

    } catch (error) {
        console.error("Gagal membuat upload Rapidfile pemberi:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan saat menyiapkan upload foto."
        });
    }
});


// ==================================================
// SIMPAN URL FOTO RAPIDFILE KE DATABASE PEMBERI
// ==================================================

app.post("/api/pemberi/save-foto/:id_pemberi", async (req, res) => {
    try {
        const idPemberi = Number(req.params.id_pemberi);
        const { foto_profil } = req.body;

        if (!Number.isInteger(idPemberi) || idPemberi <= 0) {
            return res.status(400).json({
                message: "ID pemberi tidak valid."
            });
        }

        let urlFoto;

        try {
            urlFoto = new URL(foto_profil);
        } catch {
            return res.status(400).json({
                message: "URL foto tidak valid."
            });
        }

        if (
            urlFoto.protocol !== "https:" ||
            urlFoto.hostname !== "cdn.rapidfile.cc"
        ) {
            return res.status(400).json({
                message: "URL foto bukan berasal dari CDN Rapidfile."
            });
        }

        const [pemberi] = await db.execute(
            `SELECT id_pemberi
             FROM pemberi
             WHERE id_pemberi = ?
             LIMIT 1`,
            [idPemberi]
        );

        if (pemberi.length === 0) {
            return res.status(404).json({
                message: "Data pemberi tidak ditemukan."
            });
        }

        await db.execute(
            `UPDATE pemberi
             SET foto_profil = ?
             WHERE id_pemberi = ?`,
            [urlFoto.toString(), idPemberi]
        );

        return res.status(200).json({
            message: "Foto profil berhasil disimpan.",
            foto_profil: urlFoto.toString()
        });

    } catch (error) {
        console.error("Gagal menyimpan URL foto pemberi:", error);

        return res.status(500).json({
            message: "Gagal menyimpan foto profil."
        });
    }
});

// ==================================================
// REKAP DANA ADMIN
// ==================================================

app.get("/api/admin/rekap-dana", async (req, res) => {
    try {
        // ==========================================
        // 1. REKAP PEMASUKAN BERDASARKAN JENIS DANA
        // ==========================================

        const [pemasukanRows] = await db.execute(`
            SELECT
                jenis_dana,
                COALESCE(SUM(nominal), 0) AS total
            FROM transaksi_donasi
            WHERE status_pembayaran = 'Success'
            GROUP BY jenis_dana
            ORDER BY jenis_dana ASC
        `);

        // ==========================================
        // 2. TOTAL SELURUH PEMASUKAN
        // ==========================================

        const [totalPemasukanRows] = await db.execute(`
            SELECT
                COALESCE(SUM(nominal), 0) AS total_pemasukan,
                COUNT(*) AS jumlah_transaksi
            FROM transaksi_donasi
            WHERE status_pembayaran = 'Success'
        `);

        // ==========================================
        // 3. TOTAL PENYALURAN DANA
        // ==========================================

        const [penyaluranRows] = await db.execute(`
            SELECT
                COALESCE(SUM(nominal_bantuan), 0) AS total_penyaluran,
                COUNT(*) AS jumlah_penyaluran,
                COUNT(DISTINCT nik_penerima) AS jumlah_penerima
            FROM distribusi_dana
        `);

        // ==========================================
        // 4. PERHITUNGAN TOTAL DANA
        // ==========================================

        const totalPemasukan = Number(
            totalPemasukanRows[0].total_pemasukan
        );

        const totalPenyaluran = Number(
            penyaluranRows[0].total_penyaluran
        );

        const sisaDana = totalPemasukan - totalPenyaluran;

        // ==========================================
        // 5. RESPONSE DATA REKAP DANA
        // ==========================================

        return res.status(200).json({
            message: "Rekap dana berhasil diambil.",

            ringkasan: {
                total_pemasukan: totalPemasukan,
                total_penyaluran: totalPenyaluran,
                sisa_dana: sisaDana,

                jumlah_transaksi: Number(
                    totalPemasukanRows[0].jumlah_transaksi
                ),

                jumlah_penyaluran: Number(
                    penyaluranRows[0].jumlah_penyaluran
                ),

                jumlah_penerima: Number(
                    penyaluranRows[0].jumlah_penerima
                ),
            },

            pemasukan_per_jenis: pemasukanRows.map((item) => ({
                jenis_dana: item.jenis_dana,
                total: Number(item.total),
            })),
        });

    } catch (error) {
        console.error("Error rekap dana admin:", error);

        return res.status(500).json({
            message: "Gagal mengambil data rekap dana.",
            error: error.message,
        });
    }
});

/* ==================================================
   CACHE DATA WILAYAH INDONESIA
   Menyimpan data wilayah agar tidak mengambil ulang
   dari Wilayah.id setiap kali pengguna memilih lokasi.
================================================== */

const wilayahCache = new Map();
const wilayahRequests = new Map();

// Mengambil data wilayah dengan cache selama 24 jam.
async function getWilayahData(url) {
    const sekarang = Date.now();
    const cacheData = wilayahCache.get(url);

    // Menggunakan cache jika data masih berlaku.
    if (cacheData && sekarang < cacheData.expiry) {
        return cacheData.data;
    }

    // Menggunakan permintaan yang sedang berjalan jika URL sama.
    if (wilayahRequests.has(url)) {
        return wilayahRequests.get(url);
    }

    // Mengambil data dari Wilayah.id jika belum tersedia di cache.
    const request = (async () => {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Gagal mengambil data wilayah: ${response.status}`);
        }

        const data = await response.json();

        // Menyimpan hasil selama 24 jam.
        wilayahCache.set(url, {
            data,
            expiry: Date.now() + 24 * 60 * 60 * 1000
        });

        return data;
    })();

    wilayahRequests.set(url, request);

    try {
        return await request;
    } finally {
        wilayahRequests.delete(url);
    }
}

/* ==================================================
   API WILAYAH INDONESIA
   Mengambil data wilayah melalui backend agar tidak
   terkena pembatasan CORS dari browser.
================================================== */

// Mengambil daftar provinsi

app.get("/api/wilayah/provinces", async (req, res) => {
    try {
        const result = await getWilayahData(
            "https://wilayah.id/api/provinces.json"
        );

        res.json(result);
    } catch (error) {
        console.error("Gagal mengambil provinsi:", error);
        res.status(500).json({
            message: "Gagal mengambil data provinsi"
        });
    }
});

// Mengambil daftar kabupaten/kota berdasarkan provinsi
app.get("/api/wilayah/regencies/:code", async (req, res) => {
    try {
        const { code } = req.params;

        // Memvalidasi kode wilayah yang mengandung angka dan titik.
        if (!/^\d+(?:\.\d+)*$/.test(code)) {
            return res.status(400).json({
                message: "Kode wilayah tidak valid"
            });
        }

        const response = await fetch(
            `https://wilayah.id/api/regencies/${encodeURIComponent(code)}.json`
        );

        if (!response.ok) {
            throw new Error("Gagal mengambil data kabupaten/kota");
        }

        res.json(await response.json());
    } catch (error) {
        console.error("Gagal mengambil kabupaten/kota:", error);
        res.status(500).json({
            message: "Gagal mengambil data kabupaten/kota"
        });
    }
});

// Mengambil daftar kecamatan berdasarkan kabupaten/kota
app.get("/api/wilayah/districts/:code", async (req, res) => {
    try {
        const { code } = req.params;

        // Memvalidasi kode wilayah yang mengandung angka dan titik.
        if (!/^\d+(?:\.\d+)*$/.test(code)) {
            return res.status(400).json({
                message: "Kode wilayah tidak valid"
            });
        }

        const response = await fetch(
            `https://wilayah.id/api/districts/${encodeURIComponent(code)}.json`
        );

        if (!response.ok) {
            throw new Error("Gagal mengambil data kecamatan");
        }

        res.json(await response.json());
    } catch (error) {
        console.error("Gagal mengambil kecamatan:", error);
        res.status(500).json({
            message: "Gagal mengambil data kecamatan"
        });
    }
});

// Mengambil daftar kelurahan/desa berdasarkan kecamatan
app.get("/api/wilayah/villages/:code", async (req, res) => {
    try {
        const { code } = req.params;

        // Memvalidasi kode wilayah yang mengandung angka dan titik.
        if (!/^\d+(?:\.\d+)*$/.test(code)) {
            return res.status(400).json({
                message: "Kode wilayah tidak valid"
            });
        }

        const response = await fetch(
            `https://wilayah.id/api/villages/${encodeURIComponent(code)}.json`
        );

        if (!response.ok) {
            throw new Error("Gagal mengambil data kelurahan/desa");
        }

        res.json(await response.json());
    } catch (error) {
        console.error("Gagal mengambil kelurahan/desa:", error);
        res.status(500).json({
            message: "Gagal mengambil data kelurahan/desa"
        });
    }
});

// ==================================================
// ENDPOINT TIDAK DITEMUKAN
// ==================================================

app.use("/api", (req, res) => {
    res.status(404).json({
        message: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`,
    });
});


