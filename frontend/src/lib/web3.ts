import { ethers } from 'ethers'

export type Web3State = {
  provider: ethers.BrowserProvider | null
  signer: ethers.Signer | null
  account: string
  chainId: number | null
}

export async function connect(): Promise<Web3State> {
  const eth = (window as any).ethereum
  if (!eth) throw new Error('No Ethereum provider')
  const provider = new ethers.BrowserProvider(eth)
  await provider.send('eth_requestAccounts', [])
  const signer = await provider.getSigner()
  const account = await signer.getAddress()
  const net = await provider.getNetwork()
  return { provider, signer, account, chainId: Number(net.chainId) }
}

export async function switchNetwork(provider: ethers.BrowserProvider, params: { chainId: string; rpcUrl?: string; name?: string; currency?: string; explorer?: string }) {
  const { chainId, rpcUrl, name, currency, explorer } = params
  try {
    await (provider as any).send('wallet_switchEthereumChain', [{ chainId }])
  } catch (e: any) {
    if (e?.code === 4902 && rpcUrl) {
      await (provider as any).send('wallet_addEthereumChain', [{
        chainId, chainName: name || `Chain ${parseInt(chainId,16)}`,
        nativeCurrency: { name: currency || 'ETH', symbol: currency || 'ETH', decimals: 18 },
        rpcUrls: [rpcUrl], blockExplorerUrls: explorer ? [explorer] : []
      }])
    } else {
      throw e
    }
  }
}

export async function sendTx(signer: ethers.Signer, to: string, valueEth: string, data?: `0x${string}`) {
  const tx = await signer.sendTransaction({ to, value: ethers.parseEther(valueEth || '0'), data })
  return await tx.wait()
}

export async function signTypedDataV4(eth: any, account: string, typedData: object) {
  return await eth.request({
    method: 'eth_signTypedData_v4',
    params: [account, JSON.stringify(typedData)]
  })
}
