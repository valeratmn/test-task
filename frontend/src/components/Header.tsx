import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { api } from '../api/client'

export function Header() {
  const [username, setUsername] = useState<string>('')

  useEffect(() => {
    api.get('/me').then((r) => setUsername(r.data.username)).catch(() => {})
  }, [])

  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, padding: '12px 0', borderBottom: '1px solid #444' }}>
      <Link to="/rounds" style={{ fontSize: 18, fontWeight: 600 }}>← Раунды</Link>
      {username && <div style={{ fontSize: 14 }}>{username}</div>}
    </nav>
  )
}

