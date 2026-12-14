
import { useEffect, useState } from 'react';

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
        try {
            setMessage('Submitting...');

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
        }
    }

    if (loading) return <h2>Loading project...</h2>;

    if (!project) {
        return <h2>{message || 'Project not found'}</h2>;
    }

    const analysis = project.analysis || {};

    return (
        <div style={{
            maxWidth: '850px',
            margin: '40px auto',
            padding: '25px',
            fontFamily: 'Arial, sans-serif'
        }}>
            <h1>BriefReady</h1>
            <h2>Review Your Project Brief</h2>

            <h3>Original Request</h3>
            <p>{project.request}</p>

            <h3>Project Brief</h3>
            <pre style={{
                whiteSpace: 'pre-wrap',
                background: '#f5f5f5',
                padding: '15px',
                borderRadius: '8px'
            }}>
                {project.briefText || 'No project brief available.'}
            </pre>

            <h3>Confirmed Requirements</h3>
            {(analysis.confirmed || []).map((item, index) => (
                <p key={index}>✓ {item.item}</p>
            ))}

            <h3>Unclear Requirements</h3>
            {(analysis.unclear || []).map((item, index) => (
                <div key={index} style={{ marginBottom: '15px' }}>
                    <p>{item.item}</p>
                    <p>{item.question}</p>
                    <textarea
                        placeholder="Your answer..."
                        value={answers[`unclear-${index}`] || ''}
                        onChange={(e) => setAnswers({
                            ...answers,
                            [`unclear-${index}`]: e.target.value
                        })}
                    />
                </div>
            ))}

            <h3>Missing Decisions</h3>
            {(analysis.missing || []).map((item, index) => (
                <div key={index} style={{ marginBottom: '15px' }}>
                    <p>{item.item}</p>
                    <p>{item.question}</p>
                    <textarea
                        placeholder="Your answer..."
                        value={answers[`missing-${index}`] || ''}
                        onChange={(e) => setAnswers({
                            ...answers,
                            [`missing-${index}`]: e.target.value
                        })}
                    />
                </div>
            ))}

            <h3>Suggestions or Changes</h3>
            <textarea
                style={{ width: '100%', minHeight: '100px' }}
                placeholder="Share your suggestions..."
                value={suggestions}
                onChange={(e) => setSuggestions(e.target.value)}
            />

            <p>
                <label>
                    <input
                        type="checkbox"
                        checked={approved}
                        onChange={(e) => setApproved(e.target.checked)}
                    />
                    I have reviewed and approve this project brief.
                </label>
            </p>

            <button onClick={submitResponse}>
                Submit Response
            </button>

            {message && <p>{message}</p>}
        </div>
    );
}

export default ClientPage;
