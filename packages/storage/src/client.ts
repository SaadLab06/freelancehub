import { S3Client } from '@aws-sdk/client-s3'

let _s3Client: S3Client | null = null

export function getS3Client(): S3Client {
  if (!_s3Client) {
    _s3Client = new S3Client({
      region: process.env.AWS_REGION!,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    })
  }
  return _s3Client
}

// Lazy singleton — resolved on first use so env vars are read at runtime not module load
export const s3Client = new Proxy({} as S3Client, {
  get(_target, prop) {
    return (getS3Client() as unknown as Record<string | symbol, unknown>)[prop]
  },
})

export const S3_BUCKETS = {
  public: process.env.S3_BUCKET_PUBLIC!,   // avatars, logos, portfolio
  private: process.env.S3_BUCKET_PRIVATE!, // kyc-documents
} as const
