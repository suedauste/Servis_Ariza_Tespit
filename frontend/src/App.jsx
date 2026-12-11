import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('Backend bağlantısı kontrol ediliyor...')

  useEffect(() => {
    fetch('http://localhost:5000')
      .then(response => response.text())
      .then(data => setMessage(data))
      .catch(error => {
        setMessage('Backend bağlantısı kurulamadı!')
        console.error(error)
      })
  }, [])

  return (
    <div>
      <h1>Servis Arıza Tespit Sistemi</h1>
      <p>{message}</p>
    </div>
  )
}

export default App