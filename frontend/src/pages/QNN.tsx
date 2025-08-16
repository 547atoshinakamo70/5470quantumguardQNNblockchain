import { useQuery, useMutation } from '@tanstack/react-query'
import { useApp } from '../store/app'

export default function QNN({ }) {
  const api = useApp(s=>s.apiBase)

  const { data: analytics } = useQuery({
    queryKey: ['qnn-analytics'],
    queryFn: async () => (await fetch(`${api}/api/qnn/analytics`)).json(),
    refetchInterval: 8000
  })

  const validate = useMutation({
    mutationFn: async () => {
      const r = await fetch(`${api}/api/qnn/validate`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ payload: '0x' }) })
      return r.json()
    }
  })

  return (
    <div className="grid2">
      <div className="card">
        <h3>QNN Analytics</h3>
        <div className="hr"></div>
        <pre className="mono">{JSON.stringify(analytics,null,2)}</pre>
      </div>
      <div className="card">
        <h3>Validate Sample</h3>
        <div className="hr"></div>
        <button className="btn" onClick={()=>validate.mutate()}>Run Validation</button>
        <pre className="mono" style={{marginTop:8}}>{validate.data ? JSON.stringify(validate.data,null,2) : '—'}</pre>
      </div>
    </div>
  )
}
