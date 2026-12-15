
import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [customers, setCustomers] = useState([])
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [message, setMessage] = useState('')

  const getCustomers = () => {
    fetch('http://localhost:5000/api/customers')
      .then(response => response.json())
      .then(data => setCustomers(data))
      .catch(() => setMessage('Müşteriler yüklenemedi!'))
  }

  useEffect(() => {
    getCustomers()
  }, [])

  const addCustomer = (e) => {
    e.preventDefault()

    fetch('http://localhost:5000/api/customers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        first_name: firstName,
        last_name: lastName,
        phone,
        address
      })
    })
      .then(response => response.json())
      .then(data => {
        setMessage(data.message || data.error)
        if (data.customerId) {
          setFirstName('')
          setLastName('')
          setPhone('')
          setAddress('')
          getCustomers()
        }
      })
      .catch(() => setMessage('Müşteri eklenemedi!'))
  }

  return (
    <div>
      <h1>Servis Arıza Tespit Sistemi</h1>

      <h2>Yeni Müşteri Ekle</h2>

      <form onSubmit={addCustomer}>
        <input
          placeholder="Ad"
          value={firstName}
          onChange={e => setFirstName(e.target.value)}
          required
        />

        <input
          placeholder="Soyad"
          value={lastName}
          onChange={e => setLastName(e.target.value)}
          required
        />

        <input
          placeholder="Telefon"
          value={phone}
          onChange={e => setPhone(e.target.value)}
        />

        <input
          placeholder="Adres"
          value={address}
          onChange={e => setAddress(e.target.value)}
        />

        <button type="submit">Müşteri Ekle</button>
      </form>

      <p>{message}</p>

      <h2>Kayıtlı Müşteriler</h2>

      {customers.map(customer => (
        <div key={customer.id}>
          {customer.first_name} {customer.last_name} - {customer.phone}
        </div>
      ))}
    </div>
  )
}

export default App
