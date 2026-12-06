import { BrowserRouter, Routes, Route } from 'react-router-dom'

import './App.css'
import { ClientHeader } from './components/client_header'
import { AskPage } from './pages/ask_page'
import { AdminPage } from './pages/admin_page'
import { NotFoundPage } from './pages/not_found_page'

function App() {
  return (
    <BrowserRouter>
      <ClientHeader />
      <Routes>
        <Route path="/" element={<AskPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
