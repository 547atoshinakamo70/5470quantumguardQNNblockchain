import { useApp } from '../store/app'
import { switchNetwork, connect } from '../lib/web3'

export default function Settings() {
  const { apiBase, setApiBase, provider, setWeb3 } = useApp()

  const onConnect = async () => setWeb3(await connect())

  const onSwitch = async () => {
    if (!provider) return alert('Connect first')
    await switchNetwork(provider, {
      chainId: '0xaa36a7', // Sepolia
      rpcUrl: 'https://sepolia.infura.io/v3/your-id',
      name: 'Sepolia',
      currency: 'ETH',
      explorer: 'https://sepolia.etherscan.io'
    })
    alert('Switched to Sepolia')
  }

  return (
    <div className="card">
      <h3>Settings</h3>
      <div className="hr"></div>
      <div style={{display:'grid', gridTemplateColumns:'1fr 140px', gap:8}}>
        <input className="input" value={apiBase} onChange={e=>setApiBase(e.target.value)} />
        <button className="btn secondary" onClick={onConnect}>Connect</button>
      </div>
      <div style={{marginTop:10}}>
        <button className="btn" onClick={onSwitch}>Switch to Sepolia</button>
      </div>
    </div>
  )
}
