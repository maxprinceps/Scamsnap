# ScamSnap

Paste a job posting, email, or suspicious message — get an instant AI verdict with a risk score and specific red flags.

**Live demo**: [your-url-here]

---

## What it does

- Analyzes text and screenshots for scams, phishing, fake jobs, and fraud
- Returns a 0–100 risk score with verdict (safe / suspicious / scam)
- Lists specific red flags with plain-English explanations
- Handles job postings, emails, messages, and screenshots

---

## Stack

- **Frontend**: React + Vite — deployed on Vercel
- **Backend**: FastAPI — deployed on Render
- **AI**: Anthropic Claude (Haiku) — fast and cheap for this use case

---

## Local setup

### Backend

```bash
cd backend
pip install -r requirements.txt

# Create .env
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env

uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install

# Create .env.local
echo "VITE_API_URL=http://localhost:8000" > .env.local

npm run dev
```

---

## Deploy

### Backend → Render

1. Push to GitHub
2. New Web Service on [render.com](https://render.com)
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variable: `ANTHROPIC_API_KEY=sk-ant-...`

### Frontend → Vercel

1. New project on [vercel.com](https://vercel.com)
2. Root directory: `frontend`
3. Add environment variable: `VITE_API_URL=https://your-render-url.onrender.com`
4. Deploy

---

## API

```
POST /analyze
Content-Type: application/json

{
  "text": "string (optional)",
  "image_base64": "string (optional)",
  "image_media_type": "image/jpeg"
}
```

Response:
```json
{
  "risk_score": 82,
  "verdict": "scam",
  "scam_type": "Fake job posting",
  "summary": "This posting requests upfront payment and offers unrealistic compensation.",
  "red_flags": [
    { "flag": "Upfront fee", "explanation": "Legitimate jobs never ask you to pay to get started." },
    { "flag": "Unrealistic pay", "explanation": "$500/hour for data entry is not credible." }
  ],
  "confidence": "high"
}
```

---

## Cost

Haiku costs ~$0.25 per 1M input tokens. A typical scam check is ~500 tokens. That's **2000 checks per dollar**. At 10k users/month with 2 checks each: ~$10/month in API costs.
