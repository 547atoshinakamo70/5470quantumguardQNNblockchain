import { Link, Route, Switch } from 'wouter'
import Dashboard from './pages/Dashboard'
import Wallet from './pages/Wallet'
import Send from './pages/Send'
import MPCWallet from './pages/MPCWallet'
import QNN from './pages/QNN'
import Settings from './pages/Settings'
import Layout from './components/Layout'

export default function App() {
  return (
    <Layout
      nav={
        <>
          <Link href="/">Overview</Link>
          <Link href="/wallet">Wallet</Link>
          <Link href="/send">Send</Link>
          <Link href="/mpc">MPC</Link>
          <Link href="/qnn">QNN</Link>
          <Link href="/settings">Settings</Link>
        </>
      }
    >
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/wallet" component={Wallet} />
        <Route path="/send" component={Send} />
        <Route path="/mpc" component={MPCWallet} />
        <Route path="/qnn" component={QNN} />
        <Route path="/settings" component={Settings} />
      </Switch>
    </Layout>
  )
}
