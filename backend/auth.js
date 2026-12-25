const jwt = require("jsonwebtoken");
 
function buatToken(role, id) {
    return jwt.sign({ role, id }, process.env.JWT_SECRET, { expiresIn: "8h" });
}
 
function bacaToken(req) {
    const [tipe, token] = String(req.headers.authorization || "").split(" ");
    if (tipe !== "Bearer" || !token) return null;
 
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return null;
    }
}
 
function izinkan(role, param) {
    return (req, res, next) => {
        const user = bacaToken(req);
 
        if (!user) {
            return res.status(401).json({ message: "Silakan login terlebih dahulu." });
        }
 
        const pemilik =
            user.role === role &&
            (!param || String(user.id) === String(req.params[param]));
 
        if (user.role !== "admin" && !pemilik) {
            return res.status(403).json({ message: "Akses ditolak." });
        }
 
        req.user = user;
        next();
    };
}
 
function pasangPelindung(app) {
    const admin = izinkan("admin");
 
    app.use("/api/admin", (req, res, next) => {
        if (req.method === "GET" && /^\/pertanyaan\/?$/i.test(req.path)) {
            return next();
        }
        admin(req, res, next);
    });
 
    app.get("/api/penerima", admin);
    app.get("/api/pemberi", admin);
 
    const penerima = izinkan("penerima", "nik");
    app.use("/api/penerima/dashboard/:nik", penerima);
    app.use("/api/penerima/profil/:nik", penerima);
    app.use("/api/penerima/create-upload/:nik", penerima);
    app.use("/api/penerima/save-foto/:nik", penerima);
 
    const pemberi = izinkan("pemberi", "id_pemberi");
    app.use("/api/pemberi/dashboard/:id_pemberi", pemberi);
    app.use("/api/pemberi/profil/:id_pemberi", pemberi);
    app.use("/api/pemberi/create-upload/:id_pemberi", pemberi);
    app.use("/api/pemberi/save-foto/:id_pemberi", pemberi);
    app.use("/api/pemberi/:id_pemberi/riwayat-donasi", pemberi);
}
 
module.exports = { buatToken, pasangPelindung };
 