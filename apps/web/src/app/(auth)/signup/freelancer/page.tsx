import { AuthLayout } from '@/components/ui/AuthLayout'
import { FreelancerSignupForm } from '@/components/auth/FreelancerSignupForm'

export default function FreelancerSignupPage() {
  return (
    <AuthLayout
      title="Create your freelancer account"
      subtitle="Get hired by French companies — find remote opportunities"
      heroContent={
        <>
          <h2 className="text-4xl font-bold mb-4 leading-tight">Get hired by French companies</h2>
          <p className="text-primary-light text-lg">Complete your profile and KYC to apply to premium jobs.</p>
        </>
      }
    >
      <FreelancerSignupForm />
    </AuthLayout>
  )
}
