
import { useState } from 'react'
import './Analysis.css'

function Analysis({ request, analysis }) {

  const [briefText, setBriefText] = useState(`PROJECT BRIEF

Original Client Request:
${request}

Confirmed Requirements:
${analysis.confirmed.map(item => '- ' + item.item).join('\n')}

Unclear Requirements:
${analysis.unclear.map(item => '- ' + item.item).join('\n')}

Missing Information:
${analysis.missing.map(item => '- ' + item.item).join('\n')}`)

  const [answeredItems, setAnsweredItems] = useState({})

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

  const totalTracked = analysis.unclear.length + analysis.missing.length
  const completedCount = Object.values(answeredItems).filter(Boolean).length
  const progress = totalTracked === 0
    ? 100
    : Math.round((completedCount / totalTracked) * 100)

  return (
    <div className="analysis-page">

      <nav className="analysis-navbar">
        <div className="logo">BRIEFREADY<span>.</span></div>

        <button
          className="back-btn"
          onClick={() => window.location.reload()}
        >
          ← Back to Home
        </button>
      </nav>

      <main className="analysis-container">

        <div className="analysis-heading">
          <span className="small-label">SMARTER PROJECT PLANNING</span>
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
          <p>Track which questions have received a response from your client.</p>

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

          <p className="progress-label">{progress}% completed</p>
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

        </section>

      </main>
    </div>
  )
}

export default Analysis
