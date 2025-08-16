import { useQuery } from '@tanstack/react-query'
import { useApp } from '../store/app'

export default function Dashboard() {
  const api = useApp(s => s.apiBase)

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: async () => (await fetch(`${api}/health`)).json(),
    refetchInterval: 8000
  })

  const { data: multi } = useQuery({
    queryKey: ['multi'],
    queryFn: async () => (await fetch(`${api}/api/wallet/multi-currency`)).json(),
    refetchInterval: 8000
  })

  return (
    <>
      <div className="kpis">
        <div className="card">
          <div>Network</div>
          <div style={{fontSize:22, fontWeight:800}}>{health?.p2p ?? '—'}</div>
          <div className="mono">{JSON.stringify(health)}</div>
        </div>
        <div className="card">
          <div>QNN</div>
          <div style={{fontSize:22, fontWeight:800}}>{health?.qnn ?? '—'}</div>
          <div className="mono">status</div>
        </div>
        <div className="card">
          <div>Wallet</div>
          <div style={{fontSize:22, fontWeight:800}}>{multi ? 'Multi-asset' : '—'}</div>
          <div className="mono">BTC/ETH/USDT/USDC</div>
        </div>
        <div className="card">
          <div>PWA</div>
          <div style={{fontSize:22, fontWeight:800}}>Ready</div>
          <div className="mono">offline cache</div>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Assets</h3>
          <div className="hr"></div>
          <pre className="mono" style={{whiteSpace:'pre-wrap'}}>
            {JSON.stringify(multi, null, 2)}
          </pre>
        </div>
        <div className="card">
          <h3>Activity</h3>
          <div className="hr"></div>
          <div className="mono">No recent activity.</div>
        </div>
      </div>
    </>
  )
}
