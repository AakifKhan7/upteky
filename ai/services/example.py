import re


def analyze_text(text):
    words = re.findall(r"[a-z0-9']+", text.lower())
    return {
        "normalizedText": " ".join(words),
        "wordCount": len(words),
        "uniqueWordCount": len(set(words)),
    }
