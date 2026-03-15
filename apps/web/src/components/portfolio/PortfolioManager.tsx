'use client'

import { useState, useRef, useCallback } from 'react'
import type { PortfolioProject, PortfolioAttachment } from '@freelancehub/database'

type ProjectWithAttachments = PortfolioProject & { portfolio_attachments: PortfolioAttachment[] }

interface PortfolioManagerProps {
  initialProjects: ProjectWithAttachments[]
  freelancerSkills: string[]
}

interface ProjectFormState {
  title: string
  description: string
  skills: string[]
}

const MAX_PROJECTS = 20

export default function PortfolioManager({ initialProjects, freelancerSkills }: PortfolioManagerProps) {
  const [projects, setProjects] = useState<ProjectWithAttachments[]>(initialProjects)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formState, setFormState] = useState<ProjectFormState>({ title: '', description: '', skills: [] })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadingProjectId, setUploadingProjectId] = useState<string | null>(null)
  const [addingLinkProjectId, setAddingLinkProjectId] = useState<string | null>(null)
  const [linkForm, setLinkForm] = useState({ url: '', title: '' })
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null)
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadingForProjectRef = useRef<string | null>(null)

  const projectCount = projects.length
  const atLimit = projectCount >= MAX_PROJECTS

  function resetForm() {
    setFormState({ title: '', description: '', skills: [] })
    setShowAddForm(false)
    setEditingId(null)
    setError(null)
  }

  function startEdit(project: ProjectWithAttachments) {
    setEditingId(project.id)
    setFormState({
      title: project.title,
      description: project.description ?? '',
      skills: project.skills ?? [],
    })
    setShowAddForm(false)
    setError(null)
  }

  function toggleSkill(skill: string) {
    setFormState(prev => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter(s => s !== skill)
        : [...prev.skills, skill],
    }))
  }

  async function handleCreateProject() {
    setError(null)
    if (!formState.title.trim()) {
      setError('Title is required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/freelancer/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formState.title,
          description: formState.description || undefined,
          skills: formState.skills,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Failed to create project')
        return
      }
      const newProject: ProjectWithAttachments = { ...json.project, portfolio_attachments: [] }
      setProjects(prev => [...prev, newProject])
      resetForm()
    } catch {
      setError('Network error — please try again')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdateProject(projectId: string) {
    setError(null)
    if (!formState.title.trim()) {
      setError('Title is required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/freelancer/portfolio/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formState.title,
          description: formState.description || undefined,
          skills: formState.skills,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Failed to update project')
        return
      }
      setProjects(prev =>
        prev.map(p => p.id === projectId ? { ...p, ...json.project } : p)
      )
      resetForm()
    } catch {
      setError('Network error — please try again')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteProject(projectId: string) {
    setDeletingProjectId(projectId)
    try {
      const res = await fetch(`/api/freelancer/portfolio/${projectId}`, { method: 'DELETE' })
      if (!res.ok) {
        const json = await res.json()
        setError(json.error ?? 'Failed to delete project')
        return
      }
      setProjects(prev => prev.filter(p => p.id !== projectId))
    } catch {
      setError('Network error — please try again')
    } finally {
      setDeletingProjectId(null)
    }
  }

  const handleFileUpload = useCallback(async (projectId: string, files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploadingProjectId(projectId)
    setError(null)
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('project_id', projectId)
        const res = await fetch('/api/freelancer/portfolio/upload', { method: 'POST', body: fd })
        const json = await res.json()
        if (!res.ok) {
          setError(json.error ?? 'Upload failed')
          return
        }
        const newAttachment: PortfolioAttachment = json.attachment
        setProjects(prev =>
          prev.map(p =>
            p.id === projectId
              ? { ...p, portfolio_attachments: [...p.portfolio_attachments, newAttachment] }
              : p
          )
        )
      }
    } catch {
      setError('Upload failed — please try again')
    } finally {
      setUploadingProjectId(null)
    }
  }, [])

  async function handleAddLink(projectId: string) {
    setError(null)
    if (!linkForm.url.trim()) {
      setError('URL is required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/freelancer/portfolio/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attachments_to_add: [{ type: 'link', url: linkForm.url, title: linkForm.title }],
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Failed to add link')
        return
      }
      setProjects(prev =>
        prev.map(p => p.id === projectId ? { ...p, ...json.project } : p)
      )
      setAddingLinkProjectId(null)
      setLinkForm({ url: '', title: '' })
    } catch {
      setError('Network error — please try again')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteAttachment(projectId: string, attachmentId: string) {
    setDeletingAttachmentId(attachmentId)
    setError(null)
    try {
      const res = await fetch(`/api/freelancer/portfolio/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attachments_to_remove: [attachmentId] }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Failed to delete attachment')
        return
      }
      setProjects(prev =>
        prev.map(p =>
          p.id === projectId
            ? { ...p, portfolio_attachments: p.portfolio_attachments.filter(a => a.id !== attachmentId) }
            : p
        )
      )
    } catch {
      setError('Network error — please try again')
    } finally {
      setDeletingAttachmentId(null)
    }
  }

  function getAttachmentIcon(type: string) {
    if (type === 'pdf') return '📄'
    if (type === 'link') return '🔗'
    return '🖼️'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-heading">Portfolio</h1>
          <p className="text-neutral-500 text-sm mt-1">
            {projectCount}/{MAX_PROJECTS} projects
          </p>
        </div>
        <button
          onClick={() => { setShowAddForm(true); setEditingId(null); setFormState({ title: '', description: '', skills: [] }) }}
          disabled={atLimit || showAddForm}
          className="px-4 py-2 bg-secondary text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-secondary/90 transition-colors"
        >
          + Add Project
        </button>
      </div>

      {atLimit && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
          You have reached the maximum of {MAX_PROJECTS} portfolio projects.
        </div>
      )}

      {/* Global error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError(null)} className="ml-2 text-red-500 hover:text-red-700">x</button>
        </div>
      )}

      {/* Add project form */}
      {showAddForm && (
        <div className="bg-white rounded-xl shadow-card p-6 border-2 border-secondary/20">
          <h2 className="font-semibold text-heading mb-4">New Project</h2>
          <ProjectForm
            formState={formState}
            onChange={setFormState}
            freelancerSkills={freelancerSkills}
            onToggleSkill={toggleSkill}
          />
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleCreateProject}
              disabled={saving}
              className="px-4 py-2 bg-secondary text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-secondary/90 transition-colors"
            >
              {saving ? 'Saving...' : 'Create Project'}
            </button>
            <button
              onClick={resetForm}
              className="px-4 py-2 border border-neutral-200 text-neutral-600 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Project cards */}
      {projects.length === 0 && !showAddForm && (
        <div className="text-center py-16 text-neutral-500">
          <p className="text-4xl mb-3">🗂️</p>
          <p className="font-medium">No portfolio projects yet</p>
          <p className="text-sm mt-1">Add your first project to showcase your work.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {projects.map(project => (
          <div key={project.id} className="bg-white rounded-xl shadow-card p-6">
            {/* Edit form or project view */}
            {editingId === project.id ? (
              <div>
                <h2 className="font-semibold text-heading mb-4">Edit Project</h2>
                <ProjectForm
                  formState={formState}
                  onChange={setFormState}
                  freelancerSkills={freelancerSkills}
                  onToggleSkill={toggleSkill}
                />
                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => handleUpdateProject(project.id)}
                    disabled={saving}
                    className="px-4 py-2 bg-secondary text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-secondary/90 transition-colors"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    onClick={resetForm}
                    className="px-4 py-2 border border-neutral-200 text-neutral-600 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Project header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-heading text-lg">{project.title}</h3>
                    {project.description && (
                      <p className="text-neutral-600 text-sm mt-1 leading-relaxed">{project.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => startEdit(project)}
                      className="px-3 py-1.5 text-xs border border-neutral-200 text-neutral-600 rounded-lg hover:bg-neutral-50 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteProject(project.id)}
                      disabled={deletingProjectId === project.id}
                      className="px-3 py-1.5 text-xs border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
                    >
                      {deletingProjectId === project.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>

                {/* Skills tags */}
                {(project.skills ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {(project.skills ?? []).map(skill => (
                      <span key={skill} className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {/* Attachments */}
                <div className="border-t border-neutral-100 pt-4 mt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-neutral-700">Attachments</h4>
                    <div className="flex gap-2">
                      {/* File upload */}
                      <input
                        ref={uploadingForProjectRef.current === project.id ? fileInputRef : undefined}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        multiple
                        className="hidden"
                        id={`file-upload-${project.id}`}
                        onChange={e => handleFileUpload(project.id, e.target.files)}
                      />
                      <label
                        htmlFor={`file-upload-${project.id}`}
                        className={`px-3 py-1.5 text-xs border border-neutral-200 text-neutral-600 rounded-lg cursor-pointer hover:bg-neutral-50 transition-colors ${uploadingProjectId === project.id ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {uploadingProjectId === project.id ? 'Uploading...' : '+ File'}
                      </label>
                      {/* Add link */}
                      <button
                        onClick={() => {
                          setAddingLinkProjectId(project.id)
                          setLinkForm({ url: '', title: '' })
                        }}
                        className="px-3 py-1.5 text-xs border border-neutral-200 text-neutral-600 rounded-lg hover:bg-neutral-50 transition-colors"
                      >
                        + Link
                      </button>
                    </div>
                  </div>

                  {/* Add link form */}
                  {addingLinkProjectId === project.id && (
                    <div className="bg-neutral-50 rounded-lg p-3 mb-3 space-y-2">
                      <input
                        type="url"
                        placeholder="https://example.com"
                        value={linkForm.url}
                        onChange={e => setLinkForm(prev => ({ ...prev, url: e.target.value }))}
                        className="w-full px-3 py-1.5 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary/30"
                      />
                      <input
                        type="text"
                        placeholder="Link title (optional)"
                        value={linkForm.title}
                        onChange={e => setLinkForm(prev => ({ ...prev, title: e.target.value }))}
                        className="w-full px-3 py-1.5 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary/30"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAddLink(project.id)}
                          disabled={saving}
                          className="px-3 py-1.5 bg-secondary text-white rounded-lg text-xs font-medium disabled:opacity-50 hover:bg-secondary/90 transition-colors"
                        >
                          {saving ? 'Adding...' : 'Add Link'}
                        </button>
                        <button
                          onClick={() => { setAddingLinkProjectId(null); setLinkForm({ url: '', title: '' }) }}
                          className="px-3 py-1.5 border border-neutral-200 text-neutral-600 rounded-lg text-xs hover:bg-neutral-50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Attachment list */}
                  {project.portfolio_attachments.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {project.portfolio_attachments.map(attachment => (
                        <div key={attachment.id} className="relative group rounded-lg border border-neutral-200 overflow-hidden">
                          {/* Image thumbnail */}
                          {attachment.attachment_type === 'image' && attachment.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={attachment.url}
                              alt={attachment.file_name ?? 'Portfolio image'}
                              className="w-full h-24 object-cover"
                            />
                          ) : (
                            <div className="w-full h-24 flex flex-col items-center justify-center gap-1 bg-neutral-50">
                              <span className="text-2xl">{getAttachmentIcon(attachment.attachment_type)}</span>
                              {attachment.attachment_type === 'link' && attachment.url && (
                                <a
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-secondary truncate max-w-full px-2 hover:underline"
                                >
                                  {attachment.file_name ?? attachment.url}
                                </a>
                              )}
                              {attachment.attachment_type === 'pdf' && (
                                <span className="text-xs text-neutral-500 truncate max-w-full px-2">
                                  {attachment.file_name ?? 'PDF'}
                                </span>
                              )}
                            </div>
                          )}
                          {/* Delete button */}
                          <button
                            onClick={() => handleDeleteAttachment(project.id, attachment.id)}
                            disabled={deletingAttachmentId === attachment.id}
                            className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full text-xs items-center justify-center hidden group-hover:flex disabled:opacity-50 transition-all"
                          >
                            x
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-400">No attachments yet. Upload images, PDFs, or add links.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// Extracted form component for reuse in add/edit
function ProjectForm({
  formState,
  onChange,
  freelancerSkills,
  onToggleSkill,
}: {
  formState: ProjectFormState
  onChange: (s: ProjectFormState) => void
  freelancerSkills: string[]
  onToggleSkill: (skill: string) => void
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          Project Title <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formState.title}
          onChange={e => onChange({ ...formState, title: e.target.value })}
          placeholder="e.g. E-commerce redesign for Maison Blanc"
          maxLength={100}
          className="w-full px-3 py-2 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary/30"
        />
        <p className="text-xs text-neutral-400 mt-1">{formState.title.length}/100</p>
      </div>
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Description</label>
        <textarea
          value={formState.description}
          onChange={e => onChange({ ...formState, description: e.target.value })}
          placeholder="Describe the project, your role, and the results..."
          rows={3}
          className="w-full px-3 py-2 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary/30 resize-none"
        />
      </div>
      {freelancerSkills.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">Skills Used</label>
          <div className="flex flex-wrap gap-2">
            {freelancerSkills.map(skill => (
              <button
                key={skill}
                type="button"
                onClick={() => onToggleSkill(skill)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  formState.skills.includes(skill)
                    ? 'bg-secondary text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
