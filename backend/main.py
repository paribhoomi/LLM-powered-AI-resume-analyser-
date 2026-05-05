import io
import os
import json
import pdfplumber
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from groq import Groq  # Using the official Groq SDK
from dotenv import load_dotenv


load_dotenv()

app = FastAPI(title="Groq Resume Analyzer")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


client = Groq(
    api_key=os.getenv("GROQ_API_KEY"),
)

SYSTEM_PROMPT = """
You are an expert Technical Recruiter. Analyze the RESUME against the JOB DESCRIPTION.
You must return a valid JSON object.
Structure:
{
  "match_score": <int 0-100>,
  "matched_skills": [],
  "missing_skills": [],
  "strengths": [],
  "weaknesses": [],
  "suggestions": [],
  "improved_bullets": []
}
"""

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extracts text using pdfplumber."""
    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            text = "\n".join([page.extract_text() for page in pdf.pages if page.extract_text()])
        return text.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"PDF Extraction Error: {str(e)}")

@app.get("/", response_class=HTMLResponse)
async def index():
    return """
    <html>
        <body style="font-family: sans-serif; max-width: 600px; margin: 50px auto; background-color: #f4f4f9;">
            <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h2>⚡ Groq-Powered Resume Analyzer</h2>
                <form action="/analyze" method="post" enctype="multipart/form-data">
                    <label><strong>Upload Resume (PDF):</strong></label><br>
                    <input type="file" name="resume" accept=".pdf" required style="margin: 10px 0;"><br><br>
                    <label><strong>Job Description:</strong></label><br>
                    <textarea name="job_description" rows="8" style="width:100%; border: 1px solid #ccc; border-radius: 4px;" required placeholder="Paste JD here..."></textarea><br><br>
                    <button type="submit" style="padding: 12px 24px; background-color: #f65e3b; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
                        Analyze Instantly
                    </button>
                </form>
            </div>
        </body>
    </html>
    """

@app.post("/analyze")
async def analyze_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
):
    # 1. Read and Extract text from PDF
    content = await resume.read()
    resume_text = extract_text_from_pdf(content)
    
    if not resume_text:
        return JSONResponse(status_code=400, content={"error": "PDF is empty or unreadable."})

    try:
        # 2. API Call to Groq
        # We use llama-3.3-70b-versatile for high-quality reasoning
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"RESUME:\n{resume_text}\n\nJD:\n{job_description}"}
            ],
            temperature=0.1,
            response_format={"type": "json_object"} # Groq supports JSON mode
        )

        # 3. Parse and Return
        return json.loads(response.choices[0].message.content)

    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Groq API Error: {str(e)}"})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)