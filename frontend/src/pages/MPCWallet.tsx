import React, { useMemo, useState } from 'react'
import { ethers } from 'ethers'
import { useApp } from '../store/app'
import MPCABI from '../abi/MPCWallet2of2.json'
import QNNABI from '../abi/QNN.json'

type Hex = `0x${string}`

export default function MPCWallet() {
  const { provider, signer, account } = useApp()
  const [mpcAddress, setMpcAddress] = useState('')
  const [qnnAddress, setQnnAddress] = useState('')
  const [to, setTo] = useState('0x0000000000000000000000000000000000000000')
  const [ethValue, setEthValue] = useState('0.00')
  const [nonce, setNonce] = useState(0)
  const [dataHex, setDataHex] = useState('0x')
  const [sig1, setSig1] = useState(''); const [sig2, setSig2] = useState('')
  const [offHash, setOffHash] = useState(''); const [onHash, setOnHash] = useState('')

  const mpc = useMemo(() => (provider && ethers.isAddress(mpcAddress))
    ? new ethers.Contract(mpcAddress, MPCABI as any, (signer as any) ?? provider) : null, [provider, signer, mpcAddress])

  const qnn = useMemo(() => (provider && ethers.isAddress(qnnAddress))
    ? new ethers.Contract(qnnAddress, QNNABI as any, (signer as any) ?? provider) : null, [provider, signer, qnnAddress])

  const getHashes = async () => {
    if (!mpc || !provider) return alert('Set MPC + connect wallet')
    const net = await provider.getNetwork()
    const valueWei = ethers.parseEther(ethValue || '0')
    const d = (dataHex && dataHex !== '') ? dataHex as Hex : '0x'
    const packed = ethers.AbiCoder.defaultAbiCoder().encode(
      ['uint256','address','address','uint256','bytes32','uint256'],
      [Number(net.chainId), mpcAddress, to, valueWei, ethers.keccak256(d as any), nonce]
    )
    setOffHash(ethers.keccak256(packed as Hex))
    const on = await (mpc as any).getMessageHash(to, valueWei, d, nonce)
    setOnHash(on)
  }

  const sign = async (slot: 1|2) => {
    if (!provider || !account) return alert('Connect wallet')
    if (!offHash) await getHashes()
    const eth = (window as any).ethereum
    const sig = await eth.request({ method:'personal_sign', params:[offHash, account] })
    slot===1 ? setSig1(sig) : setSig2(sig)
  }

  const execute = async () => {
    if (!mpc) return alert('Set MPC address')
    const valueWei = ethers.parseEther(ethValue || '0')
    const d = (dataHex && dataHex !== '') ? dataHex as Hex : '0x'
    const tx = await (mpc as any).execute(to, valueWei, d, nonce, sig1, sig2)
    const rec = await tx.wait()
    alert(`Executed: ${rec?.hash}`)
  }

  const qnnValidate = async () => {
    if (!qnn) return alert('Set QNN address')
    try {
      const r = await (qnn as any).qnnValidate(dataHex || '0x')
      alert(`qnnValidate → ok=${r[0]} score=${r[1]} qout=${r[2]}`)
    } catch {
      const r2 = await (qnn as any).verifyScore(dataHex || '0x')
      alert(`verifyScore → ok=${r2[0]} score=${r2[1]}`)
    }
  }

  return (
    <div className="card">
      <h3>MPC Wallet (2-of-2)</h3>
      <div className="hr"></div>
      <div className="grid2">
        <input className="input" placeholder="MPC contract" value={mpcAddress} onChange={(e)=>setMpcAddress(e.target.value)} />
        <input className="input" placeholder="QNN contract (optional)" value={qnnAddress} onChange={(e)=>setQnnAddress(e.target.value)} />
      </div>
      <div className="grid2" style={{marginTop:8}}>
        <input className="input" placeholder="To" value={to} onChange={(e)=>setTo(e.target.value)} />
        <input className="input" placeholder="Value (ETH)" value={ethValue} onChange={(e)=>setEthValue(e.target.value)} />
      </div>
      <div className="grid2" style={{marginTop:8}}>
        <input className="input" placeholder="Data 0x…" value={dataHex} onChange={(e)=>setDataHex(e.target.value)} />
        <input className="input" type="number" placeholder="Nonce" value={nonce} onChange={(e)=>setNonce(parseInt(e.target.value||'0'))} />
      </div>
      <div style={{marginTop:8}} className="mono">
        Off-hash: {offHash || '—'} <br />
        On-hash: {onHash || '—'}
      </div>
      <div style={{display:'flex', gap:8, marginTop:10}}>
        <button className="btn secondary" onClick={getHashes}>Get Hashes</button>
        <button className="btn secondary" onClick={()=>sign(1)}>Sign #1</button>
        <button className="btn secondary" onClick={()=>sign(2)}>Sign #2</button>
        <button className="btn" onClick={execute}>Execute</button>
      </div>

      <div className="hr" />
      <h3>QNN Validator</h3>
      <div style={{display:'flex', gap:8}}>
        <button className="btn" onClick={qnnValidate}>Validate (auto)</button>
      </div>
    </div>
  )
}
