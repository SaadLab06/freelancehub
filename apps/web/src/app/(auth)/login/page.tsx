import { AuthLayout } from '@/components/ui/AuthLayout'
import { LoginForm } from '@/components/auth/LoginForm'

export default function LoginPage() {
  return (
    <AuthLayout
      title="Sign in to FreelanceHub"
      subtitle="Welcome back"
    >
      <LoginForm />
    </AuthLayout>
  )
}
