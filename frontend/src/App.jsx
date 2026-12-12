import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'

import './styles/base.css'
import { ClientHeader } from './components/client_header'
import { AskPage } from './pages/ask_page'
import { AdminPage } from './pages/admin_page'
import { LoginPage } from './pages/login_page'
import { RequireAdmin } from './components/require_admin'
import { DocumentsPage } from './pages/documents_page'
import { NotFoundPage } from './pages/not_found_page'

function Layout() {
  return (
    <>
      <ClientHeader />
      <Outlet />
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/client" replace />} />
        <Route element={<Layout />}>
          <Route path="/client" element={<AskPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminPage />
              </RequireAdmin>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
