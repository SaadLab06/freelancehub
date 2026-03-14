import Link from 'next/link'
import { Button } from '@/components/ui/Button'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-secondary">
            FreelanceHub
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/auth/login" className="text-sm font-medium text-neutral-600 hover:text-secondary transition-colors">
              Sign In
            </Link>
            <Link href="/auth/signup/company">
              <Button size="sm">Post a Job</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-secondary to-primary py-24 px-6">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h1 className="text-5xl font-bold mb-6 leading-tight">
            Hire KYC-Verified<br />Maghreb Freelancers
          </h1>
          <p className="text-xl text-primary-light mb-12 max-w-2xl mx-auto">
            Every freelancer on FreelanceHub is identity-verified before they can apply to your job postings. No more uncertainty.
          </p>

          {/* Dual CTA — the core entry point to the two-role system */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/signup/company">
              <button className="px-8 py-4 bg-white text-secondary font-bold rounded-lg text-lg hover:bg-neutral-100 transition-colors shadow-card w-full sm:w-auto">
                I&apos;m Hiring
                <span className="block text-sm font-normal text-neutral-600 mt-0.5">Find verified talent</span>
              </button>
            </Link>
            <Link href="/auth/signup/freelancer">
              <button className="px-8 py-4 bg-primary text-white font-bold rounded-lg text-lg hover:bg-primary-dark transition-colors shadow-card border-2 border-primary-light w-full sm:w-auto">
                I&apos;m a Freelancer
                <span className="block text-sm font-normal text-primary-light mt-0.5">Find opportunities</span>
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Social proof / trust signals */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-neutral-600 text-sm font-medium uppercase tracking-wider mb-8">Why FreelanceHub</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '✓', title: 'KYC Verified', desc: 'Every freelancer verifies their identity before applying' },
              { icon: '🔒', title: 'Anonymous Companies', desc: 'Company identity protected until hire — prevent off-platform deals' },
              { icon: '🇫🇷', title: 'France + Maghreb', desc: 'Built for French businesses hiring Algerian talent' },
            ].map((item) => (
              <div key={item.title} className="p-6 rounded-xl border border-neutral-200 hover:shadow-card transition-shadow">
                <div className="text-3xl mb-3">{item.icon}</div>
                <h3 className="font-bold text-heading mb-2">{item.title}</h3>
                <p className="text-neutral-600 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
