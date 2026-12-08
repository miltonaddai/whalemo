import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Mail, Lock } from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { Seo } from '@/components/Seo'
import { Navbar } from '@/components/layout/Navbar'
import { AuthShell } from '@/components/layout/AuthShell'
import { Button } from '@/components/ui/button'
import { IconInput } from '@/components/ui/icon-input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/auth-context'
import { DASHBOARD_HOME_PATH, safeRedirect, SELECT_PLAN_PATH } from '@/lib/subscription-routes'
import { SUBSCRIPTIONS_ENABLED } from '@/lib/subscriptions-enabled'

export function SignupPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { signup, isDemo } = useAuth()
  const redirect = safeRedirect(searchParams.get('redirect'))
  const loginTo = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'
  const selectedPlan = searchParams.get('plan')
  const plan = selectedPlan === 'starter' || selectedPlan === 'pro' ? selectedPlan : undefined
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      const result = await signup(email, password, plan)
      if (result.type === 'confirm_email') {
        setInfo(result.message)
        return
      }
      // Came from a "Start for $X/month" button: continue to checkout.
      if (SUBSCRIPTIONS_ENABLED && plan) {
        navigate(`${SELECT_PLAN_PATH}?plan=${plan}&welcome=1`, { replace: true })
        return
      }
      // Otherwise the account is free: back to where they were, or into the app.
      navigate(redirect ?? DASHBOARD_HOME_PATH, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageLayout>
      <Seo title="Sign up" description="Create a WhaleMo account to follow smart money on Solana, BNB Chain and Robinhood Chain, get early-signal alerts and scan tokens before you buy." />
      <Navbar />
      <AuthShell
        title="Create your account"
        subtitle={isDemo ? 'Demo mode: use any email and password to explore the app.' : 'Start tracking on-chain activity in under a minute.'}
        footer={
          <>
            Already have an account?{' '}
            <Link to={loginTo} className="font-medium text-whalemo-teal hover:underline">
              Login
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="email">Email</Label>
            <IconInput
              id="email"
              icon={Mail}
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <IconInput
              id="password"
              icon={Lock}
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          {info && (
            <div className="space-y-3 text-center">
              <p className="text-whalemo-teal text-sm">{info}</p>
              <Button type="button" variant="outline" className="w-full" asChild>
                <Link to={loginTo}>Go to login</Link>
              </Button>
            </div>
          )}
          {error && <p className="text-whalemo-red text-sm text-center">{error}</p>}
          {!info && (
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creating account...' : 'Get Started'}
            </Button>
          )}
        </form>
      </AuthShell>
    </PageLayout>
  )
}
