import Link from 'next/link'

/**
 * Subtle top banner shown to unverified freelancers on job listing pages.
 * NOT a modal, NOT session-blocking — just an informational amber bar.
 */
export default function KycGateBanner() {
  return (
    <div className="w-full bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {/* Info icon */}
        <svg
          className="w-4 h-4 text-amber-500 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-amber-700">
          Complete your identity verification to apply for jobs.
        </p>
      </div>
      <Link
        href="/freelancer/kyc"
        className="flex-shrink-0 text-xs font-semibold text-amber-700 underline hover:text-amber-800 whitespace-nowrap"
      >
        Verify now
      </Link>
    </div>
  )
}

/**
 * Apply button that is disabled with tooltip for unverified freelancers.
 * Renders a normal green button when KYC is verified.
 */
export function KycGateApplyButton({ isKycVerified }: { isKycVerified: boolean }) {
  if (isKycVerified) {
    return (
      <button
        className="px-4 py-2 bg-green-500 text-white rounded-lg font-semibold text-sm hover:bg-green-600 transition-colors"
      >
        Apply
      </button>
    )
  }

  return (
    <button
      disabled
      title="Complete KYC to apply"
      className="px-4 py-2 bg-neutral-200 text-neutral-400 rounded-lg font-semibold text-sm cursor-not-allowed"
    >
      Apply
    </button>
  )
}
