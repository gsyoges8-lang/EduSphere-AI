import os
import json
import httpx
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

model = "models/gemini-2.5-flash"
url = f"https://generativelanguage.googleapis.com/v1beta/{model}:generateContent?key={api_key}"

schema = {
    "type": "OBJECT",
    "properties": {
        "summary": {
            "type": "STRING",
            "description": "A brief summary of the text"
        },
        "tags": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "List of keywords or tags"
        }
    },
    "required": ["summary", "tags"]
}

payload = {
    "contents": [
        {
            "parts": [{"text": "Mitochondria are the powerhouse of the cell."}]
        }
    ],
    "generationConfig": {
        "responseMimeType": "application/json",
        "responseSchema": schema
    }
}

response = httpx.post(url, json=payload, timeout=30.0)
print("Status:", response.status_code)
print("Response text:")
print(response.text)
