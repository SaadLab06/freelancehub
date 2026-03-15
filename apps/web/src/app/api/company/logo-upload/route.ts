import { NextResponse } from 'next/server'
import { uploadFile, getPublicUrl, deleteFiles } from '@freelancehub/storage'
import { getCurrentUser } from '@/lib/auth/session'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await request.formData()
  const file = formData.get('logo') as File | null

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'File must be JPEG, PNG, WebP, or GIF' }, { status: 400 })
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File must be smaller than 5MB' }, { status: 400 })
  }

  const ext = file.name.split('.').pop() || 'jpg'
  const key = `avatars/${user.id}/company-logo.${ext}`

  // Remove existing logo first (ignore error if not found)
  await deleteFiles({ bucket: 'public', keys: [key] })

  const buffer = Buffer.from(await file.arrayBuffer())
  await uploadFile({ bucket: 'public', key, body: buffer, contentType: file.type })

  const publicUrl = getPublicUrl(key)

  return NextResponse.json({ url: publicUrl })
}
