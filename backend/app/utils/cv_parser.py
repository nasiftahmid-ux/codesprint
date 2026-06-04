"""CV text extraction utilities — PDF and DOCX."""
import fitz  # PyMuPDF
from docx import Document
import io


def extract_pdf_text(content: bytes) -> str:
    """Extract text from PDF bytes using PyMuPDF."""
    doc = fitz.open(stream=content, filetype="pdf")
    text_parts = []
    for page in doc:
        text_parts.append(page.get_text())
    doc.close()
    return "\n".join(text_parts).strip()


def extract_docx_text(content: bytes) -> str:
    """Extract text from DOCX bytes."""
    doc = Document(io.BytesIO(content))
    text_parts = []
    for para in doc.paragraphs:
        if para.text.strip():
            text_parts.append(para.text)
    return "\n".join(text_parts).strip()


def extract_text(content: bytes, content_type: str) -> str:
    """Route to correct extractor based on content type."""
    if "pdf" in content_type:
        return extract_pdf_text(content)
    elif "wordprocessing" in content_type or "docx" in content_type:
        return extract_docx_text(content)
    else:
        raise ValueError(f"Unsupported content type: {content_type}")
