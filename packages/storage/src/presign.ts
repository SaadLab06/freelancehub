import { GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { getS3Client, S3_BUCKETS } from './client'

export interface GetPresignedUrlParams {
  bucket: 'public' | 'private'
  key: string
  /** Expiry in seconds. Defaults to 3600 (1 hour), matching previous Supabase signed URL expiry. */
  expiresIn?: number
}

export async function getPresignedUrl(params: GetPresignedUrlParams): Promise<string> {
  const { bucket, key, expiresIn = 3600 } = params
  const bucketName = S3_BUCKETS[bucket]

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  })

  return getSignedUrl(getS3Client(), command, { expiresIn })
}
