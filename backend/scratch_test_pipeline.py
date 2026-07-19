import os
import sys
import time
import httpx
import fitz

BASE_URL = "http://127.0.0.1:8000"

def create_valid_pdf(filename: str, content: str, page_count: int = 1):
    doc = fitz.open()
    for i in range(page_count):
        page = doc.new_page()
        page.insert_text((50, 50), f"{content} Page {i + 1}. Cellular respiration takes place in mitochondria.")
    doc.save(filename)
    doc.close()
    print(f"Created valid PDF: {filename} ({page_count} pages)")

def main():
    # 1. Create a temporary PDF
    pdf_filename = "temp_pipeline_test.pdf"
    content = "EduSphere AI is an interactive digital study companion. Mitochondria are double-membraned cell organelles responsible for energy production."
    create_valid_pdf(pdf_filename, content, page_count=2)

    client = httpx.Client(timeout=180.0)

    try:
        # 2. Upload PDF
        print("\n1. Uploading PDF...")
        with open(pdf_filename, "rb") as f:
            files = {"file": (pdf_filename, f, "application/pdf")}
            response = client.post(f"{BASE_URL}/api/v1/upload", files=files)
        
        if response.status_code != 201:
            print(f"FAIL: Upload failed with status {response.status_code}: {response.text}")
            sys.exit(1)
        
        upload_data = response.json()
        doc_id = upload_data.get("document_id")
        print(f"SUCCESS: Uploaded. Document ID: {doc_id}")

        # 3. Index Document (Chunks, Embeddings, Index, Workspace)
        print("\n2. Indexing Document (this calls Gemini embedding & workspace generation)...")
        response = client.post(f"{BASE_URL}/api/v1/index/{doc_id}")
        if response.status_code != 200:
            print(f"FAIL: Indexing failed with status {response.status_code}: {response.text}")
            sys.exit(1)
        
        index_data = response.json()
        print(f"SUCCESS: Indexed. Chunks count: {index_data.get('chunks_count')}")

        # 4. Get Study Workspace
        print("\n3. Retrieving Study Workspace...")
        response = client.get(f"{BASE_URL}/api/v1/workspace/{doc_id}")
        if response.status_code != 200:
            print(f"FAIL: Retrieving workspace failed with status {response.status_code}: {response.text}")
            sys.exit(1)
        
        workspace_data = response.json()
        print(f"SUCCESS: Workspace generated successfully.")
        print(f"Executive Summary snippet: {workspace_data.get('executive_summary')[:100]}...")
        print(f"Key Concepts: {workspace_data.get('key_concepts')}")
        print(f"Estimated Difficulty: {workspace_data.get('estimated_difficulty')}")
        print(f"Estimated Study Time: {workspace_data.get('estimated_study_time')}")

        # 5. Semantic Search
        print("\n4. Testing Semantic Search...")
        search_payload = {
            "query": "Where does cellular respiration take place?",
            "document_ids": [doc_id],
            "n_results": 3
        }
        response = client.post(f"{BASE_URL}/api/v1/search", json=search_payload)
        if response.status_code != 200:
            print(f"FAIL: Semantic Search failed with status {response.status_code}: {response.text}")
            sys.exit(1)
        
        search_data = response.json()
        print(f"SUCCESS: Semantic search returned {len(search_data)} results.")
        for idx, res in enumerate(search_data):
            print(f"Result {idx+1}: Chunk ID: {res.get('chunk_id')}, Similarity: {res.get('similarity_score')}, Text: {res.get('chunk_text')}")

        # 6. AI Tutor Chat
        print("\n5. Testing AI Tutor...")
        chat_payload = {
            "message": "Explain what mitochondria do in simple terms based on the textbook.",
            "document_id": doc_id
        }
        response = client.post(f"{BASE_URL}/api/v1/chat", json=chat_payload)
        if response.status_code != 200:
            print(f"FAIL: AI Tutor failed with status {response.status_code}: {response.text}")
            sys.exit(1)
        
        chat_data = response.json()
        print(f"SUCCESS: AI Tutor responded.")
        print(f"Tutor Answer: {chat_data.get('answer')}")
        print(f"Citations (Page Numbers): {chat_data.get('page_numbers')}")
        print(f"Follow-up Questions: {chat_data.get('follow_up_questions')}")

        print("\n=== PIPELINE TEST COMPLETED SUCCESSFULLY! ===")

    finally:
        # Clean up
        if os.path.exists(pdf_filename):
            os.remove(pdf_filename)
            print(f"Cleaned up {pdf_filename}")

if __name__ == "__main__":
    main()
