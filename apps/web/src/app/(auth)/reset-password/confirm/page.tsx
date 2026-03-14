import { AuthLayout } from '@/components/ui/AuthLayout'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'

export default function ResetPasswordConfirmPage() {
  return (
    <AuthLayout
      title="Set new password"
      subtitle="Choose a strong password for your account"
    >
      <ResetPasswordForm mode="confirm" />
    </AuthLayout>
  )
}
