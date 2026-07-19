import httpx
import os
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

for model in ["models/gemini-embedding-001", "models/gemini-embedding-2"]:
    url = f"https://generativelanguage.googleapis.com/v1beta/{model}:embedContent?key={api_key}"
    payload = {
        "model": model,
        "content": {
            "parts": [{"text": "Hello World"}]
        }
    }
    response = httpx.post(url, json=payload)
    print(f"Model: {model}")
    print("Status:", response.status_code)
    if response.status_code == 200:
        val = response.json().get("embedding", {}).get("values", [])
        print("Dimension:", len(val))
    else:
        print(response.text)
