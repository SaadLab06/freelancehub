import Link from 'next/link'
import { ReactNode } from 'react'

interface AuthLayoutProps {
  children: ReactNode
  title: string
  subtitle?: string
  heroContent?: ReactNode
}

export function AuthLayout({ children, title, subtitle, heroContent }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex">
      {/* Left: Hero panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-secondary flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-secondary via-secondary-light to-primary opacity-90" />
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold text-white">FreelanceHub</span>
          </Link>
        </div>
        <div className="relative z-10 text-white">
          {heroContent || (
            <>
              <h2 className="text-4xl font-bold mb-4 leading-tight">
                Hire verified Maghreb freelancers
              </h2>
              <p className="text-primary-light text-lg">
                Every freelancer is KYC-verified before they can apply to your jobs.
              </p>
            </>
          )}
        </div>
        <div className="relative z-10 text-primary-light text-sm">
          &copy; {new Date().getFullYear()} FreelanceHub. All rights reserved.
        </div>
      </div>

      {/* Right: Form panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-neutral-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link href="/" className="flex justify-center mb-8 lg:hidden">
            <span className="text-2xl font-bold text-secondary">FreelanceHub</span>
          </Link>

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-heading">{title}</h1>
            {subtitle && <p className="mt-2 text-neutral-600 text-sm">{subtitle}</p>}
          </div>

          <div className="bg-white rounded-xl shadow-card p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
