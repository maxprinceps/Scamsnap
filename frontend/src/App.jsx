import { useState, useRef } from "react"

const API = import.meta.env.VITE_API_URL || "http://localhost:8000"

export default function App() {
  const [tab, setTab] = useState("text")
  const [text, setText] = useState("")
  const [img, setImg] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [drag, setDrag] = useState(false)
  const fileRef = useRef()

  const loadFile = (file) => {
    if (!file?.type.startsWith("image/")) return
    const reader = new FileReader()
    reader.onload = (e) => setImg({
      b64: e.target.result.split(",")[1],
      type: file.type,
      preview: e.target.result,
    })
    reader.readAsDataURL(file)
  }

  const canRun =
    (tab === "text" && text.trim()) ||
    (tab === "image" && img) ||
    (tab === "both" && (text.trim() || img))

  const run = async () => {
    if (!canRun || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const body = {}
      if (text.trim() && tab !== "image") body.text = text
      if (img && tab !== "text") {
        body.image_base64 = img.b64
        body.image_media_type = img.type
      }
      const res = await fetch(`${API}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      setResult(await res.json())
    } catch {
      setError("Analysis failed — make sure the backend is running.")
    } finally {
      setLoading(false)
    }
  }

  const col = (s) => s <= 30 ? "var(--success)" : s <= 60 ? "var(--warn)" : "var(--danger)"
  const bg  = (s) => s <= 30 ? "var(--success-bg)" : s <= 60 ? "var(--warn-bg)" : "var(--danger-bg)"
  const lbl = (v) => v === "safe" ? "✓ Looks safe" : v === "suspicious" ? "⚠ Suspicious" : "✗ Scam detected"

  return (
    <div className="wrap">
      <header className="header">
        <div className="logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3L4 7v5c0 4.4 3.4 8.5 8 9.5 4.6-1 8-5.1 8-9.5V7l-8-4z"/>
            <path d="M9 12l2 2 4-4"/>
          </svg>
          <span>ScamSnap</span>
        </div>
        <p className="tagline">Paste text or drop a screenshot — get a verdict in seconds</p>
      </header>

      <div className="tabs" role="tablist">
        {[["text", "Text"], ["image", "Screenshot"], ["both", "Both"]].map(([t, l]) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`tab${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>{l}</button>
        ))}
      </div>

      {(tab === "text" || tab === "both") && (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a job posting, email, message, or any suspicious text here..."
          className="textarea"
        />
      )}

      {(tab === "image" || tab === "both") && (
        <div
          className={`dropzone${drag ? " over" : ""}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); loadFile(e.dataTransfer.files[0]) }}
        >
          {img ? (
            <>
              <img src={img.preview} alt="Uploaded screenshot preview" className="preview" />
              <p className="drop-sub">Click to replace</p>
            </>
          ) : (
            <>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="drop-icon" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <p className="drop-hint">Drop screenshot here or click to upload</p>
              <p className="drop-sub">PNG, JPG, WebP</p>
            </>
          )}
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => loadFile(e.target.files[0])} />
        </div>
      )}

      <button className="btn-analyze" onClick={run} disabled={!canRun || loading}>
        {loading ? "Scanning..." : "Analyze"}
      </button>

      {error && <div className="error-box">{error}</div>}

      {result && (
        <div className="result">
          <div className="result-head" style={{ background: bg(result.risk_score) }}>
            <div className="vrow">
              <span className="vlabel" style={{ color: col(result.risk_score) }}>{lbl(result.verdict)}</span>
              <span className="score" style={{ color: col(result.risk_score) }}>{result.risk_score}<span>/100</span></span>
            </div>
            <div className="bar-bg">
              <div className="bar-fill" style={{ width: `${result.risk_score}%`, background: col(result.risk_score) }} />
            </div>
          </div>

          <div className="sec">
            <p className="sec-label">Analysis</p>
            <p className="summary">{result.summary}</p>
            {result.scam_type && <span className="type-badge">{result.scam_type}</span>}
          </div>

          {result.red_flags?.length > 0 ? (
            <div className="sec">
              <p className="sec-label">Red flags ({result.red_flags.length})</p>
              {result.red_flags.map((f, i) => (
                <div key={i} className="flag">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2, color: "var(--warn)" }} aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  <div>
                    <p className="flag-name">{f.flag}</p>
                    <p className="flag-exp">{f.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : result.verdict === "safe" && (
            <div className="sec safe-note">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              No suspicious patterns found
            </div>
          )}

          <div className="result-foot">
            Confidence: {result.confidence} · AI analysis — always verify independently
          </div>
        </div>
      )}
    </div>
  )
}
