import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api/client'
import { Header } from '../components/Header'

type RoundInfo = {
  round: { id: string; startAt: string; endAt: string; totalPoints: number }
  my: { taps: number; points: number }
  winner: { userId: string; username: string; points: number } | null
}

export function RoundPage() {
  const { id } = useParams()
  const [data, setData] = useState<RoundInfo | null>(null)
  const [now, setNow] = useState<number>(Date.now())

  async function load() {
    if (!id) return
    const r = await api.get<RoundInfo>(`/rounds/${id}`).then((x) => x.data)
    setData(r)
  }

  useEffect(() => {
    void load()
  }, [id])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const status = useMemo(() => {
    if (!data) return ''
    const start = new Date(data.round.startAt).getTime()
    const end = new Date(data.round.endAt).getTime()
    if (now < start) return 'Cooldown'
    if (now >= start && now < end) return 'Активен'
    return 'Завершен'
  }, [data, now])

  const timeLeftText = useMemo(() => {
    if (!data) return ''
    const start = new Date(data.round.startAt).getTime()
    const end = new Date(data.round.endAt).getTime()
    const target = status === 'Cooldown' ? start : end
    const left = Math.max(0, Math.floor((target - now) / 1000))
    const mm = String(Math.floor(left / 60)).padStart(2, '0')
    const ss = String(left % 60).padStart(2, '0')
    return mm + ':' + ss
  }, [data, now, status])

  async function tap() {
    if (!id) return
    const res = await api.post<{ myPoints: number; myTaps: number }>(`/rounds/${id}/tap`).then((x) => x.data)
    setData((prev) => (prev ? { ...prev, my: { taps: res.myTaps, points: res.myPoints } } : prev))
  }

  if (!data) return null

  return (
    <div style={{ maxWidth: 720, margin: '24px auto', textAlign: 'center' }}>
      <Header />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
        <h3>Раунд</h3>
        <div>Статус: {status}</div>
      </div>
      <div style={{ margin: '24px 0' }}>
        <div style={{ fontSize: 48 }}>🦢</div>
      </div>
      {status === 'Активен' && (
        <button onClick={tap} style={{ padding: '12px 24px', fontSize: 18 }}>Тап</button>
      )}
      <div style={{ marginTop: 16 }}>
        {status === 'Активен' && <div>До конца осталось: {timeLeftText}</div>}
        {status === 'Cooldown' && <div>до начала раунда {timeLeftText}</div>}
        {status === 'Завершен' && (
          <div style={{ marginTop: 16 }}>
            <div>Всего: {data.round.totalPoints}</div>
            {data.winner && (
              <div>Победитель - {data.winner.username} {data.winner.points}</div>
            )}
          </div>
        )}
        <div style={{ marginTop: 8 }}>Мои очки - {data.my.points}</div>
      </div>
    </div>
  )
}



