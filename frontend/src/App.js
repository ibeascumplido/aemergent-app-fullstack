import { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import Layout from "@/components/Layout";
import HomePage from "@/pages/HomePage";
import BudgetsPage from "@/pages/BudgetsPage";
import BudgetTemplatePage from "@/pages/BudgetTemplatePage";
import AdminCalendarPage from "@/pages/AdminCalendarPage";
import PlanificacionPage from "@/pages/PlanificacionPage";
import FotosPorClasificarPage from "@/pages/FotosPorClasificarPage";
import MyCalendarPage from "@/pages/MyCalendarPage";
import FotoLoteDetallePage from "@/pages/FotoLoteDetallePage";
import AdminUsersPage from "@/pages/AdminUsersPage";
import VehiculosPage from "@/pages/VehiculosPage";
import VehiculoDetailPage from "@/pages/VehiculoDetailPage";
import MaquinariaPage from "@/pages/MaquinariaPage";
import MaquinariaDetailPage from "@/pages/MaquinariaDetailPage";
import RopaPage from "@/pages/RopaPage";
import PrevencionPage from "@/pages/PrevencionPage";
import MiFormacionPage from "@/pages/MiFormacionPage";
import AdminFormacionPage from "@/pages/AdminFormacionPage";
import AdminTramitesPage from "@/pages/AdminTramitesPage";
import AdminProveedoresPage from "@/pages/AdminProveedoresPage";
import AdminEstructuraPage from "@/pages/AdminEstructuraPage";
import AdminPrevencionPage from "@/pages/AdminPrevencionPage";
import AdminFichajesPage from "@/pages/AdminFichajesPage";
import PagosExtraPage from "@/pages/PagosExtraPage";
import AdminPagosExtraPage from "@/pages/AdminPagosExtraPage";
import AdminTareasCentroPage from "@/pages/AdminTareasCentroPage";
import DocumentoFirmaPage from "@/pages/DocumentoFirmaPage";
import UserDetailPage from "@/pages/UserDetailPage";
import ClientsPage from "@/pages/ClientsPage";
import WorkTasksAdminPage from "@/pages/WorkTasksAdminPage";
import ClientDetailPage from "@/pages/ClientDetailPage";
import CentroDetailPage from "@/pages/CentroDetailPage";
import ClientLocationsPage from "@/pages/ClientLocationsPage";
import ClientLocationsCalendarPage from "@/pages/ClientLocationsCalendarPage";
import WorkOrderDetailPage from "@/pages/WorkOrderDetailPage";
import WorkOrdersListPage from "@/pages/WorkOrdersListPage";
import RejillaZonasPage from "@/pages/RejillaZonasPage";
import PublicSignPage from "@/pages/PublicSignPage";
import LoginPage from "@/components/auth/LoginPage";
import AuthCallback from "@/components/auth/AuthCallback";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";

// Red de seguridad: a veces Radix deja el <body> con pointer-events:none
// tras cerrarse un diálogo (p. ej. al volver del selector de fotos del
// móvil) y toda la app parece "bloqueada". Si no hay ningún diálogo o
// menú abierto, se desbloquea solo.
const useDesbloquearBody = () => {
  useEffect(() => {
    const hayCapaAbierta = () =>
      !!document.querySelector(
        '[role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"]'
      );
    const revisar = () => {
      if (document.body.style.pointerEvents === "none" && !hayCapaAbierta()) {
        document.body.style.pointerEvents = "";
      }
    };
    const obs = new MutationObserver(() => setTimeout(revisar, 400));
    obs.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    const t = setInterval(revisar, 2000);
    return () => {
      obs.disconnect();
      clearInterval(t);
    };
  }, []);
};

function App() {
  useDesbloquearBody();
  return (
    <div className="App">
      <ErrorBoundary>
        <AuthProvider>
          <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/firmar/:token" element={<PublicSignPage />} />
            
            {/* Protected routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route index element={<HomePage />} />
              <Route path="my-calendar" element={<MyCalendarPage />} />
              <Route path="fotos/lote/:loteId" element={<FotoLoteDetallePage />} />
              <Route path="planificacion" element={<PlanificacionPage />} />
              
              {/* Admin only routes */}
              <Route path="budgets" element={
                <ProtectedRoute requireBudgets>
                  <BudgetsPage />
                </ProtectedRoute>
              } />
              <Route path="budgets/new" element={
                <ProtectedRoute requireBudgets>
                  <BudgetTemplatePage />
                </ProtectedRoute>
              } />
              <Route path="budgets/:id" element={
                <ProtectedRoute requireBudgets>
                  <BudgetTemplatePage />
                </ProtectedRoute>
              } />
              <Route path="calendar" element={
                <ProtectedRoute requireAdmin>
                  <AdminCalendarPage />
                </ProtectedRoute>
              } />
              <Route path="fotos-por-clasificar" element={
                <ProtectedRoute requireAdmin>
                  <FotosPorClasificarPage />
                </ProtectedRoute>
              } />
              <Route path="admin/users" element={
                <ProtectedRoute requireAdmin>
                  <AdminUsersPage />
                </ProtectedRoute>
              } />
              <Route path="admin/users/:userId" element={
                <ProtectedRoute requireAdmin>
                  <UserDetailPage />
                </ProtectedRoute>
              } />
              <Route path="vehiculos" element={<VehiculosPage />} />
              <Route path="vehiculos/:vehiculoId" element={<VehiculoDetailPage />} />
              <Route path="maquinaria" element={<MaquinariaPage />} />
              <Route path="maquinaria/:maquinariaId" element={<MaquinariaDetailPage />} />
              <Route path="ropa" element={<RopaPage />} />
              <Route path="prevencion" element={<PrevencionPage />} />
              <Route path="mi-formacion" element={<MiFormacionPage />} />
              <Route path="documentos-firma/:docId" element={<DocumentoFirmaPage />} />
              <Route path="admin/estructura" element={
                <ProtectedRoute requireAdmin>
                  <AdminEstructuraPage />
                </ProtectedRoute>
              } />
              <Route path="admin/proveedores" element={
                <ProtectedRoute requireAdmin>
                  <AdminProveedoresPage />
                </ProtectedRoute>
              } />
              <Route path="admin/tramites" element={
                <ProtectedRoute requireAdmin>
                  <AdminTramitesPage />
                </ProtectedRoute>
              } />
              <Route path="admin/formacion" element={
                <ProtectedRoute requireAdmin>
                  <AdminFormacionPage />
                </ProtectedRoute>
              } />
              <Route path="admin/prevencion" element={
                <ProtectedRoute requireAdmin>
                  <AdminPrevencionPage />
                </ProtectedRoute>
              } />
              <Route path="admin/fichajes" element={
                <ProtectedRoute requireAdmin>
                  <AdminFichajesPage />
                </ProtectedRoute>
              } />
              <Route path="pagos-extra" element={
                <ProtectedRoute>
                  <PagosExtraPage />
                </ProtectedRoute>
              } />
              <Route path="admin/pagos-extra" element={
                <ProtectedRoute requireBudgets>
                  <AdminPagosExtraPage />
                </ProtectedRoute>
              } />
              <Route path="admin/tareas-centro" element={
                <ProtectedRoute requireAdmin>
                  <AdminTareasCentroPage />
                </ProtectedRoute>
              } />
              <Route path="clients/:id" element={
                <ProtectedRoute>
                  <ClientDetailPage />
                </ProtectedRoute>
              } />
              <Route path="centros/:centroId" element={
                <ProtectedRoute>
                  <CentroDetailPage />
                </ProtectedRoute>
              } />
              <Route path="clients/:slug/locations" element={
                <ProtectedRoute requireBudgets>
                  <ClientLocationsPage />
                </ProtectedRoute>
              } />
              <Route path="clients/:slug/locations/calendar" element={
                <ProtectedRoute requireBudgets>
                  <ClientLocationsCalendarPage />
                </ProtectedRoute>
              } />
              <Route path="clients" element={
                <ProtectedRoute>
                  <ClientsPage />
                </ProtectedRoute>
              } />
              <Route path="admin/work-tasks" element={
                <ProtectedRoute requireBudgets>
                  <WorkTasksAdminPage />
                </ProtectedRoute>
              } />
              <Route path="partes" element={
                <ProtectedRoute>
                  <WorkOrdersListPage />
                </ProtectedRoute>
              } />
              <Route path="work-orders/:id" element={
                <ProtectedRoute>
                  <WorkOrderDetailPage />
                </ProtectedRoute>
              } />
              <Route path="work-orders/:id/rejilla" element={
                <ProtectedRoute>
                  <RejillaZonasPage />
                </ProtectedRoute>
              } />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" />
      </AuthProvider>
      </ErrorBoundary>
    </div>
  );
}

export default App;
