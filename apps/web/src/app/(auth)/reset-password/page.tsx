import { AuthLayout } from '@/components/ui/AuthLayout'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email to receive a reset link"
    >
      <ResetPasswordForm mode="request" />
    </AuthLayout>
  )
}
