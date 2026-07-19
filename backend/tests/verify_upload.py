import os
import sys
import time
import httpx
import fitz

# Standard connection variables
BASE_URL = "http://127.0.0.1:8080"
UPLOAD_URL = f"{BASE_URL}/api/v1/upload"

def create_valid_pdf(filename: str, content: str, page_count: int = 1):
    """
    Generate a valid PDF containing text.
    """
    doc = fitz.open()
    for i in range(page_count):
        page = doc.new_page()
        page.insert_text((50, 50), f"{content} Page {i + 1}")
    doc.save(filename)
    doc.close()
    print(f"Created valid PDF: {filename} ({page_count} pages)")

def create_empty_pdf(filename: str, page_count: int = 1):
    """
    Generate a PDF with pages but containing zero text.
    """
    doc = fitz.open()
    for _ in range(page_count):
        doc.new_page()
    doc.save(filename)
    doc.close()
    print(f"Created empty text PDF: {filename}")

def create_corrupted_pdf(filename: str):
    """
    Write corrupted arbitrary bytes.
    """
    with open(filename, "wb") as f:
        f.write(b"THIS IS NOT A VALID PDF CORRUPT BYTES %PDF-1.4\x00\x00\x00")
    print(f"Created corrupted PDF: {filename}")

def create_oversized_pdf(filename: str):
    """
    Write dummy PDF headers backed by 11MB of null bytes.
    """
    with open(filename, "wb") as f:
        f.write(b"%PDF-1.4\n" + b"\x00" * (11 * 1024 * 1024))
    print(f"Created oversized PDF: {filename} (exceeds 10MB)")

def run_test_upload(filename: str, expected_status: int, label: str):
    """
    Performs POST request containing file and validates HTTP status.
    """
    print(f"\n--- Running Test: {label} ({filename}) ---")
    if not os.path.exists(filename):
        print(f"Error: {filename} not found.")
        return False

    with open(filename, "rb") as f:
        files = {"file": (os.path.basename(filename), f, "application/pdf")}
        try:
            response = httpx.post(UPLOAD_URL, files=files, timeout=30.0)
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == expected_status:
                print(f"SUCCESS: Received expected status {expected_status}")
                if response.status_code == 201:
                    data = response.json()
                    print(f"Response data: {data}")
                    # Verify generated JSON exists
                    doc_id = data.get("document_id")
                    json_path = os.path.join("storage", "processed", f"{doc_id}.json")
                    if os.path.exists(json_path):
                        print(f"SUCCESS: Processed JSON created at: {json_path}")
                        with open(json_path, "r", encoding="utf-8") as jf:
                            import json
                            raw_json = json.load(jf)
                            print(f"Reading time (mins): {raw_json['metadata']['estimated_reading_time_minutes']}")
                            print(f"Processed meta keys: {[k for k in raw_json.keys()]}")
                    else:
                        print(f"FAIL: JSON not found at {json_path}")
                        return False
                else:
                    print(f"Response Error: {response.text}")
                return True
            else:
                print(f"FAIL: Expected status {expected_status}, but got {response.status_code}")
                print(f"Response: {response.text}")
                return False
        except Exception as e:
            print(f"FAIL: Network error during request: {str(e)}")
            return False

def clean_temp_files(files: list):
    for f in files:
        if os.path.exists(f):
            os.remove(f)
            print(f"Cleaned up temp file: {f}")

def main():
    print("Initializing PDF generation...")
    # Filenames definitions
    single_pdf = "temp_single.pdf"
    multi_pdf = "temp_multi.pdf"
    empty_pdf = "temp_empty.pdf"
    corrupt_pdf = "temp_corrupt.pdf"
    oversized_pdf = "temp_large.pdf"

    # 1. Create temporary PDFs
    create_valid_pdf(single_pdf, "EduSphere AI is an interactive digital study companion. It parses textbook files easily.", page_count=1)
    create_valid_pdf(multi_pdf, "Mitochondria are double-membraned cell organelles. Cellular energy molecules are synthesized.", page_count=4)
    create_empty_pdf(empty_pdf, page_count=2)
    create_corrupted_pdf(corrupt_pdf)
    create_oversized_pdf(oversized_pdf)

    # 2. Run upload tests
    tests_passed = True
    
    # Test 1: Single Page (Expected: 201 Created)
    if not run_test_upload(single_pdf, 201, "Single-page valid PDF"):
        tests_passed = False

    # Test 2: Multi Page (Expected: 201 Created)
    if not run_test_upload(multi_pdf, 201, "Multi-page valid PDF"):
        tests_passed = False

    # Test 3: Corrupted PDF (Expected: 422 Unprocessable Entity)
    if not run_test_upload(corrupt_pdf, 422, "Corrupted PDF"):
        tests_passed = False

    # Test 4: Empty text PDF (Expected: 422 Unprocessable Entity)
    if not run_test_upload(empty_pdf, 422, "Empty text PDF"):
        tests_passed = False

    # Test 5: Oversized PDF (Expected: 413 Payload Too Large)
    if not run_test_upload(oversized_pdf, 413, "Oversized PDF (>10MB)"):
        tests_passed = False

    # Cleanup temporary local test files
    clean_temp_files([single_pdf, multi_pdf, empty_pdf, corrupt_pdf, oversized_pdf])

    if tests_passed:
        print("\n==============================")
        print("ALL TESTS PASSED SUCCESSFULLY!")
        print("==============================")
        sys.exit(0)
    else:
        print("\n==============================")
        print("SOME TESTS ENCOUNTERED FAILURES.")
        print("==============================")
        sys.exit(1)

if __name__ == "__main__":
    main()
