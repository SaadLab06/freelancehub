/**
 * Returns the CloudFront CDN URL for a public file.
 * This is a pure string construction — no S3 API call is made.
 */
export function getPublicUrl(key: string): string {
  return `https://${process.env.CLOUDFRONT_DOMAIN}/${key}`
}
