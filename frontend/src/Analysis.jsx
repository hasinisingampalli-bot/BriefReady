
import { useState, useEffect } from 'react'
import './Analysis.css'

const API = import.meta.env.PROD
  ? 'https://briefready-backend-b182.onrender.com'
  : 'http://localhost:5000'

function Analysis({ request, analysis }) {

  const projectId = localStorage.getItem('briefready_current_project_id')
  const ownerId = localStorage.getItem('briefready_owner_id')

  const [briefText, setBriefText] = useState(() => {
    const savedBrief = localStorage.getItem('briefready_current_brief')

    return savedBrief || `PROJECT BRIEF

Original Client Request:
${request}

Confirmed Requirements:
${analysis.confirmed.map(item => '- ' + item.item).join('\n')}

Unclear Requirements:
${analysis.unclear.map(item => '- ' + item.item).join('\n')}

Missing Information:
${analysis.missing.map(item => '- ' + item.item).join('\n')}`
  })

  const [answeredItems, setAnsweredItems] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('briefready_current_tracker') || '{}'
      )
    } catch {
      return {}
    }
  })

  const [saveStatus, setSaveStatus] = useState('Saved')
  const [shareLink, setShareLink] = useState('')
  const [shareStatus, setShareStatus] = useState('')

  const [clientFeedback, setClientFeedback] = useState(null)
  const [feedbackLoading, setFeedbackLoading] = useState(true)
  const [feedbackError, setFeedbackError] = useState('')

  function toggleAnswered(key) {
    setAnsweredItems(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  function copyText(text) {
    navigator.clipboard.writeText(text)
      .then(() => alert('Copied successfully!'))
      .catch(() => alert('Unable to copy. Please try again.'))
  }

  async function generateShareLink() {
    if (!projectId || !ownerId) {
      setShareStatus('Save the project before generating a link.')
      return
    }

    try {
      setShareStatus('Generating share link...')

      const response = await fetch(
        `${API}/api/projects/${projectId}/share`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ownerId })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to generate share link')
      }

      const link = `${window.location.origin}/client/${data.shareToken}`

      setShareLink(link)
      setShareStatus('Share link generated successfully!')
    } catch (error) {
      console.error('Share link error:', error)
      setShareStatus(error.message)
    }
  }

  // Load client feedback from the saved project
  useEffect(() => {
    async function loadClientFeedback() {
      if (!projectId || !ownerId) {
        setFeedbackLoading(false)
        return
      }

      try {
        const response = await fetch(
          `${API}/api/projects/${projectId}?ownerId=${encodeURIComponent(ownerId)}`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load client feedback')
        }

        setClientFeedback(data.project)
      } catch (error) {
        console.error('Client feedback error:', error)
        setFeedbackError(error.message)
      } finally {
        setFeedbackLoading(false)
      }
    }

    loadClientFeedback()
  }, [projectId, ownerId])

  // Automatically save project changes
  useEffect(() => {
    localStorage.setItem('briefready_current_brief', briefText)

    localStorage.setItem(
      'briefready_current_tracker',
      JSON.stringify(answeredItems)
    )

    if (!projectId || !ownerId) return

    setSaveStatus('Saving...')

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${API}/api/projects/${projectId}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              ownerId,
              briefText,
              answeredItems
            })
          }
        )

        if (!response.ok) {
          throw new Error('Save failed')
        }

        setSaveStatus('Saved successfully')
      } catch (error) {
        console.error('Project save error:', error)
        setSaveStatus('Save failed')
      }
    }, 800)

    return () => clearTimeout(timer)

  }, [briefText, answeredItems, projectId, ownerId])

  const totalTracked =
    analysis.unclear.length + analysis.missing.length

  const completedCount =
    Object.values(answeredItems).filter(Boolean).length

  const progress = totalTracked === 0
    ? 100
    : Math.round((completedCount / totalTracked) * 100)

  const clientResponses = clientFeedback?.clientResponses
  const clientAnswers = clientResponses?.answers || {}
  const hasClientResponse = !!clientResponses?.submittedAt

  return (
    <div className="analysis-page">

      <nav className="analysis-navbar">
        <div className="logo">BRIEFREADY<span>.</span></div>

        <button
          className="back-btn"
          onClick={() => {
            localStorage.removeItem('briefready_current_brief')
            localStorage.removeItem('briefready_current_tracker')
            window.location.reload()
          }}
        >
          ← Back to Home
        </button>
      </nav>

      <main className="analysis-container">

        <div className="analysis-heading">
          <span className="small-label">
            SMARTER PROJECT PLANNING
          </span>
          <h1>Project <span>Analysis.</span></h1>
          <p>Let's break down your client's requirements.</p>
        </div>

        <section className="original-request">
          <h2>Original Client Request</h2>
          <p>{request}</p>
        </section>

        <div className="results-heading">
          <h2>Requirement Breakdown</h2>
          <p>Understand what your client has communicated.</p>
        </div>

        <div className="requirement-grid">

          <section className="requirement-card confirmed">
            <h3>✓ Confirmed Requirements</h3>
            <p>Clearly mentioned by the client.</p>

            <ul>
              {analysis.confirmed.map((item, index) => (
                <li key={index}>{item.item}</li>
              ))}
            </ul>
          </section>

          <section className="requirement-card unclear">
            <h3>? Unclear Requirements</h3>
            <p>Mentioned, but need clarification.</p>

            <ul>
              {analysis.unclear.map((item, index) => (
                <li key={index}>
                  <div className="requirement-item">
                    <span>{item.item}</span>
                    <p>{item.reason}</p>

                    <button
                      className="ask-client-btn"
                      onClick={() => copyText(item.question)}
                    >
                      Ask Client 📋
                    </button>

                    <label className="tracker-check">
                      <input
                        type="checkbox"
                        checked={!!answeredItems[`unclear-${index}`]}
                        onChange={() => toggleAnswered(`unclear-${index}`)}
                      />
                      Client responded
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="requirement-card missing">
            <h3>! Missing Information</h3>
            <p>Not mentioned in the request.</p>

            <ul>
              {analysis.missing.map((item, index) => (
                <li key={index}>
                  <div className="requirement-item">
                    <span>{item.item}</span>

                    <button
                      className="ask-client-btn"
                      onClick={() => copyText(item.question)}
                    >
                      Ask Client 📋
                    </button>

                    <label className="tracker-check">
                      <input
                        type="checkbox"
                        checked={!!answeredItems[`missing-${index}`]}
                        onChange={() => toggleAnswered(`missing-${index}`)}
                      />
                      Client responded
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          </section>

        </div>

        <section className="completion-tracker">
          <h2>Requirement Completion Tracker</h2>
          <p>
            Track which questions have received a response from your client.
          </p>

          <div className="tracker-stats">
            <strong>{completedCount} / {totalTracked}</strong>
            <span>Client responses received</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <p className="progress-label">
            {progress}% completed
          </p>
        </section>

        <section className="project-brief">
          <h2>Project Brief</h2>
          <p>Review and edit your project requirements.</p>

          <textarea
            className="brief-editor"
            value={briefText}
            onChange={(event) => setBriefText(event.target.value)}
          />

          <button
            className="ask-client-btn"
            onClick={() => copyText(briefText)}
          >
            Copy Project Brief 📋
          </button>

          <p className="progress-label">{saveStatus}</p>
        </section>

        <section className="project-brief">
          <h2>Client Collaboration</h2>
          <p>
            Share your project brief with your client so they can review
            requirements, answer questions and suggest changes.
          </p>

          <button
            className="ask-client-btn"
            onClick={generateShareLink}
            disabled={!projectId}
          >
            Generate Client Share Link
          </button>

          {shareStatus && (
            <p className="progress-label">{shareStatus}</p>
          )}

          {shareLink && (
            <div>
              <input
                type="text"
                value={shareLink}
                readOnly
                style={{ width: '100%', marginTop: '12px' }}
              />

              <button
                className="ask-client-btn"
                onClick={() => copyText(shareLink)}
              >
                Copy Share Link 📋
              </button>
            </div>
          )}
        </section>

        <section className="project-brief">
          <h2>Client Feedback</h2>

          {feedbackLoading ? (
            <p>Loading client feedback...</p>
          ) : feedbackError ? (
            <p>{feedbackError}</p>
          ) : !hasClientResponse ? (
            <p>No client response received yet.</p>
          ) : (
            <>
              <h3>
                Client Approval: {clientFeedback.clientApproved
                  ? '✓ Approved'
                  : 'Pending approval'}
              </h3>

              <p>
                Submitted on: {
                  new Date(clientResponses.submittedAt).toLocaleString()
                }
              </p>

              <h3>Answers to Requirements</h3>

              {Object.keys(clientAnswers).length === 0 ? (
                <p>No answers provided.</p>
              ) : (
                Object.entries(clientAnswers).map(([key, answer]) => (
                  <div key={key}>
                    <p><strong>{key.replace('-', ' ')}:</strong></p>
                    <p>{answer || 'No answer provided'}</p>
                  </div>
                ))
              )}

              <h3>Client Suggestions</h3>
              <p>
                {clientResponses.suggestions || 'No suggestions provided.'}
              </p>
            </>
          )}
        </section>

      </main>
    </div>
  )
}

export default Analysis
