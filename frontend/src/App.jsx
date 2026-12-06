
import { useState } from 'react'
import './App.css'
import Analysis from './Analysis'

function App() {
  const [request, setRequest] = useState('')
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)

  function handleClear() {
    setRequest('')
  }

  async function handleAnalyse() {
    if (!request.trim()) return

    setLoading(true)

    try {
      const response = await fetch('https://briefready-backend-b182.onrender.com/api/analyze', {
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

      setAnalysis(data)
      setSubmittedRequest(request.trim())

    } catch (error) {
  console.error('Analysis error:', error)
  alert(
    error.message ||
    'Unable to analyse your request. Please check your connection and try again.'
  )
} finally {
      setLoading(false)
    }
  }

  if (submittedRequest && analysis) {
    return (
      <Analysis
        request={submittedRequest}
        analysis={analysis}
      />
    )
  }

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

        <div className="hero-footer">
          <span>CLARITY BEFORE DEVELOPMENT</span>
          <span>BUILT FOR FREELANCERS & TEAMS</span>
        </div>

      </main>
    </div>
  )
}

export default App
