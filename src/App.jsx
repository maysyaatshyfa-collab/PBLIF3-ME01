import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import ScrollToTop from "./components/ScrollToTop";
import AdminLayout from "./components/admin/AdminLayout";
import SidebarPenerima from "./components/SidebarPenerima";
import LayoutPemberi from "./Layouts/LayoutPemberi";

// Halaman utama
import LandingPage from "./pages/LandingPage";
import MustahiqPage from "./pages/MustahiqPage";
import AsnafPage from "./pages/AsnafPage";
import KriteriaPage from "./pages/KriteriaPage";

// Halaman autentikasi dan registrasi
import LoginPage from "./pages/Loginpage";
import LupaPassword from "./pages/LupaPassword";
import ResetPassword from "./pages/ResetPassword";
import RegisterOptionsPage from "./pages/RegisterOptionsPage";
import RegisterMuzakkiPage from "./pages/RegisterMuzakkiPage";
import FormDataDiri from "./pages/FormDataDiri";
import Kuisioner from "./pages/Kuisioner";
import Pengajuan from "./pages/Pengajuan";

// Halaman penerima
import DashboardPenerima from "./pages/DashboardPenerima";
import RiwayatBantuan from "./pages/RiwayatBantuan";
import ProfilPenerima from "./pages/ProfilPenerima";

// Halaman pemberi
import DashboardPemberi from "./pages/DashboardPemberi";
import InformasiZakat from "./pages/InformasiZakat";
import ProfilPemberi from "./pages/ProfilPemberi";
import DaftarEvent from "./pages/DaftarEvent";
import DetailEvent from "./pages/DetailEvent";
import PembayaranBerhasil from "./pages/PembayaranBerhasil";
import RiwayatDonasi from "./pages/RiwayatDonasi";

// Halaman admin
import Beranda from "./pages/admin/Beranda";
import DaftarPengajuan from "./pages/admin/DaftarPengajuan";
import DetailPengajuan from "./pages/admin/DetailPengajuan";
import DaftarPengguna from "./pages/admin/DaftarPengguna";
import DetailPengguna from "./pages/admin/DetailPengguna";
import KelolaKriteria from "./pages/admin/KelolaKriteria";
import FormKriteria from "./pages/admin/FormKriteria";
import DetailKriteria from "./pages/admin/DetailKriteria";
import KelolaTransaksi from "./pages/admin/KelolaTransaksi";
import KelolaKegiatan from "./pages/admin/KelolaKegiatan";
import RekapDana from "./pages/admin/RekapDana";
import PenyaluranDana from "./pages/admin/PenyaluranDana";

function App() {
    return (
        <BrowserRouter>
            <ScrollToTop />

            <Routes>
                {/* HALAMAN UTAMA */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/mustahiq" element={<MustahiqPage />} />
                <Route path="/asnaf" element={<AsnafPage />} />
                <Route path="/kriteria" element={<KriteriaPage />} />

                {/* LOGIN DAN REGISTRASI */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/lupa-password" element={<LupaPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                <Route
                    path="/register/options"
                    element={<RegisterOptionsPage />}
                />

                <Route
                    path="/register/muzakki"
                    element={<RegisterMuzakkiPage />}
                />

                <Route
                    path="/register/mustahiq"
                    element={<FormDataDiri />}
                />

                <Route path="/kuisioner" element={<Kuisioner />} />

                <Route path="/pengajuan" element={<Pengajuan />} />

                <Route
                    path="/pengajuan/:token"
                    element={<Pengajuan />}
                />

                {/* DASHBOARD PENERIMA */}
                <Route
                    path="/sidebarpenerima"
                    element={<SidebarPenerima />}
                />

                <Route
                    path="/dashboardpenerima"
                    element={<DashboardPenerima />}
                />

                <Route
                    path="/riwayatbantuan"
                    element={<RiwayatBantuan />}
                />

                <Route
                    path="/profilpenerima"
                    element={<ProfilPenerima />}
                />

                {/* DASHBOARD PEMBERI */}
                <Route element={<LayoutPemberi />}>
                    <Route
                        path="/dashboardpemberi"
                        element={<DashboardPemberi />}
                    />

                    <Route
                        path="/profilpemberi"
                        element={<ProfilPemberi />}
                    />

                    <Route
                        path="/informasizakat"
                        element={<InformasiZakat />}
                    />

                    <Route
                        path="/daftarevent"
                        element={<DaftarEvent />}
                    />

                    <Route
                        path="/detailevent/:id"
                        element={<DetailEvent />}
                    />

                    <Route
                        path="/pembayaran-berhasil"
                        element={<PembayaranBerhasil />}
                    />

                    <Route
                        path="/riwayatdonasi"
                        element={<RiwayatDonasi />}
                    />
                </Route>

                {/* DASHBOARD ADMIN */}
                <Route
                    path="/admin/dashboard"
                    element={<Navigate to="/admin" replace />}
                />

                <Route
                    path="/admin"
                    element={
                        <AdminLayout>
                            <Beranda />
                        </AdminLayout>
                    }
                />

                {/* KELOLA PENGAJUAN */}
                <Route
                    path="/admin/pengajuan"
                    element={
                        <AdminLayout>
                            <DaftarPengajuan />
                        </AdminLayout>
                    }
                />

                <Route
                    path="/admin/pengajuan/:id"
                    element={
                        <AdminLayout>
                            <DetailPengajuan />
                        </AdminLayout>
                    }
                />

                {/* KELOLA PENGGUNA */}
                <Route
                    path="/admin/pengguna"
                    element={
                        <AdminLayout>
                            <DaftarPengguna />
                        </AdminLayout>
                    }
                />

                <Route
                    path="/admin/pengguna/:id"
                    element={
                        <AdminLayout>
                            <DetailPengguna />
                        </AdminLayout>
                    }
                />

                {/* KELOLA KRITERIA */}
                <Route
                    path="/admin/kriteria"
                    element={
                        <AdminLayout>
                            <KelolaKriteria />
                        </AdminLayout>
                    }
                />

                <Route
                    path="/admin/kriteria/:asnaf"
                    element={
                        <AdminLayout>
                            <DetailKriteria />
                        </AdminLayout>
                    }
                />

                <Route
                    path="/admin/kriteria/:asnaf/tambah"
                    element={
                        <AdminLayout>
                            <FormKriteria />
                        </AdminLayout>
                    }
                />

                <Route
                    path="/admin/kriteria/:asnaf/:id/edit"
                    element={
                        <AdminLayout>
                            <FormKriteria />
                        </AdminLayout>
                    }
                />

                {/* KELOLA TRANSAKSI */}
                <Route
                    path="/admin/transaksi"
                    element={
                        <AdminLayout>
                            <KelolaTransaksi />
                        </AdminLayout>
                    }
                />

                {/* KELOLA KEGIATAN */}
                <Route
                    path="/admin/kegiatan"
                    element={
                        <AdminLayout>
                            <KelolaKegiatan />
                        </AdminLayout>
                    }
                />

                {/* REKAP DANA */}
                <Route
                    path="/admin/rekap-dana"
                    element={
                        <AdminLayout>
                            <RekapDana />
                        </AdminLayout>
                    }
                />

                {/* PENYALURAN DANA */}
                <Route
                    path="/admin/penyaluran-dana"
                    element={
                        <AdminLayout>
                            <PenyaluranDana />
                        </AdminLayout>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
