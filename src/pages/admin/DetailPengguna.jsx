import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  ShieldCheck,
  UserCircle,
} from "lucide-react";

function DetailPengguna() {
  const location = useLocation();
  const navigate = useNavigate();

  const pengguna = location.state?.pengguna;
  const role = location.state?.role || "Pengguna";

  // Jika data tidak ditemukan
  if (!pengguna) {
    return (
      <div className="detail-pengguna-container">
        <button
          className="detail-pengguna-back"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Kembali
        </button>

        <div className="detail-pengguna-empty">
          <UserCircle size={55} />
          <h3>Data Pengguna Tidak Ditemukan</h3>
          <p>
            Data pengguna tidak tersedia. Silakan kembali ke halaman daftar
            pengguna.
          </p>
        </div>
      </div>
    );
  }

  // Mengambil data pengguna
  const nama =
    pengguna.nama_lengkap ||
    pengguna.nama ||
    pengguna.name ||
    "-";

  const email = pengguna.email || "-";

  const telepon =
    pengguna.no_hp ||
    pengguna.nomor_hp ||
    pengguna.telepon ||
    pengguna.phone ||
    "-";

  const alamat =
    pengguna.alamat ||
    pengguna.address ||
    pengguna.alamat_lengkap ||
    "-";

  const tanggalDaftar =
    pengguna.created_at ||
    pengguna.tanggal_daftar ||
    pengguna.createdAt;

  const status =
    pengguna.status_akun ||
    pengguna.status ||
    pengguna.status_pengguna ||
    "-";

  const foto =
    pengguna.foto_profil ||
    pengguna.foto ||
    pengguna.foto_pengguna ||
    pengguna.profile_picture ||
    pengguna.avatar;

  // Format tanggal
  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // URL foto profil
  const SERVER_URL = (
    import.meta.env.VITE_SERVER_URL || ""
  ).replace(/\/+$/, "");

  const getFotoUrl = (value) => {
    if (!value) return "";

    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    if (!SERVER_URL) return "";

    return `${SERVER_URL}/${value.replace(/^\/+/, "")}`;
  };

  const fotoUrl = getFotoUrl(foto);

  return (
    <div className="detail-pengguna-container">
      {/* HEADER */}
      <div className="detail-pengguna-header">
        <button
          className="detail-pengguna-back"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Kembali
        </button>

        <div>
          <h2>Detail Pengguna</h2>
          <p>Informasi lengkap mengenai data pengguna ZAKATARA.</p>
        </div>
      </div>

      {/* KONTEN DETAIL */}
      <div className="detail-pengguna-grid">
        {/* FOTO PENGGUNA */}
        <div className="detail-pengguna-photo-card">
          {fotoUrl ? (
            <img
              src={fotoUrl}
              alt={`Foto ${nama}`}
              className="detail-pengguna-photo"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="detail-pengguna-photo-placeholder">
              <UserCircle size={65} />
              <span>Foto belum tersedia</span>
            </div>
          )}
        </div>

        {/* INFORMASI PENGGUNA */}
        <div className="detail-pengguna-info-card">
          <div className="detail-pengguna-info-heading">
            <h3>Informasi Pengguna</h3>
            <p>Berikut merupakan informasi akun pengguna.</p>
          </div>

          <div className="detail-pengguna-info-list">
            {/* NAMA */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <UserRound size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Nama Lengkap</span>
                <strong>{nama}</strong>
              </div>
            </div>

            {/* EMAIL */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <Mail size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Email</span>
                <strong>{email}</strong>
              </div>
            </div>

            {/* NOMOR TELEPON */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <Phone size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Nomor Telepon</span>
                <strong>{telepon}</strong>
              </div>
            </div>

            {/* ALAMAT */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <MapPin size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Alamat</span>
                <strong>{alamat}</strong>
              </div>
            </div>

            {/* TANGGAL DAFTAR */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <CalendarDays size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Tanggal Terdaftar</span>
                <strong>{formatTanggal(tanggalDaftar)}</strong>
              </div>
            </div>

            {/* ROLE */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <ShieldCheck size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Role Pengguna</span>
                <strong>{role}</strong>
              </div>
            </div>

            {/* STATUS */}
            <div className="detail-pengguna-info-item">
              <div className="detail-pengguna-info-icon">
                <ShieldCheck size={20} />
              </div>

              <div className="detail-pengguna-info-content">
                <span>Status Akun</span>
                <strong>{status}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DetailPengguna;
