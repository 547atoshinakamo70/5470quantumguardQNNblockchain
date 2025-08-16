import { create } from 'zustand'
import type { Web3State } from '../lib/web3'

type AppState = Web3State & {
  setWeb3: (s: Partial<Web3State>) => void
  apiBase: string
  setApiBase: (v: string) => void
}

export const useApp = create<AppState>((set) => ({
  provider: null, signer: null, account: '', chainId: null,
  setWeb3: (s) => set(s),
  apiBase: (import.meta as any).env.VITE_API_BASE || 'http://localhost:5000',
  setApiBase: (v) => set({ apiBase: v })
}))
