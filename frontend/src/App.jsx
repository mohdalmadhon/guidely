import { useState } from 'react'

import './App.css'
import { ClientHeader } from './components/client_header'
import { AskPage } from './pages/ask_page'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <ClientHeader/>
      <AskPage/>
    </>
  )
}

export default App
