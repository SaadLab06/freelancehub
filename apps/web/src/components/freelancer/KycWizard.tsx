'use client'
import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import type { KycDocument, KycDocumentType, KycSubmission, KycAdminChecklistItem } from '@freelancehub/database'

// ---- Admin checklist label mapping ----
const CHECKLIST_LABELS: Record<KycAdminChecklistItem, string> = {
  blurry_photo: 'Photo is blurry or unclear',
  expired_document: 'Document appears to be expired',
  selfie_mismatch: "Selfie doesn't match the ID photo",
  wrong_document: 'Wrong type of document uploaded',
  unreadable_text: 'Text on document is not readable',
  name_mismatch: "Name on document doesn't match profile",
}

// ---- Step configuration ----
type StepKey = 'national_id_front' | 'national_id_back' | 'selfie' | 'review'

interface DocumentStep {
  key: KycDocumentType
  title: string
  description: string
  isMobileCapture?: boolean
}

const DOCUMENT_STEPS: DocumentStep[] = [
  {
    key: 'national_id_front',
    title: 'National ID — Front',
    description: 'Upload a clear photo of the front of your national ID card.',
  },
  {
    key: 'national_id_back',
    title: 'National ID — Back',
    description: 'Upload a clear photo of the back of your national ID card.',
  },
  {
    key: 'selfie',
    title: 'Selfie Photo',
    description: 'Take a clear selfie holding your national ID next to your face. Make sure both your face and the ID are clearly visible.',
    isMobileCapture: true,
  },
]

// ---- Props ----
interface Props {
  initialSubmission: KycSubmission | null
  initialDocuments: KycDocument[]
}

// ---- Helpers ----
function getDocByType(docs: KycDocument[], type: KycDocumentType): KycDocument | undefined {
  return docs.find(d => d.document_type === type)
}

// ---- Component ----
export function KycWizard({ initialSubmission, initialDocuments }: Props) {
  const router = useRouter()
  const [submission, setSubmission] = useState<KycSubmission | null>(initialSubmission)
  const [documents, setDocuments] = useState<KycDocument[]>(initialDocuments)
  const [currentStep, setCurrentStep] = useState<number>(() => {
    // Resume from the first incomplete step
    if (!initialSubmission) return 0
    for (let i = 0; i < DOCUMENT_STEPS.length; i++) {
      if (!getDocByType(initialDocuments, DOCUMENT_STEPS[i].key)) return i
    }
    return 3 // review step
  })
  const [uploadingStep, setUploadingStep] = useState<KycDocumentType | null>(null)
  const [uploadError, setUploadError] = useState<string>('')
  const [submitError, setSubmitError] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const isResubmission = submission?.status === 'more_info_requested'
  const isPendingReview = submission?.status === 'pending_review'

  // ---- Document upload ----
  const handleFileChange = useCallback(async (
    e: React.ChangeEvent<HTMLInputElement>,
    docType: KycDocumentType
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadError('')
    setUploadingStep(docType)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('document_type', docType)

      const res = await fetch('/api/kyc/upload-document', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json() as { success?: boolean; document?: KycDocument; error?: string }

      if (!res.ok || !data.success || !data.document) {
        setUploadError(data.error || 'Upload failed. Please try again.')
        return
      }

      // Update documents state
      setDocuments(prev => {
        const filtered = prev.filter(d => d.document_type !== docType)
        return [...filtered, data.document!]
      })

      // If no submission yet, re-fetch status to get the created submission
      if (!submission) {
        const statusRes = await fetch('/api/kyc/status')
        const statusData = await statusRes.json() as { submission: KycSubmission | null; documents: KycDocument[] }
        if (statusData.submission) {
          setSubmission(statusData.submission)
        }
      }

      // Move to next step if on the current doc step
      const stepIndex = DOCUMENT_STEPS.findIndex(s => s.key === docType)
      if (stepIndex === currentStep && stepIndex < DOCUMENT_STEPS.length - 1) {
        setCurrentStep(stepIndex + 1)
      } else if (stepIndex === currentStep && stepIndex === DOCUMENT_STEPS.length - 1) {
        setCurrentStep(3) // review step
      }
    } catch {
      setUploadError('Network error. Please try again.')
    } finally {
      setUploadingStep(null)
      // Reset the file input so the same file can be re-uploaded
      if (fileInputRefs.current[docType]) {
        fileInputRefs.current[docType]!.value = ''
      }
    }
  }, [currentStep, submission])

  // ---- Submit ----
  const handleSubmit = useCallback(async () => {
    setSubmitError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/kyc/submit', { method: 'POST' })
      const data = await res.json() as { success?: boolean; submission?: KycSubmission; error?: string; missing?: string[] }

      if (!res.ok || !data.success) {
        setSubmitError(data.error || 'Submission failed. Please try again.')
        return
      }

      setSubmission(data.submission!)
      router.refresh()
    } catch {
      setSubmitError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }, [router])

  // ---- Pending review state ----
  if (isPendingReview) {
    return (
      <div className="bg-white rounded-xl shadow-card p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-heading mb-2">Your documents are being reviewed</h2>
        <p className="text-neutral-600 mb-6">Our team will review your identity documents and notify you within 1-2 business days.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {DOCUMENT_STEPS.map(step => {
            const doc = getDocByType(documents, step.key)
            return (
              <div key={step.key} className="border border-neutral-200 rounded-lg p-3 text-sm">
                <p className="font-medium text-heading mb-1">{step.title}</p>
                {doc ? (
                  <p className="text-green-600 text-xs">Uploaded</p>
                ) : (
                  <p className="text-neutral-400 text-xs">Not uploaded</p>
                )}
              </div>
            )
          })}
        </div>
        <Button variant="outline" onClick={() => router.push('/freelancer/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    )
  }

  // ---- Step indicators ----
  const steps: StepKey[] = ['national_id_front', 'national_id_back', 'selfie', 'review']
  const stepLabels = ['ID Front', 'ID Back', 'Selfie', 'Review']

  return (
    <div className="max-w-2xl mx-auto">
      {/* Resubmission banner */}
      {isResubmission && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-amber-800 mb-2">Action Required — Re-upload Flagged Documents</h3>
          {submission?.admin_notes && (
            <p className="text-sm text-amber-700 mb-3">{submission.admin_notes}</p>
          )}
          {(submission?.admin_checklist || []).length > 0 && (
            <ul className="space-y-1">
              {(submission?.admin_checklist || []).map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-amber-700">
                  <span className="w-2 h-2 bg-amber-500 rounded-full flex-shrink-0" />
                  {CHECKLIST_LABELS[item as KycAdminChecklistItem] || item}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Step indicators */}
      <div className="flex items-center mb-8">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep || (step !== 'review' && !!getDocByType(documents, step as KycDocumentType))
          const isActive = idx === currentStep
          return (
            <div key={step} className="flex items-center flex-1">
              <button
                type="button"
                onClick={() => setCurrentStep(idx)}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all flex-shrink-0
                  ${isActive ? 'bg-primary text-white shadow-md' : isCompleted ? 'bg-green-500 text-white' : 'bg-neutral-200 text-neutral-500'}`}
              >
                {isCompleted && !isActive ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                ) : idx + 1}
              </button>
              <span className={`ml-2 text-xs font-medium ${isActive ? 'text-primary' : isCompleted ? 'text-green-600' : 'text-neutral-400'}`}>
                {stepLabels[idx]}
              </span>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-3 ${idx < currentStep ? 'bg-green-400' : 'bg-neutral-200'}`} />
              )}
            </div>
          )
        })}
      </div>

      {/* Step content */}
      {currentStep < 3 ? (
        <DocumentStepPanel
          step={DOCUMENT_STEPS[currentStep]}
          document={getDocByType(documents, DOCUMENT_STEPS[currentStep].key)}
          isResubmission={isResubmission}
          isUploading={uploadingStep === DOCUMENT_STEPS[currentStep].key}
          uploadError={uploadingStep === DOCUMENT_STEPS[currentStep].key ? uploadError : ''}
          onFileChange={(e) => handleFileChange(e, DOCUMENT_STEPS[currentStep].key)}
          inputRef={(el) => { fileInputRefs.current[DOCUMENT_STEPS[currentStep].key] = el }}
          onNext={getDocByType(documents, DOCUMENT_STEPS[currentStep].key) ? () => setCurrentStep(prev => Math.min(prev + 1, 3)) : undefined}
          onBack={currentStep > 0 ? () => setCurrentStep(prev => prev - 1) : undefined}
        />
      ) : (
        <ReviewStep
          steps={DOCUMENT_STEPS}
          documents={documents}
          isResubmission={isResubmission}
          submitting={submitting}
          submitError={submitError}
          onSubmit={handleSubmit}
          onBack={() => setCurrentStep(2)}
          onGoToStep={(idx) => setCurrentStep(idx)}
        />
      )}
    </div>
  )
}

// ---- Document Step Panel ----
interface DocumentStepPanelProps {
  step: DocumentStep
  document: KycDocument | undefined
  isResubmission: boolean
  isUploading: boolean
  uploadError: string
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  inputRef: (el: HTMLInputElement | null) => void
  onNext?: () => void
  onBack?: () => void
}

function DocumentStepPanel({
  step,
  document,
  isResubmission,
  isUploading,
  uploadError,
  onFileChange,
  inputRef,
  onNext,
  onBack,
}: DocumentStepPanelProps) {
  const isFlagged = document?.is_flagged === true
  const isApproved = isResubmission && document && !isFlagged

  return (
    <div className="bg-white rounded-xl shadow-card p-6">
      <h2 className="text-xl font-bold text-heading mb-1">{step.title}</h2>
      <p className="text-sm text-neutral-600 mb-5">{step.description}</p>

      {/* Approved badge for resubmission unflagged docs */}
      {isApproved && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-4">
          <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm font-medium text-green-700">This document was approved — no action required</span>
        </div>
      )}

      {/* Flagged warning */}
      {isFlagged && document.flag_reason && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-4">
          <svg className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-sm font-medium text-amber-700">This document needs to be re-uploaded</p>
            <p className="text-xs text-amber-600 mt-0.5">{document.flag_reason}</p>
          </div>
        </div>
      )}

      {/* Uploaded preview */}
      {document && (
        <div className="mb-4 border border-neutral-200 rounded-lg p-3 flex items-center gap-3">
          <div className="w-12 h-12 bg-neutral-100 rounded flex items-center justify-center flex-shrink-0">
            {document.mime_type.startsWith('image/') ? (
              <svg className="w-6 h-6 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-heading truncate">{document.file_name}</p>
            <p className="text-xs text-neutral-500">{(document.file_size / 1024).toFixed(0)} KB</p>
          </div>
          <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      {/* Upload area — show for all steps unless approved in resubmission mode */}
      {!isApproved && (
        <div className="mb-5">
          <label className={`block border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
            ${isFlagged ? 'border-amber-300 hover:border-amber-400 bg-amber-50' : 'border-neutral-200 hover:border-primary bg-neutral-50 hover:bg-primary/5'}`}>
            <input
              ref={inputRef}
              type="file"
              accept={step.isMobileCapture ? 'image/*' : 'image/jpeg,image/png,image/webp,application/pdf'}
              {...(step.isMobileCapture ? { capture: 'user' } : {})}
              onChange={onFileChange}
              className="sr-only"
              disabled={isUploading}
            />
            {isUploading ? (
              <div className="flex flex-col items-center gap-2">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span className="text-sm text-primary font-medium">Uploading...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <svg className="w-8 h-8 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span className="text-sm font-medium text-neutral-700">
                  {document ? 'Replace document' : 'Click to upload'}
                </span>
                <span className="text-xs text-neutral-500">
                  {step.isMobileCapture ? 'Photo (JPEG, PNG, WebP) — max 10MB' : 'JPEG, PNG, WebP, or PDF — max 10MB'}
                </span>
              </div>
            )}
          </label>
        </div>
      )}

      {uploadError && (
        <p className="text-sm text-red-600 mb-4">{uploadError}</p>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-3">
        <div>
          {onBack && (
            <Button variant="ghost" onClick={onBack} disabled={isUploading}>
              Back
            </Button>
          )}
        </div>
        <div>
          {onNext && (
            <Button onClick={onNext} disabled={isUploading}>
              Continue
            </Button>
          )}
          {!onNext && !isApproved && !document && (
            <p className="text-xs text-neutral-500">Upload document to continue</p>
          )}
          {(isApproved || (document && !onNext)) && (
            <Button onClick={() => {}} disabled>
              Continue
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// ---- Review Step ----
interface ReviewStepProps {
  steps: DocumentStep[]
  documents: KycDocument[]
  isResubmission: boolean
  submitting: boolean
  submitError: string
  onSubmit: () => void
  onBack: () => void
  onGoToStep: (idx: number) => void
}

function ReviewStep({
  steps,
  documents,
  isResubmission,
  submitting,
  submitError,
  onSubmit,
  onBack,
  onGoToStep,
}: ReviewStepProps) {
  const allUploaded = steps.every(s => getDocByType(documents, s.key))

  return (
    <div className="bg-white rounded-xl shadow-card p-6">
      <h2 className="text-xl font-bold text-heading mb-1">Review & Submit</h2>
      <p className="text-sm text-neutral-600 mb-5">
        {isResubmission
          ? 'Review your documents below and submit for re-review.'
          : 'All 3 documents must be uploaded before you can submit.'}
      </p>

      <div className="space-y-3 mb-6">
        {steps.map((step, idx) => {
          const doc = getDocByType(documents, step.key)
          return (
            <div key={step.key} className={`flex items-center gap-3 p-3 rounded-lg border
              ${doc ? 'border-green-200 bg-green-50' : 'border-neutral-200 bg-neutral-50'}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0
                ${doc ? 'bg-green-500' : 'bg-neutral-300'}`}>
                {doc ? (
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-heading">{step.title}</p>
                {doc ? (
                  <p className="text-xs text-neutral-500 truncate">{doc.file_name}</p>
                ) : (
                  <p className="text-xs text-red-500">Not uploaded</p>
                )}
              </div>
              {!doc && (
                <button
                  type="button"
                  onClick={() => onGoToStep(idx)}
                  className="text-xs text-primary font-medium hover:underline"
                >
                  Upload
                </button>
              )}
            </div>
          )
        })}
      </div>

      {submitError && (
        <p className="text-sm text-red-600 mb-4">{submitError}</p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={onBack} disabled={submitting}>
          Back
        </Button>
        <Button
          onClick={onSubmit}
          disabled={!allUploaded || submitting}
          loading={submitting}
        >
          {isResubmission ? 'Resubmit for Review' : 'Submit for Review'}
        </Button>
      </div>

      {!allUploaded && (
        <p className="text-xs text-neutral-500 text-center mt-3">
          Upload all 3 documents to enable submission
        </p>
      )}
    </div>
  )
}
