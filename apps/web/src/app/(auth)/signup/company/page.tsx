import { AuthLayout } from '@/components/ui/AuthLayout'
import { CompanySignupForm } from '@/components/auth/CompanySignupForm'

export default function CompanySignupPage() {
  return (
    <AuthLayout
      title="Create your company account"
      subtitle="Post jobs and hire verified Algerian freelancers"
      heroContent={
        <>
          <h2 className="text-4xl font-bold mb-4 leading-tight">Find talent you can trust</h2>
          <p className="text-primary-light text-lg">Every freelancer is identity-verified before applying.</p>
        </>
      }
    >
      <CompanySignupForm />
    </AuthLayout>
  )
}
