import { NextResponse } from 'next/server'
import { getPresignedUrl } from '@freelancehub/storage'
import { getCurrentUser } from '@/lib/auth/session'
import { db, getUserRole, getKycDocuments } from '@freelancehub/database'
import type { KycDocumentResult } from '@freelancehub/database'

export type KycDocumentWithSignedUrl = KycDocumentResult & {
  signed_url: string
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (userRole?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const documents = await getKycDocuments(db, { submissionId: id })

  // Generate S3 presigned URLs (1 hour expiry) for each document
  const documentsWithUrls: KycDocumentWithSignedUrl[] = await Promise.all(
    documents.map(async (doc) => {
      try {
        const signedUrl = await getPresignedUrl({ bucket: 'private', key: doc.storage_path, expiresIn: 3600 })
        return { ...doc, signed_url: signedUrl }
      } catch {
        return { ...doc, signed_url: '' }
      }
    })
  )

  return NextResponse.json({ documents: documentsWithUrls })
}
