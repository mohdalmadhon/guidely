import { useEffect, useState } from 'react'

import './App.css'
import { ClientHeader } from './components/client_header'
import { AskPage } from './pages/ask_page'
import { AdminPage } from './pages/admin_page'

function currentPage() {
  return window.location.hash === '#admin' ? 'admin' : 'ask'
}

function App() {
  const [page, setPage] = useState(currentPage)

  useEffect(() => {
    const onHashChange = () => setPage(currentPage())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <>
      <ClientHeader page={page} />
      {page === 'admin' ? <AdminPage /> : <AskPage />}
    </>
  )
}

export default App
