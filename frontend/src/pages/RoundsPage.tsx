import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { RoundCard } from '../components/RoundCard'

type Round = { id: string; startAt: string; endAt: string; totalPoints: number }

export function RoundsPage() {
  const [rounds, setRounds] = useState<Round[]>([])
  const [me, setMe] = useState<{ username: string; role: string } | null>(null)
  const isAdmin = me?.role === 'admin'
  const navigate = useNavigate()

  async function load() {
    const [list, profile] = await Promise.all([
      api.get<Round[]>('/rounds').then((r) => r.data),
      api.get('/me').then((r) => r.data).catch(() => null),
    ])
    setRounds(list)
    setMe(profile)
  }

  useEffect(() => { void load() }, [])

  async function createRound() {
    const res = await api.post<Round>('/rounds')
    const r = res.data
    navigate(`/rounds/${r.id}`)
  }

  return (
    <div style={{ maxWidth: 720, margin: '24px auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Список раундов</h2>
        <div>{me?.username ?? ''}</div>
      </div>
      {isAdmin && <button onClick={createRound}>Создать раунд</button>}
      <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
        {rounds.map((r) => (
          <RoundCard key={r.id} round={r} />
        ))}
      </div>
    </div>
  )
}


