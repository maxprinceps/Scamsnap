"""
ScamSnap backend — FastAPI app using Google Gemini for scam analysis.
Free tier via Google AI Studio, no credit card needed.
"""

import os
import json
import base64
import google.generativeai as genai
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="ScamSnap API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("ALLOWED_ORIGINS", "*").split(","),
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)

genai.configure(api_key=os.environ["GOOGLE_API_KEY"])
model = genai.GenerativeModel("gemini-1.5-flash")

SYSTEM = """You are ScamSnap, an expert scam detection AI. Analyze the provided content for scams, phishing, fake jobs, and fraud.

Reply ONLY with valid JSON — no markdown, no code fences, nothing else:
{"risk_score":<0-100>,"verdict":"safe"|"suspicious"|"scam","scam_type":<string or null>,"summary":"<one sentence>","red_flags":[{"flag":"<name>","explanation":"<one sentence>"}],"confidence":"high"|"medium"|"low"}

Scoring: 0-30=safe, 31-60=suspicious, 61-100=scam.
Jobs: unrealistic pay, vague role, upfront fees, over-eager hiring, personal info requests.
Emails/messages: urgency, impersonation, fake links, credential/money requests, grammar issues.
Return empty array for red_flags if safe. 1-2 for suspicious. 3-5 for clear scams. Be specific."""


class AnalyzeRequest(BaseModel):
    text: Optional[str] = None
    image_base64: Optional[str] = None
    image_media_type: Optional[str] = "image/jpeg"


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    if not req.text and not req.image_base64:
        raise HTTPException(status_code=422, detail="Provide text or image.")

    parts = [SYSTEM + "\n\n"]

    if req.image_base64:
        parts.append({
            "mime_type": req.image_media_type,
            "data": base64.b64decode(req.image_base64),
        })

    parts.append(
        f"Analyze this for scams:\n\n{req.text}" if req.text
        else "Analyze this screenshot for scams or fraud."
    )

    try:
        response = model.generate_content(parts)
        raw = response.text.strip().replace("```json", "").replace("```", "").strip()
        result = json.loads(raw)
        return result

    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Failed to parse AI response.")
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
