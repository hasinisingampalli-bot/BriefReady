
import { useState, useEffect } from 'react'
import './App.css'
import Analysis from './Analysis'
import ClientPage from './ClientPage'

const API = import.meta.env.PROD
  ? 'https://briefready-backend-b182.onrender.com'
  : 'http://localhost:5000';

function App() {
  const [request, setRequest] = useState('')
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)

  const [projects, setProjects] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')

  const [ownerId] = useState(() => {
    let id = localStorage.getItem('briefready_owner_id')

    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem('briefready_owner_id', id)
    }

    return id
  })

  // Load previously saved projects
  async function loadHistory() {
    setHistoryLoading(true)
    setHistoryError('')

    try {
      const response = await fetch(
        `${API}/api/projects?ownerId=${encodeURIComponent(ownerId)}`
      )

      if (!response.ok) {
        throw new Error('Could not load project history.')
      }

      const data = await response.json()
      setProjects(Array.isArray(data.projects) ? data.projects : [])

    } catch (error) {
      console.error('History error:', error)
      setHistoryError(error.message)

    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => {
    if (!window.location.pathname.startsWith('/client/')) {
      loadHistory()
    }
  }, [])

  // Open a previously saved project
  async function openProject(projectId) {
    try {
      const response = await fetch(
        `${API}/api/projects/${projectId}?ownerId=${encodeURIComponent(ownerId)}`
      )

      if (!response.ok) {
        throw new Error('Could not open this project.')
      }

      const data = await response.json()
      const project = data.project

      localStorage.setItem(
        'briefready_current_project_id',
        project._id
      )

      localStorage.setItem(
        'briefready_current_brief',
        project.briefText || ''
      )

      localStorage.setItem(
        'briefready_current_tracker',
        JSON.stringify(project.answeredItems || {})
      )

      setSubmittedRequest(project.request)
      setAnalysis(project.analysis)

    } catch (error) {
      alert(error.message)
    }
  }

  function handleClear() {
    setRequest('')
  }

  // Analyse and save a new project
  async function handleAnalyse() {
    if (!request.trim()) return

    setLoading(true)

    try {
      const response = await fetch(`${API}/api/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          request: request.trim()
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(
          errorData.error || 'Analysis failed. Please try again.'
        )
      }

      const data = await response.json()

      const saveResponse = await fetch(`${API}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ownerId,
          request: request.trim(),
          analysis: data,
          briefText: '',
          answeredItems: {}
        })
      })

      if (!saveResponse.ok) {
        throw new Error('Project could not be saved.')
      }

      const savedData = await saveResponse.json()

      localStorage.setItem(
        'briefready_current_project_id',
        savedData.project._id
      )

      localStorage.removeItem('briefready_current_brief')
      localStorage.removeItem('briefready_current_tracker')

      setAnalysis(data)
      setSubmittedRequest(request.trim())

    } catch (error) {
      console.error('Analysis error:', error)
      alert(error.message || 'Unable to analyse your request.')

    } finally {
      setLoading(false)
    }
  }

  // Show client-facing review page
  if (window.location.pathname.startsWith('/client/')) {
    return <ClientPage />
  }

  // Show project analysis
  if (submittedRequest && analysis) {
    return (
      <Analysis
        request={submittedRequest}
        analysis={analysis}
      />
    )
  }

  // Main homepage
  return (
    <div className="app">

      <nav className="navbar">
        <div className="logo">
          BRIEFREADY<span>.</span>
        </div>

        <div className="nav-links">
          <button className="login-btn">Login</button>
          <button className="signup-btn">Sign Up</button>
        </div>
      </nav>

      <main className="hero">

        <div className="hero-content">
          <div className="small-label">
            SMARTER PROJECT PLANNING
          </div>

          <h1 className="hero-title">
            Turn Ideas Into<br />
            <span>Clear Briefs.</span>
          </h1>

          <p className="hero-subtitle">
            Understand your client's requirements before
            development begins.
          </p>
        </div>

        <div className="request-section">

          <div className="request-heading">
            <h2>Let's understand your project.</h2>
            <p>
              Paste the request you received from your client below.
            </p>
          </div>

          <textarea
            className="request-input"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder="Example: I need a modern bakery website with separate sections for cakes, bread, puffs and an online payment option..."
          />

          <div className="request-actions">

            <button
              className="analyse-btn"
              onClick={handleAnalyse}
              disabled={!request.trim() || loading}
            >
              {loading ? 'Analysing...' : 'Analyse Request →'}
            </button>

            <button
              className="clear-btn"
              onClick={handleClear}
              disabled={loading}
            >
              Clear
            </button>

          </div>

        </div>

        {/* Project History */}
        <section className="project-history">

          <div className="request-heading">
            <h2>Project History</h2>
            <p>
              Continue working on your previously analysed projects.
            </p>
          </div>

          {historyLoading && <p>Loading your projects...</p>}

          {historyError && <p>{historyError}</p>}

          {!historyLoading && !historyError && projects.length === 0 && (
            <p>No saved projects yet. Analyse your first client request!</p>
          )}

          <div className="history-list">
            {projects.map((project) => (
              <div className="history-card" key={project._id}>

                <div className="history-card-content">
                  <h3>
                    {project.request.length > 65
                      ? project.request.substring(0, 65) + '...'
                      : project.request}
                  </h3>

                  <p>
                    Last updated: {new Date(project.updatedAt).toLocaleString()}
                  </p>
                </div>

                <button
                  className="analyse-btn history-open-btn"
                  onClick={() => openProject(project._id)}
                >
                  Open Project →
                </button>

              </div>
            ))}
          </div>

          <button
            className="clear-btn"
            onClick={loadHistory}
            disabled={historyLoading}
          >
            Refresh History
          </button>

        </section>

        <div className="hero-footer">
          <span>CLARITY BEFORE DEVELOPMENT</span>
          <span>BUILT FOR FREELANCERS & TEAMS</span>
        </div>

      </main>
    </div>
  )
}

export default App
