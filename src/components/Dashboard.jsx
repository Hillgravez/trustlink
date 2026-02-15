import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState('opportunities')
  const [opportunities, setOpportunities] = useState([])
  const [applications, setApplications] = useState([])
  const [projects, setProjects] = useState([])
  const [showNewProject, setShowNewProject] = useState(false)

  useEffect(() => {
    loadData()
  }, [user])

  const loadData = async () => {
    try {
      if (user.role === 'worker') {
        const opps = await api.get('/api/opportunities')
        setOpportunities(opps)
        const apps = await api.get(`/api/applications?userId=${user.id}`)
        setApplications(apps)
      } else {
        const projs = await api.get(`/api/projects?founderId=${user.id}`)
        setProjects(projs)
      }
    } catch (error) {
      console.error('Failed to load data:', error)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {user.name}!
        </h1>
        <p className="text-gray-600">
          {user.role === 'founder' 
            ? 'Manage your projects and find verified talent'
            : 'Browse opportunities and manage your applications'}
        </p>
      </div>

      {user.verificationStatus !== 'verified' && (
        <div className="mb-8 p-6 bg-amber-50 border border-amber-200 rounded-2xl">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 mb-1">Complete Your Verification</h3>
              <p className="text-sm text-gray-700 mb-4">
                To unlock all features and build trust with the community, complete your identity verification.
              </p>
              <button className="px-4 py-2 bg-amber-600 text-white text-sm font-semibold rounded-lg hover:bg-amber-700 transition-colors">
                Start Verification Process
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6 border-b border-gray-200">
        <div className="flex gap-6">
          {user.role === 'founder' ? (
            <>
              <TabButton 
                active={activeTab === 'projects'} 
                onClick={() => setActiveTab('projects')}
              >
                My Projects
              </TabButton>
              <TabButton 
                active={activeTab === 'applications'} 
                onClick={() => setActiveTab('applications')}
              >
                Applications Received
              </TabButton>
            </>
          ) : (
            <>
              <TabButton 
                active={activeTab === 'opportunities'} 
                onClick={() => setActiveTab('opportunities')}
              >
                Opportunities
              </TabButton>
              <TabButton 
                active={activeTab === 'my-applications'} 
                onClick={() => setActiveTab('my-applications')}
              >
                My Applications
              </TabButton>
            </>
          )}
        </div>
      </div>

      {user.role === 'founder' && activeTab === 'projects' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">Your Projects</h2>
            <button 
              onClick={() => setShowNewProject(true)}
              className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              Post New Project
            </button>
          </div>
          
          {projects.length === 0 ? (
            <EmptyState 
              title="No projects yet"
              description="Post your first project to find verified workers"
              actionLabel="Post Project"
              onAction={() => setShowNewProject(true)}
            />
          ) : (
            <div className="grid gap-4">
              {projects.map(project => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      )}

      {user.role === 'worker' && activeTab === 'opportunities' && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-6">Available Opportunities</h2>
          
          {opportunities.length === 0 ? (
            <EmptyState 
              title="No opportunities available"
              description="Check back soon for new projects from verified founders"
            />
          ) : (
            <div className="grid gap-4">
              {opportunities.map(opp => (
                <OpportunityCard key={opp.id} opportunity={opp} userId={user.id} onApply={loadData} />
              ))}
            </div>
          )}
        </div>
      )}

      {user.role === 'worker' && activeTab === 'my-applications' && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-6">My Applications</h2>
          
          {applications.length === 0 ? (
            <EmptyState 
              title="No applications yet"
              description="Browse opportunities and submit your first application"
            />
          ) : (
            <div className="grid gap-4">
              {applications.map(app => (
                <ApplicationCard key={app.id} application={app} />
              ))}
            </div>
          )}
        </div>
      )}

      {showNewProject && (
        <NewProjectModal 
          onClose={() => setShowNewProject(false)} 
          onSubmit={async (projectData) => {
            await api.post('/api/projects', { ...projectData, founderId: user.id })
            setShowNewProject(false)
            loadData()
          }}
        />
      )}
    </div>
  )
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
        active
          ? 'border-blue-600 text-blue-600'
          : 'border-transparent text-gray-600 hover:text-gray-900'
      }`}
    >
      {children}
    </button>
  )
}

function ProjectCard({ project }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-gray-900 mb-2">{project.title}</h3>
          <p className="text-sm text-gray-600 mb-3">{project.description}</p>
          <div className="flex flex-wrap gap-2">
            {project.skills?.split(',').map((skill, idx) => (
              <span key={idx} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full">
                {skill.trim()}
              </span>
            ))}
          </div>
        </div>
        <div className="text-right ml-6">
          <p className="text-2xl font-bold text-gray-900">${project.budget}</p>
          <p className="text-xs text-gray-500 mt-1">{project.duration}</p>
        </div>
      </div>
      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full">
          {project.applicants || 0} applications
        </span>
        <button className="text-sm font-medium text-blue-600 hover:text-blue-700">
          View Details
        </button>
      </div>
    </div>
  )
}

function OpportunityCard({ opportunity, userId, onApply }) {
  const handleApply = async () => {
    try {
      await api.post('/api/applications', {
        projectId: opportunity.id,
        workerId: userId
      })
      onApply()
    } catch (error) {
      console.error('Failed to apply:', error)
    }
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
          <span className="text-lg font-bold text-blue-700">
            {opportunity.company?.[0]?.toUpperCase() || 'C'}
          </span>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-bold text-gray-900">{opportunity.title}</h3>
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="text-sm text-gray-600 mb-3">{opportunity.description}</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {opportunity.skills?.split(',').map((skill, idx) => (
              <span key={idx} className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                {skill.trim()}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="font-semibold text-gray-900">${opportunity.budget}</span>
            <span>•</span>
            <span>{opportunity.duration}</span>
            <span>•</span>
            <span>{opportunity.applicants || 0} applicants</span>
          </div>
        </div>
      </div>
      <button 
        onClick={handleApply}
        className="w-full py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
      >
        Apply Now
      </button>
    </div>
  )
}

function ApplicationCard({ application }) {
  const statusColors = {
    pending: 'bg-amber-50 text-amber-700',
    accepted: 'bg-green-50 text-green-700',
    rejected: 'bg-red-50 text-red-700'
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">{application.projectTitle}</h3>
          <p className="text-sm text-gray-600">{application.projectDescription}</p>
        </div>
        <span className={`px-3 py-1 text-xs font-medium rounded-full ${statusColors[application.status]}`}>
          {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
        </span>
      </div>
      <div className="text-sm text-gray-600">
        Applied on {new Date(application.createdAt).toLocaleDateString()}
      </div>
    </div>
  )
}

function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="text-center py-16">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600 mb-6">{description}</p>
      {actionLabel && onAction && (
        <button 
          onClick={onAction}
          className="px-6 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

function NewProjectModal({ onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    budget: '',
    duration: '',
    skills: ''
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(formData)
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-8 relative max-h-[90vh] overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="text-2xl font-bold text-gray-900 mb-6">Post New Project</h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Project Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Build a Mobile App for E-commerce"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              placeholder="Describe your project requirements..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Budget (USD)</label>
              <input
                type="number"
                name="budget"
                value={formData.budget}
                onChange={handleChange}
                placeholder="5000"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Duration</label>
              <input
                type="text"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                placeholder="3 months"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Required Skills</label>
            <input
              type="text"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              placeholder="React, Node.js, UI/UX Design"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
            >
              Post Project
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Dashboard