# EduSphere AI - Backend (Phase 4.1 Bootstrap)

This is the FastAPI backend foundation skeleton for **EduSphere AI** (AI-Powered Educational Knowledge Platform), built for the NxtWave Idea2Impact Hackathon 2026.

## Folder Structure
```
backend/
├── .env.example
├── .gitignore
├── README.md
├── requirements.txt
├── app/
│   ├── main.py
│   ├── api/
│   │   └── v1/
│   │       └── routes/
│   │           └── __init__.py
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── constants.py
│   │   └── logging.py
│   ├── exceptions/
│   ├── middleware/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   └── utils/
└── storage/
    ├── cache/
    ├── chunks/
    ├── processed/
    ├── uploads/
    └── vectors/
```

## How to Run

1. **Create and Activate a Virtual Environment:**
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

2. **Install Dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure Environment Variables:**
   Copy `.env.example` to `.env` and adjust settings as needed:
   ```bash
   copy .env.example .env
   ```

4. **Start the FastAPI Development Server:**
   ```bash
   uvicorn app.main:app --reload
   ```

5. **Access Documentation:**
   - Swagger Interactive API documentation: [http://localhost:8000/docs](http://localhost:8000/docs)
   - ReDoc documentation: [http://localhost:8000/redoc](http://localhost:8000/redoc)
   - Health status endpoint: [http://localhost:8000/health](http://localhost:8000/health)
