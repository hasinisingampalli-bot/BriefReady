
const express = require('express')
const cors = require('cors')
require('dotenv').config()

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.send('BriefReady Backend is running!')
})

app.post('/api/analyze', async (req, res) => {
  try {
    const { request } = req.body

    if (!request || !request.trim()) {
      return res.status(400).json({
        error: 'Please provide a client request.'
      })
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
`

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
    )

    const data = await response.json()

    if (!response.ok) {
      console.error('Adaption API error:', data)
      return res.status(500).json({
        error: 'AI analysis failed. Please try again.'
      })
    }

    const aiContent = data.choices?.[0]?.message?.content

if (!aiContent || typeof aiContent !== 'string') {
  return res.status(502).json({
    error: 'AI returned an empty response. Please try again.'
  })
}

let analysis

try {
  analysis = JSON.parse(aiContent)
} catch (parseError) {
  console.error('Invalid AI response:', aiContent)

  return res.status(502).json({
    error: 'AI returned an invalid response. Please try again.'
  })
}

if (
  !Array.isArray(analysis.confirmed) ||
  !Array.isArray(analysis.unclear) ||
  !Array.isArray(analysis.missing)
) {
  return res.status(502).json({
    error: 'AI response format was incorrect. Please try again.'
  })
}

res.json(analysis)
  } catch (error) {
    console.error('Analysis error:', error)
    res.status(500).json({
      error: 'Unable to analyse the request. Please try again.'
    })
  }
})

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
