'use client'

import { useState, useEffect, useCallback } from 'react'
import type { KycAdminChecklistItem } from '@freelancehub/database'
import type { KycSubmissionWithFreelancer } from '@/app/api/admin/kyc/route'
import type { KycDocumentWithSignedUrl } from '@/app/api/admin/kyc/[id]/documents/route'

const CHECKLIST_OPTIONS: { key: KycAdminChecklistItem; label: string }[] = [
  { key: 'blurry_photo', label: 'Photo is blurry or unclear' },
  { key: 'expired_document', label: 'Document appears to be expired' },
  { key: 'selfie_mismatch', label: "Selfie doesn't match the ID photo" },
  { key: 'wrong_document', label: 'Wrong type of document uploaded' },
  { key: 'unreadable_text', label: 'Text on document is not readable' },
  { key: 'name_mismatch', label: "Name on document doesn't match profile" },
]

const DOCUMENT_LABELS: Record<string, string> = {
  national_id_front: 'National ID — Front',
  national_id_back: 'National ID — Back',
  selfie: 'Selfie',
}

type ActionTab = 'approve' | 'reject' | 'request_more_info'

interface Props {
  submission: KycSubmissionWithFreelancer
  onClose: () => void
  onComplete: () => void
}

function DocumentViewer({ doc }: { doc: KycDocumentWithSignedUrl }) {
  const [expanded, setExpanded] = useState(false)
  const isImage = doc.mime_type.startsWith('image/')

  return (
    <div className="rounded-lg border border-neutral-200 overflow-hidden">
      <div className="bg-neutral-50 px-3 py-2 flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-600">
          {DOCUMENT_LABELS[doc.document_type] || doc.document_type}
        </span>
        {doc.is_flagged && (
          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
            Flagged
          </span>
        )}
      </div>
      <div className="p-2">
        {doc.signed_url ? (
          <>
            {isImage ? (
              <div
                className="cursor-pointer"
                onClick={() => setExpanded(!expanded)}
              >
                <img
                  src={doc.signed_url}
                  alt={DOCUMENT_LABELS[doc.document_type] || doc.document_type}
                  className={`rounded object-contain w-full transition-all ${
                    expanded ? 'max-h-[500px]' : 'max-h-36'
                  }`}
                />
                <p className="text-xs text-neutral-400 text-center mt-1">
                  {expanded ? 'Click to collapse' : 'Click to expand'}
                </p>
              </div>
            ) : (
              <a
                href={doc.signed_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-secondary hover:underline py-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                View Document (PDF)
              </a>
            )}
          </>
        ) : (
          <div className="h-24 flex items-center justify-center text-neutral-400 text-sm">
            Document unavailable
          </div>
        )}
      </div>
    </div>
  )
}

export default function KycReviewModal({ submission, onClose, onComplete }: Props) {
  const [documents, setDocuments] = useState<KycDocumentWithSignedUrl[]>([])
  const [docsLoading, setDocsLoading] = useState(true)
  const [docsError, setDocsError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<ActionTab>('approve')
  const [rejectionReason, setRejectionReason] = useState('')
  const [checklist, setChecklist] = useState<KycAdminChecklistItem[]>([])
  const [infoNotes, setInfoNotes] = useState('')
  const [flaggedDocuments, setFlaggedDocuments] = useState<Record<string, boolean>>({})

  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const fetchDocuments = useCallback(async () => {
    setDocsLoading(true)
    setDocsError(null)
    try {
      const res = await fetch(`/api/admin/kyc/${submission.id}/documents`)
      if (!res.ok) {
        const body = await res.json() as { error: string }
        throw new Error(body.error || 'Failed to load documents')
      }
      const data = await res.json() as { documents: KycDocumentWithSignedUrl[] }
      setDocuments(data.documents)
    } catch (err) {
      setDocsError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setDocsLoading(false)
    }
  }, [submission.id])

  useEffect(() => {
    void fetchDocuments()
  }, [fetchDocuments])

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  const toggleChecklist = (item: KycAdminChecklistItem) => {
    setChecklist(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    )
  }

  const toggleDocumentFlag = (docType: string) => {
    setFlaggedDocuments(prev => ({ ...prev, [docType]: !prev[docType] }))
  }

  const handleSubmit = async () => {
    if (activeTab === 'reject' && !rejectionReason.trim()) {
      showToast('error', 'Please provide a rejection reason.')
      return
    }
    if (activeTab === 'request_more_info' && checklist.length === 0) {
      showToast('error', 'Please select at least one issue from the checklist.')
      return
    }

    setSubmitting(true)
    try {
      const body = (() => {
        if (activeTab === 'approve') {
          return { action: 'approve' }
        }
        if (activeTab === 'reject') {
          return { action: 'reject', notes: rejectionReason.trim() }
        }
        // request_more_info
        const flaggedDocs = Object.entries(flaggedDocuments)
          .filter(([, flagged]) => flagged)
          .map(([docType]) => ({
            document_type: docType,
            flag_reason: checklist.join(', '),
          }))
        return {
          action: 'request_more_info',
          checklist,
          notes: infoNotes.trim() || undefined,
          flagged_documents: flaggedDocs,
        }
      })()

      const res = await fetch(`/api/admin/kyc/${submission.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const errBody = await res.json() as { error: string }
        throw new Error(errBody.error || 'Review action failed')
      }

      const actionLabels: Record<ActionTab, string> = {
        approve: 'Submission approved successfully.',
        reject: 'Submission rejected.',
        request_more_info: 'More info requested from freelancer.',
      }
      showToast('success', actionLabels[activeTab])

      // Brief delay to show toast before closing
      setTimeout(() => {
        onComplete()
      }, 1000)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-60 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all ${
          toast.type === 'success'
            ? 'bg-green-600 text-white'
            : 'bg-red-600 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              Review KYC — {submission.freelancer.full_name || 'Unknown'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Submitted:{' '}
              {submission.submitted_at
                ? new Date(submission.submitted_at).toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : '—'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-md text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 min-h-full">
            {/* Left: Document viewer */}
            <div className="border-r border-neutral-200 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-neutral-700 mb-2">Documents</h3>

              {docsLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {docsError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                  {docsError}
                </div>
              )}

              {!docsLoading && !docsError && documents.length === 0 && (
                <div className="bg-neutral-50 rounded-lg p-6 text-center text-neutral-400 text-sm">
                  No documents uploaded yet
                </div>
              )}

              {!docsLoading && documents.map(doc => (
                <DocumentViewer key={doc.id} doc={doc} />
              ))}
            </div>

            {/* Right: Action section */}
            <div className="p-5">
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Review Action</h3>

              {/* Action tabs */}
              <div className="flex gap-1 mb-4 bg-neutral-100 rounded-lg p-1">
                {([
                  { key: 'approve', label: 'Approve' },
                  { key: 'reject', label: 'Reject' },
                  { key: 'request_more_info', label: 'More Info' },
                ] as { key: ActionTab; label: string }[]).map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-colors ${
                      activeTab === tab.key
                        ? tab.key === 'approve'
                          ? 'bg-green-600 text-white'
                          : tab.key === 'reject'
                            ? 'bg-red-600 text-white'
                            : 'bg-orange-500 text-white'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Approve tab */}
              {activeTab === 'approve' && (
                <div className="space-y-3">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-800">
                      This will verify the freelancer&apos;s identity. They will be able to apply for jobs.
                    </p>
                  </div>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="w-full py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {submitting && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    Approve KYC Submission
                  </button>
                </div>
              )}

              {/* Reject tab */}
              {activeTab === 'reject' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Rejection Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                      placeholder="Explain why this submission is being rejected..."
                      rows={4}
                      className="w-full text-sm border border-neutral-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-400"
                    />
                  </div>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || !rejectionReason.trim()}
                    className="w-full py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {submitting && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    Reject Submission
                  </button>
                </div>
              )}

              {/* Request More Info tab */}
              {activeTab === 'request_more_info' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-neutral-700 mb-2">
                      Issues to address <span className="text-red-500">*</span>
                    </p>
                    <div className="space-y-2">
                      {CHECKLIST_OPTIONS.map(opt => (
                        <label key={opt.key} className="flex items-start gap-2.5 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={checklist.includes(opt.key)}
                            onChange={() => toggleChecklist(opt.key)}
                            className="mt-0.5 rounded border-neutral-300 text-orange-500 focus:ring-orange-500/20"
                          />
                          <span className="text-sm text-neutral-700 group-hover:text-neutral-900">
                            {opt.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Per-document flagging */}
                  {documents.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-neutral-700 mb-2">Flag specific documents</p>
                      <div className="space-y-2">
                        {documents.map(doc => (
                          <label key={doc.id} className="flex items-center gap-2.5 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={!!flaggedDocuments[doc.document_type]}
                              onChange={() => toggleDocumentFlag(doc.document_type)}
                              className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500/20"
                            />
                            <span className="text-sm text-neutral-700 group-hover:text-neutral-900">
                              {DOCUMENT_LABELS[doc.document_type] || doc.document_type}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Additional notes (optional)
                    </label>
                    <textarea
                      value={infoNotes}
                      onChange={e => setInfoNotes(e.target.value)}
                      placeholder="Any additional guidance for the freelancer..."
                      rows={3}
                      className="w-full text-sm border border-neutral-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400"
                    />
                  </div>

                  <button
                    onClick={handleSubmit}
                    disabled={submitting || checklist.length === 0}
                    className="w-full py-2.5 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {submitting && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    Request More Information
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
