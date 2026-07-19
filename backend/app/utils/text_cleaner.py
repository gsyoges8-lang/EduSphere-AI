import re

def clean_text(text: str) -> str:
    """
    Cleans extracted raw page text:
    - Removes broken unicode replacements and null bytes.
    - Standardizes carriage returns.
    - Replaces excessive consecutive blank lines with a single blank line.
    - Strips leading and trailing line margins.
    - Replaces consecutive horizontal spaces with a single space.
    """
    if not text:
        return ""
    
    # 1. Strip null bytes and unknown Unicode characters
    text = text.replace("\u0000", "").replace("\ufffd", "")
    
    # 2. Unify carriage returns to standard newlines
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    
    # 3. Strip excessive horizontal spaces/tabs
    text = re.sub(r'[ \t]+', ' ', text)
    
    # 4. Clean line margins
    lines = [line.strip() for line in text.split("\n")]
    
    # 5. Filter out empty lines from causing huge gaps
    cleaned_lines = []
    prev_was_empty = False
    
    for line in lines:
        if line == "":
            if not prev_was_empty:
                cleaned_lines.append("")
                prev_was_empty = True
        else:
            cleaned_lines.append(line)
            prev_was_empty = False
            
    # Reassemble and strip outer bounds
    result = "\n".join(cleaned_lines)
    return result.strip()
