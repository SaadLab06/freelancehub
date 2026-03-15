import { DeleteObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { getS3Client, S3_BUCKETS } from './client'

export interface DeleteFilesParams {
  bucket: 'public' | 'private'
  keys: string[]
}

export async function deleteFiles(params: DeleteFilesParams): Promise<void> {
  const { bucket, keys } = params

  // No-op for empty list
  if (keys.length === 0) return

  const bucketName = S3_BUCKETS[bucket]
  const client = getS3Client()

  if (keys.length === 1) {
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucketName,
          Key: keys[0],
        })
      )
    } catch (err: unknown) {
      // Silently ignore "not found" errors — matches previous Supabase behavior
      if (isNotFoundError(err)) return
      throw err
    }
    return
  }

  // Batch deletion for multiple keys
  try {
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucketName,
        Delete: {
          Objects: keys.map((key) => ({ Key: key })),
          Quiet: true, // suppress per-object success/error responses
        },
      })
    )
  } catch (err: unknown) {
    if (isNotFoundError(err)) return
    throw err
  }
}

function isNotFoundError(err: unknown): boolean {
  if (err instanceof Error) {
    return err.name === 'NoSuchKey' || err.name === 'NotFound'
  }
  return false
}
