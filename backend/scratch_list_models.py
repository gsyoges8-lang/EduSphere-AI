import httpx
import os
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
response = httpx.get(url)
print("Status:", response.status_code)
if response.status_code == 200:
    for model in response.json().get("models", []):
        print(model.get("name"), model.get("supportedGenerationMethods"))
else:
    print(response.text)
