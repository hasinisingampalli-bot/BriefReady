
import { useEffect, useState } from 'react';
import './ClientPage.css';

const API = import.meta.env.PROD
  ? 'https://briefready-backend-b182.onrender.com'
  : 'http://localhost:5000';

function ClientPage() {
    const token = window.location.pathname.split('/').pop();

    const [project, setProject] = useState(null);
    const [suggestions, setSuggestions] = useState('');
    const [answers, setAnswers] = useState({});
    const [approved, setApproved] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        async function loadProject() {
            try {
                const response = await fetch(`${API}/api/client/${token}`);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to load project');
                }

                setProject(data);
                setApproved(data.clientApproved || false);
                setAnswers(data.clientResponses?.answers || {});
                setSuggestions(data.clientResponses?.suggestions || '');
            } catch (error) {
                setMessage(error.message);
            } finally {
                setLoading(false);
            }
        }

        loadProject();
    }, [token]);

    async function submitResponse() {
        if (submitting) return;

        try {
            setSubmitting(true);
            setMessage('');

            const response = await fetch(
                `${API}/api/client/${token}/respond`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        answers,
                        suggestions,
                        approved
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Submission failed');
            }

            setMessage('Your response has been submitted successfully!');
        } catch (error) {
            setMessage(error.message);
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className="client-state">
                <h2>Loading your project...</h2>
                <p>Please wait while we prepare your project brief.</p>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="client-state">
                <h2>Unable to open project</h2>
                <p>{message || 'Project not found.'}</p>
            </div>
        );
    }

    const analysis = project.analysis || {};

    return (
        <div className="client-page">

            <header className="client-navbar">
                <div className="client-logo">
                    BRIEFREADY<span>.</span>
                </div>
                <span className="client-tag">CLIENT REVIEW</span>
            </header>

            <main className="client-container">

                <section className="client-hero">
                    <span className="client-eyebrow">
                        PROJECT COLLABORATION
                    </span>

                    <h1>
                        Review Your<br />
                        <span>Project Brief.</span>
                    </h1>

                    <p>
                        Review the requirements, answer pending questions,
                        and share your feedback before development begins.
                    </p>
                </section>

                <section className="client-card original-request">
                    <div className="client-section-heading">
                        <span className="client-number">01</span>
                        <div>
                            <h2>Original Request</h2>
                            <p>The initial project description.</p>
                        </div>
                    </div>

                    <div className="client-content-box">
                        {project.request}
                    </div>
                </section>

                <section className="client-card">
                    <div className="client-section-heading">
                        <span className="client-number">02</span>
                        <div>
                            <h2>Project Brief</h2>
                            <p>Review the structured project requirements.</p>
                        </div>
                    </div>

                    <div className="client-brief">
                        {project.briefText || 'No project brief available.'}
                    </div>
                </section>

                <section className="client-card">
                    <div className="client-section-heading">
                        <span className="client-number">03</span>
                        <div>
                            <h2>Confirmed Requirements</h2>
                            <p>Requirements identified in your original request.</p>
                        </div>
                    </div>

                    <div className="client-requirement-list">
                        {(analysis.confirmed || []).length === 0 ? (
                            <p>No confirmed requirements available.</p>
                        ) : (
                            (analysis.confirmed || []).map((item, index) => (
                                <div className="client-requirement confirmed" key={index}>
                                    <span>✓</span>
                                    <p>{item.item}</p>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section className="client-card">
                    <div className="client-section-heading">
                        <span className="client-number">04</span>
                        <div>
                            <h2>Unclear Requirements</h2>
                            <p>Please clarify these details.</p>
                        </div>
                    </div>

                    {(analysis.unclear || []).length === 0 ? (
                        <p className="client-empty">
                            No unclear requirements identified.
                        </p>
                    ) : (
                        (analysis.unclear || []).map((item, index) => (
                            <div className="client-question" key={index}>
                                <span className="client-status unclear">
                                    NEEDS CLARIFICATION
                                </span>

                                <h3>{item.item}</h3>
                                <p>{item.question}</p>

                                <textarea
                                    className="client-textarea"
                                    placeholder="Enter your answer..."
                                    value={answers[`unclear-${index}`] || ''}
                                    onChange={(e) => setAnswers({
                                        ...answers,
                                        [`unclear-${index}`]: e.target.value
                                    })}
                                />
                            </div>
                        ))
                    )}
                </section>

                <section className="client-card">
                    <div className="client-section-heading">
                        <span className="client-number">05</span>
                        <div>
                            <h2>Missing Decisions</h2>
                            <p>Help finalize these pending decisions.</p>
                        </div>
                    </div>

                    {(analysis.missing || []).length === 0 ? (
                        <p className="client-empty">
                            No missing decisions identified.
                        </p>
                    ) : (
                        (analysis.missing || []).map((item, index) => (
                            <div className="client-question" key={index}>
                                <span className="client-status missing">
                                    DECISION REQUIRED
                                </span>

                                <h3>{item.item}</h3>
                                <p>{item.question}</p>

                                <textarea
                                    className="client-textarea"
                                    placeholder="Enter your answer..."
                                    value={answers[`missing-${index}`] || ''}
                                    onChange={(e) => setAnswers({
                                        ...answers,
                                        [`missing-${index}`]: e.target.value
                                    })}
                                />
                            </div>
                        ))
                    )}
                </section>

                <section className="client-card">
                    <div className="client-section-heading">
                        <span className="client-number">06</span>
                        <div>
                            <h2>Suggestions or Changes</h2>
                            <p>Share any additional feedback with the project owner.</p>
                        </div>
                    </div>

                    <textarea
                        className="client-textarea suggestions-area"
                        placeholder="Write your suggestions, requested changes, or additional requirements..."
                        value={suggestions}
                        onChange={(e) => setSuggestions(e.target.value)}
                    />
                </section>

                <section className="client-approval">
                    <label className="client-approval-label">
                        <input
                            type="checkbox"
                            checked={approved}
                            onChange={(e) => setApproved(e.target.checked)}
                        />

                        <span>
                            <strong>I have reviewed and approve this project brief.</strong>
                            <small>
                                Confirm that you have reviewed the current brief.
                            </small>
                        </span>
                    </label>
                </section>

                <div className="client-submit-section">
                    <button
                        className="client-submit-btn"
                        onClick={submitResponse}
                        disabled={submitting}
                    >
                        {submitting ? 'Submitting...' : 'Submit Response →'}
                    </button>

                    {message && (
                        <p className={
                            message.includes('successfully')
                                ? 'client-success'
                                : 'client-message'
                        }>
                            {message}
                        </p>
                    )}
                </div>

                <footer className="client-footer">
                    CLARITY BEFORE DEVELOPMENT · POWERED BY BRIEFREADY
                </footer>

            </main>
        </div>
    );
}

export default ClientPage;
