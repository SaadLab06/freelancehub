'use client'

import { useState } from 'react'
import type { PortfolioProject, PortfolioAttachment } from '@freelancehub/database'

type ProjectWithAttachments = PortfolioProject & { portfolio_attachments: PortfolioAttachment[] }

interface PortfolioGalleryProps {
  projects: ProjectWithAttachments[]
}

export default function PortfolioGallery({ projects }: PortfolioGalleryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  if (projects.length === 0) return null

  function getCoverImage(project: ProjectWithAttachments): string | null {
    const firstImage = project.portfolio_attachments.find(a => a.attachment_type === 'image')
    return firstImage?.url ?? null
  }

  const expandedProject = expandedId ? projects.find(p => p.id === expandedId) ?? null : null

  return (
    <div>
      <h2 className="font-bold text-heading mb-4">Portfolio</h2>

      {/* Thumbnail grid: 3 columns desktop, 2 tablet, 1 mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map(project => {
          const cover = getCoverImage(project)
          return (
            <button
              key={project.id}
              onClick={() => setExpandedId(expandedId === project.id ? null : project.id)}
              className="text-left rounded-xl border border-neutral-200 overflow-hidden hover:shadow-md transition-shadow bg-white group"
            >
              {/* Cover thumbnail */}
              <div className="w-full h-40 bg-neutral-100 flex items-center justify-center relative overflow-hidden">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cover}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-neutral-400">
                    <span className="text-3xl">🗂️</span>
                    <span className="text-xs">No preview</span>
                  </div>
                )}
                {/* Expand indicator */}
                <div className="absolute top-2 right-2 bg-black/40 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                  {expandedId === project.id ? '−' : '+'}
                </div>
              </div>

              {/* Card footer */}
              <div className="p-3">
                <h3 className="font-semibold text-heading text-sm truncate">{project.title}</h3>
                {(project.skills ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {(project.skills ?? []).slice(0, 3).map(skill => (
                      <span key={skill} className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs">
                        {skill}
                      </span>
                    ))}
                    {(project.skills ?? []).length > 3 && (
                      <span className="px-2 py-0.5 text-neutral-400 text-xs">+{(project.skills ?? []).length - 3}</span>
                    )}
                  </div>
                )}
                <p className="text-xs text-neutral-400 mt-1.5">
                  {project.portfolio_attachments.length} attachment{project.portfolio_attachments.length !== 1 ? 's' : ''}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Expanded detail panel */}
      {expandedProject && (
        <div className="mt-4 bg-white rounded-xl border border-neutral-200 p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-heading">{expandedProject.title}</h3>
              {expandedProject.description && (
                <p className="text-neutral-600 mt-2 leading-relaxed">{expandedProject.description}</p>
              )}
              {(expandedProject.skills ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(expandedProject.skills ?? []).map(skill => (
                    <span key={skill} className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-sm font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setExpandedId(null)}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full border border-neutral-200 text-neutral-500 hover:bg-neutral-50 transition-colors"
            >
              ×
            </button>
          </div>

          {/* Attachments */}
          {expandedProject.portfolio_attachments.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-neutral-700 mb-3">Attachments</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {expandedProject.portfolio_attachments.map(attachment => {
                  if (attachment.attachment_type === 'image' && attachment.url) {
                    return (
                      <button
                        key={attachment.id}
                        onClick={() => setLightboxUrl(attachment.url)}
                        className="rounded-lg overflow-hidden border border-neutral-200 hover:shadow-md transition-shadow"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={attachment.url}
                          alt={attachment.file_name ?? 'Portfolio image'}
                          className="w-full h-28 object-cover hover:scale-105 transition-transform duration-200"
                        />
                      </button>
                    )
                  }
                  if (attachment.attachment_type === 'pdf') {
                    return (
                      <a
                        key={attachment.id}
                        href={attachment.url ?? attachment.storage_path ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center justify-center gap-2 h-28 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 transition-colors p-3"
                      >
                        <span className="text-3xl">📄</span>
                        <span className="text-xs text-neutral-600 text-center truncate w-full">
                          {attachment.file_name ?? 'Download PDF'}
                        </span>
                      </a>
                    )
                  }
                  if (attachment.attachment_type === 'link' && attachment.url) {
                    return (
                      <a
                        key={attachment.id}
                        href={attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center justify-center gap-2 h-28 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 transition-colors p-3"
                      >
                        <span className="text-3xl">🔗</span>
                        <span className="text-xs text-secondary text-center truncate w-full hover:underline">
                          {attachment.file_name ?? attachment.url}
                        </span>
                      </a>
                    )
                  }
                  return null
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lightbox overlay */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setLightboxUrl(null)}
              className="absolute -top-10 right-0 text-white text-2xl font-bold hover:text-neutral-300 transition-colors"
            >
              ×
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Portfolio image"
              className="w-full max-h-[80vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  )
}
