import { useApp } from '../store/app'
import { connect } from '../lib/web3'

export default function Wallet() {
  const { account, setWeb3 } = useApp()
  const onConnect = async () => {
    try {
      const w = await connect()
      setWeb3(w)
    } catch (e: any) {
      alert(e.message || 'Connect error')
    }
  }

  return (
    <div className="card">
      <h3>Wallet</h3>
      <div className="hr"></div>
      {account ? (
        <div>
          <div>Connected:</div>
          <div className="mono">{account}</div>
        </div>
      ) : (
        <button className="btn" onClick={onConnect}>Connect</button>
      )}
    </div>
  )
}
