import { Link } from 'react-router-dom'

type Round = { id: string; startAt: string; endAt: string; totalPoints: number }

interface RoundCardProps {
  round: Round
}

export function RoundCard({ round }: RoundCardProps) {
  function getStatus(): string {
    const now = Date.now()
    const start = new Date(round.startAt).getTime()
    const end = new Date(round.endAt).getTime()
    if (now < start) return 'Cooldown'
    if (now >= start && now < end) return 'Активен'
    return 'Завершен'
  }

  return (
    <div style={{ border: '1px solid #ccc', borderRadius: 8, padding: 12 }}>
      <div>
        ● Round ID: <Link to={`/rounds/${round.id}`}>{round.id}</Link>
      </div>
      <div>Start: {new Date(round.startAt).toLocaleString()}</div>
      <div>End: {new Date(round.endAt).toLocaleString()}</div>
      <div style={{ marginTop: 8 }}>Статус: {getStatus()}</div>
    </div>
  )
}

