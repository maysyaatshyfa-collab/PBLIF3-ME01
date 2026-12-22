import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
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

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api")
  .replace(/\/$/, "");

const SERVER_URL = (
  import.meta.env.VITE_SERVER_URL ||
  API_URL.replace(/\/api$/, "")
).replace(/\/$/, "");

function DetailPengguna() {
  const location = useLocation();
  const navigate = useNavigate();

  const pengguna = location.state?.pengguna;
  const role = location.state?.role || "-";

  const [fotoError, setFotoError] = useState(false);

  if (!pengguna) {
    return (
      <div className="detail-pengguna-container">
        <div className="detail-pengguna-empty">
          <UserRound size={48} />
          <h2>Data Pengguna Tidak Ditemukan</h2>
          <p>
            Silakan kembali ke halaman daftar pengguna dan pilih
            pengguna yang ingin dilihat.
          </p>
          <button
            type="button"
            className="detail-pengguna-back"
            onClick={() => navigate("/admin/pengguna")}
          >
            <ArrowLeft size={17} />
            Kembali ke Daftar Pengguna
          </button>
        </div>
      </div>
    );
  }

  const nama =
    pengguna.nama_lengkap ||
    pengguna.nama ||
    pengguna.name ||
    "-";

  const email = pengguna.email || "-";

  const noHp =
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

  const tanggal =
    pengguna.created_at ||
    pengguna.tanggal_daftar ||
    pengguna.createdAt;

  const status =
    pengguna.status_akun ||
    pengguna.status ||
    pengguna.status_pengguna ||
    pengguna.status_pengajuan ||
    "-";

  const foto =
    pengguna.foto_profil ||
    pengguna.foto ||
    pengguna.foto_pengguna ||
    pengguna.profile_picture ||
    pengguna.avatar;

  const formatTanggal = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getFotoUrl = (value) => {
    if (!value || typeof value !== "string") return "";

    const fotoPath = value.trim();

    if (!fotoPath) return "";

    if (/^https?:\/\//i.test(fotoPath)) {
      return fotoPath;
    }

    if (fotoPath.startsWith("data:image/")) {
      return fotoPath;
    }

    const cleanPath = fotoPath.replace(/^\/+/, "");

    return `${SERVER_URL}/${cleanPath}`;
  };

  const informasi = [
    {
      label: "Nama Lengkap",
      value: nama,
      icon: <UserCircle size={19} />,
    },
    {
      label: "Email",
      value: email,
      icon: <Mail size={19} />,
    },
    {
      label: "Nomor Handphone",
      value: noHp,
      icon: <Phone size={19} />,
    },
    {
      label: "Alamat",
      value: alamat,
      icon: <MapPin size={19} />,
    },
    {
      label: "Peran Pengguna",
      value: role,
      icon: <ShieldCheck size={19} />,
    },
    {
      label: "Tanggal Pendaftaran",
      value: formatTanggal(tanggal),
      icon: <CalendarDays size={19} />,
    },
    {
      label: "Status Akun",
      value: status,
      icon: <ShieldCheck size={19} />,
    },
  ];

  return (
    <div className="detail-pengguna-container">
      <div className="detail-pengguna-header">
        <div>
          <h2>Detail Pengguna</h2>
          <p>Informasi lengkap akun pengguna ZAKATARA.</p>
        </div>

        <button
          type="button"
          className="detail-pengguna-back"
          onClick={() => navigate("/admin/pengguna")}
        >
          <ArrowLeft size={17} />
          Kembali
        </button>
      </div>

      <div className="detail-pengguna-grid">
        <div className="detail-pengguna-photo-card">
          {foto && !fotoError ? (
            <img
              src={getFotoUrl(foto)}
              alt={`Foto ${nama}`}
              className="detail-pengguna-photo"
              onError={() => setFotoError(true)}
            />
          ) : (
            <div className="detail-pengguna-photo-placeholder">
              <UserRound size={75} />
              <span>Foto tidak tersedia</span>
            </div>
          )}

          <h3>{nama}</h3>

          <span className="detail-pengguna-role">
            {role}
          </span>
        </div>

        <div className="detail-pengguna-info-card">
          <div className="detail-pengguna-info-heading">
            <h3>Informasi Pengguna</h3>
            <p>Berikut adalah data akun pengguna.</p>
          </div>

          <div className="detail-pengguna-info-list">
            {informasi.map((item, index) => (
              <div
                className="detail-pengguna-info-item"
                key={index}
              >
                <div className="detail-pengguna-info-icon">
                  {item.icon}
                </div>

                <div className="detail-pengguna-info-content">
                  <span>{item.label}</span>
                  <p>{item.value || "-"}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DetailPengguna;
