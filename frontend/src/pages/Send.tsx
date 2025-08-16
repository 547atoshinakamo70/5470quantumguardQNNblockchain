import { useState } from 'react'
import { useApp } from '../store/app'
import { sendTx } from '../lib/web3'

export default function Send() {
  const { signer } = useApp()
  const [to, setTo] = useState('')
  const [value, setValue] = useState('0.001')
  const [data, setData] = useState('0x')

  const onSend = async () => {
    if (!signer) return alert('Connect first')
    try {
      const rec = await sendTx(signer, to, value, data as any)
      alert(`Tx mined: ${rec?.hash}`)
    } catch (e:any) {
      alert(e.message || 'Send error')
    }
  }

  return (
    <div className="card">
      <h3>Send</h3>
      <div className="hr"></div>
      <div className="grid2">
        <input className="input" placeholder="To" value={to} onChange={e=>setTo(e.target.value)} />
        <input className="input" placeholder="Value (ETH)" value={value} onChange={e=>setValue(e.target.value)} />
      </div>
      <div style={{marginTop:8}}>
        <input className="input mono" placeholder="Data (0x…)" value={data} onChange={e=>setData(e.target.value)} />
      </div>
      <div style={{marginTop:12}}>
        <button className="btn" onClick={onSend}>Send</button>
      </div>
    </div>
  )
}
