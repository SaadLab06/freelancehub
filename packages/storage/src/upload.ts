import { PutObjectCommand } from '@aws-sdk/client-s3'
import { getS3Client, S3_BUCKETS } from './client'

export interface UploadFileParams {
  bucket: 'public' | 'private'
  key: string
  body: Buffer | ArrayBuffer
  contentType: string
}

export async function uploadFile(params: UploadFileParams): Promise<void> {
  const { bucket, key, body, contentType } = params
  const bucketName = S3_BUCKETS[bucket]

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: body instanceof ArrayBuffer ? Buffer.from(body) : body,
    ContentType: contentType,
  })

  await getS3Client().send(command)
}
