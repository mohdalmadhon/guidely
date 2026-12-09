from io import BytesIO
from pathlib import Path


class ExtractError(Exception):
    pass


def is_pdf(name) -> bool:
    return Path(str(name)).suffix.lower() == ".pdf"


def pdf_text(data: bytes) -> str:
    try:
        from pypdf import PdfReader
    except ImportError:
        raise ExtractError("PDF support needs the pypdf package. Run: uv add pypdf")

    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted and not reader.decrypt(""):
            raise ExtractError("is password-protected, so its text can't be read.")
        pages = [(page.extract_text() or "").strip() for page in reader.pages]
    except ExtractError:
        raise
    except Exception:
        raise ExtractError("couldn't be read as a PDF. It may be corrupted.")

    return "\n\n".join(f"## Page {number}\n{text}" for number, text in enumerate(pages, 1) if text)


def document_text(path: Path) -> str:
    if is_pdf(path):
        return pdf_text(path.read_bytes())
    return path.read_text(encoding="utf-8", errors="replace")
