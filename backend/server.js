
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const Project = require('./models/Project');

const app = express();

app.use(cors());
app.use(express.json());

// Test backend
app.get('/', (req, res) => {
    res.send('BriefReady Backend is running!');
});

// AI Analysis
app.post('/api/analyze', async (req, res) => {
    try {
        const { request } = req.body;

        if (!request || !request.trim()) {
            return res.status(400).json({
                error: 'Please provide a client request.'
            });
        }

        const prompt = `
You are an expert project requirement analyst.
Analyse the following client request for a freelancer.

CLIENT REQUEST:
${request}

Return a JSON object in this exact format:
{
  "confirmed": [
    {"item":"Requirement","evidence":"Exact words from the client request"}
  ],
  "unclear": [
    {"item":"Unclear requirement","reason":"Why clarification is needed","question":"A clear question to ask the client"}
  ],
  "missing": [
    {"item":"Missing decision","question":"A useful question to ask the client"}
  ]
}

IMPORTANT RULES:
1. Confirmed: Include only requirements explicitly stated by the client.
2. Unclear: Include requirements mentioned vaguely or without enough detail.
3. Missing: Include important project decisions not mentioned at all.
4. Never invent requirements or assume client approval.
5. Missing items are questions, not confirmed requirements.
6. Keep questions clear and useful for freelancers.
7. If a category has no items, return an empty array.
8. Return valid JSON only. No markdown.
`;

        const response = await fetch(
            'https://api.prod.adaptionlabs.ai/api/v1/chat/completions',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.ADAPTION_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'glm-5.3-flash',
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    response_format: {
                        type: 'json_object'
                    }
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error('Adaption API error:', data);
            return res.status(500).json({
                error: 'AI analysis failed. Please try again.'
            });
        }

        const aiContent = data.choices?.[0]?.message?.content;

        if (!aiContent || typeof aiContent !== 'string') {
            return res.status(502).json({
                error: 'AI returned an empty response. Please try again.'
            });
        }

        let analysis;

        try {
            analysis = JSON.parse(aiContent);
        } catch (parseError) {
            console.error('Invalid AI response:', aiContent);
            return res.status(502).json({
                error: 'AI returned an invalid response. Please try again.'
            });
        }

        if (
            !Array.isArray(analysis.confirmed) ||
            !Array.isArray(analysis.unclear) ||
            !Array.isArray(analysis.missing)
        ) {
            return res.status(502).json({
                error: 'AI response format was incorrect. Please try again.'
            });
        }

        return res.json(analysis);

    } catch (error) {
        console.error('ANALYSIS ERROR:', error);
        return res.status(500).json({
            error: 'Unable to analyse the request. Please try again.'
        });
    }
});

// Save a project
app.post('/api/projects', async (req, res) => {
    try {
        const {
            ownerId,
            request,
            analysis,
            briefText,
            answeredItems
        } = req.body;

        if (!ownerId || !request || !analysis) {
            return res.status(400).json({
                message: 'Missing required project details'
            });
        }

        const project = await Project.create({
            ownerId,
            request,
            analysis,
            briefText: briefText || '',
            answeredItems: answeredItems || {}
        });

        return res.status(201).json({
            message: 'Project saved successfully',
            project
        });

    } catch (error) {
        console.error('SAVE PROJECT ERROR:', error);
        return res.status(500).json({
            message: error.message
        });
    }
});

// Get project history
app.get('/api/projects', async (req, res) => {
    try {
        const { ownerId } = req.query;

        if (!ownerId) {
            return res.status(400).json({
                message: 'Owner ID is required'
            });
        }

        console.log('Loading history for ownerId:', ownerId);

        const projects = await Project.find({ ownerId })
            .sort({ updatedAt: -1 });

        console.log('Projects found:', projects.length);

        return res.json({ projects });

    } catch (error) {
        console.error('PROJECT HISTORY ERROR:', error);
        return res.status(500).json({
            message: error.message
        });
    }
});

// Get one saved project
app.get('/api/projects/:id', async (req, res) => {
    try {
        const { ownerId } = req.query;

        if (!ownerId) {
            return res.status(400).json({
                message: 'Owner ID is required'
            });
        }

        const project = await Project.findOne({
            _id: req.params.id,
            ownerId
        });

        if (!project) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        return res.json({ project });

    } catch (error) {
        console.error('GET SINGLE PROJECT ERROR:', error);
        return res.status(500).json({
            message: error.message
        });
    }
});

// Update saved project
app.put('/api/projects/:id', async (req, res) => {
    try {
        const { ownerId, briefText, answeredItems } = req.body;

        if (!ownerId) {
            return res.status(400).json({
                message: 'Owner ID is required'
            });
        }

        const project = await Project.findOneAndUpdate(
            {
                _id: req.params.id,
                ownerId
            },
            {
                $set: {
                    briefText,
                    answeredItems
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!project) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        return res.json({
            message: 'Project updated successfully',
            project
        });

    } catch (error) {
        console.error('UPDATE PROJECT ERROR:', error);
        return res.status(500).json({
            message: 'Unable to update project'
        });
    }
});

// Generate a unique client share link
app.post('/api/projects/:id/share', async (req, res) => {
    try {
        const { ownerId } = req.body;

        if (!ownerId) {
            return res.status(400).json({
                message: 'Owner ID is required'
            });
        }

        const project = await Project.findOne({
            _id: req.params.id,
            ownerId
        });

        if (!project) {
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        if (!project.shareToken) {
            project.shareToken = crypto.randomBytes(24).toString('hex');
            await project.save();
        }

        return res.json({
            message: 'Share link created',
            shareToken: project.shareToken
        });

    } catch (error) {
        console.error('SHARE LINK ERROR:', error);
        return res.status(500).json({
            message: error.message
        });
    }
});

// Get project details using share token
app.get('/api/client/:token', async (req, res) => {
    try {
        const project = await Project.findOne({
            shareToken: req.params.token
        });

        if (!project) {
            return res.status(404).json({
                message: 'Invalid or expired share link'
            });
        }

        return res.json({
            request: project.request,
            analysis: project.analysis,
            briefText: project.briefText,
            clientResponses: project.clientResponses,
            clientApproved: project.clientApproved
        });

    } catch (error) {
        console.error('CLIENT PROJECT ERROR:', error);
        return res.status(500).json({
            message: error.message
        });
    }
});

// Submit client feedback and approval
app.post('/api/client/:token/respond', async (req, res) => {
    try {
        const { answers, suggestions, approved } = req.body;

        const project = await Project.findOne({
            shareToken: req.params.token
        });

        if (!project) {
            return res.status(404).json({
                message: 'Invalid or expired share link'
            });
        }

        project.clientResponses = {
            answers: answers || {},
            suggestions: suggestions || '',
            submittedAt: new Date()
        };

        project.clientApproved = approved === true;

        await project.save();

        return res.json({
            message: 'Client response submitted successfully',
            clientApproved: project.clientApproved
        });

    } catch (error) {
        console.error('CLIENT RESPONSE ERROR:', error);
        return res.status(500).json({
            message: error.message
        });
    }
});

// Start server after MongoDB connects
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('MongoDB connected successfully!');

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB connection failed:', error);
    });
