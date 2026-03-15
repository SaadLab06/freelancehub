import { MeiliSearch } from 'meilisearch'

const host = process.env.MEILISEARCH_HOST
const apiKey = process.env.MEILISEARCH_API_KEY

let client: MeiliSearch | null = null

if (!host || !apiKey) {
  console.warn(
    '[Meilisearch] MEILISEARCH_HOST or MEILISEARCH_API_KEY not set. ' +
    'Search will fall back to Supabase ILIKE queries.'
  )
} else {
  client = new MeiliSearch({ host, apiKey })
}

export default client
