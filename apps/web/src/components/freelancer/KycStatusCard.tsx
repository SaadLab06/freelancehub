import Link from 'next/link'
import type { KycDocument, KycSubmission } from '@freelancehub/database'

interface KycStatusCardProps {
  submission: KycSubmission | null
  documents: KycDocument[]
}

export default function KycStatusCard({ submission, documents }: KycStatusCardProps) {
  const status = submission?.status ?? null

  // Approved state
  if (status === 'approved') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
          {/* Checkmark icon */}
          <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p className="font-semibold text-green-800 text-lg">Identity Verified</p>
          <p className="text-green-700 text-sm mt-0.5">Your identity has been verified. You can apply to jobs.</p>
        </div>
      </div>
    )
  }

  // Pending review state
  if (status === 'pending_review') {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
          {/* Clock icon */}
          <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p className="font-semibold text-yellow-800 text-lg">Verification In Progress</p>
          <p className="text-yellow-700 text-sm mt-0.5">Your documents are being reviewed. We'll notify you when there's an update.</p>
        </div>
      </div>
    )
  }

  // Rejected state
  if (status === 'rejected') {
    const rejectionReason = submission?.admin_notes
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            {/* X circle icon */}
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="font-semibold text-red-800 text-lg">Verification Not Approved</p>
            {rejectionReason && (
              <p className="text-red-700 text-sm mt-1">{rejectionReason}</p>
            )}
            <p className="text-red-700 text-sm mt-1">You can resubmit your documents with the required corrections.</p>
          </div>
        </div>
        <div className="mt-4">
          <Link
            href="/freelancer/kyc"
            className="inline-block px-5 py-2.5 bg-orange-500 text-white rounded-lg font-semibold text-sm hover:bg-orange-600 transition-colors"
          >
            Resubmit &rarr;
          </Link>
        </div>
      </div>
    )
  }

  // More info requested state
  if (status === 'more_info_requested') {
    const checklist = submission?.admin_checklist ?? []
    const flaggedDocs = documents.filter(d => d.is_flagged)

    return (
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            {/* Warning icon */}
            <svg className="w-6 h-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="font-semibold text-orange-800 text-lg">Additional Information Required</p>
            <p className="text-orange-700 text-sm mt-1">Please update your documents based on the flagged issues below.</p>

            {checklist.length > 0 && (
              <ul className="mt-3 space-y-1">
                {checklist.map(item => (
                  <li key={item} className="flex items-center gap-2 text-sm text-orange-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
                    {formatChecklistItem(item)}
                  </li>
                ))}
              </ul>
            )}

            {flaggedDocs.length > 0 && (
              <ul className="mt-3 space-y-1">
                {flaggedDocs.map(doc => (
                  <li key={doc.id} className="text-sm text-orange-700">
                    <span className="font-medium capitalize">{doc.document_type.replace(/_/g, ' ')}</span>
                    {doc.flag_reason && <span>: {doc.flag_reason}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="mt-4">
          <Link
            href="/freelancer/kyc"
            className="inline-block px-5 py-2.5 bg-orange-500 text-white rounded-lg font-semibold text-sm hover:bg-orange-600 transition-colors"
          >
            Update Documents &rarr;
          </Link>
        </div>
      </div>
    )
  }

  // Draft state (started but not submitted)
  if (status === 'draft') {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            {/* Document icon */}
            <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-blue-800 text-lg">Continue Your Verification</p>
            <p className="text-blue-700 text-sm mt-0.5">You have an incomplete submission. Resume where you left off.</p>
          </div>
        </div>
        <Link
          href="/freelancer/kyc"
          className="flex-shrink-0 px-5 py-2.5 bg-green-500 text-white rounded-lg font-semibold text-sm hover:bg-green-600 transition-colors"
        >
          Resume Verification &rarr;
        </Link>
      </div>
    )
  }

  // Not started state (null)
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
          {/* ID card icon */}
          <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
          </svg>
        </div>
        <div>
          <p className="font-semibold text-blue-800 text-lg">Complete Your Identity Verification</p>
          <p className="text-blue-700 text-sm mt-0.5">Verify your identity to start applying for jobs.</p>
        </div>
      </div>
      <Link
        href="/freelancer/kyc"
        className="flex-shrink-0 px-5 py-2.5 bg-green-500 text-white rounded-lg font-semibold text-sm hover:bg-green-600 transition-colors"
      >
        Start Verification &rarr;
      </Link>
    </div>
  )
}

function formatChecklistItem(item: string): string {
  const labels: Record<string, string> = {
    blurry_photo: 'Photo is too blurry — please retake',
    expired_document: 'Document appears expired',
    selfie_mismatch: 'Selfie does not match ID photo',
    wrong_document: 'Wrong document type uploaded',
    unreadable_text: 'Text is not readable',
    name_mismatch: 'Name on document does not match account',
  }
  return labels[item] ?? item.replace(/_/g, ' ')
}
