import os
import sys

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings

def test_api_key():
    key = settings.GEMINI_API_KEY
    if not key:
        print("API_KEY_ERROR: GEMINI_API_KEY is empty or None.")
        sys.exit(1)
    elif key == "YOUR_GEMINI_API_KEY_HERE":
        print("API_KEY_ERROR: GEMINI_API_KEY is still the default placeholder.")
        sys.exit(2)
    else:
        # Success, do not print the key for security reasons
        print(f"API_KEY_SUCCESS: Loaded key of length {len(key)} successfully.")
        sys.exit(0)

if __name__ == "__main__":
    test_api_key()
