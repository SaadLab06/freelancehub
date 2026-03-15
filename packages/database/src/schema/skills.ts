import { pgTable, uuid, text } from 'drizzle-orm/pg-core'

export const skills = pgTable('skills', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  category: text('category'),
})
