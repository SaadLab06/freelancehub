import KycReviewQueue from '@/components/admin/KycReviewQueue'

export const metadata = {
  title: 'KYC Review Queue — Admin',
}

export default function AdminKycPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-neutral-900 mb-6">KYC Review Queue</h1>
      <KycReviewQueue />
    </div>
  )
}
