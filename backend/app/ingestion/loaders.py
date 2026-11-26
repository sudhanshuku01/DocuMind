from typing import BinaryIO

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from xml.etree.ElementTree import ParseError
from zipfile import BadZipFile

import docx2txt


def load_pdf(file_stream: BinaryIO, filename: str) -> list[dict]:
    try:
        reader = PdfReader(file_stream)
        if reader.is_encrypted:
            raise ValueError("Encrypted PDFs are not supported yet.")

        documents = []
        for page_number, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            text = text.strip()

            if text:
                documents.append(
                    {
                        "page_content": text,
                        "metadata": {"source": filename, "page": page_number},
                    }
                )
        if not documents:
            raise ValueError("No extractable text was found in this PDF.")

        return documents

    except PdfReadError as error:
        raise ValueError("The uploaded PDF could not be read.") from error


def load_txt(file_stream: BinaryIO, filename: str) -> list[dict]:
    raw_content = file_stream.read()
    try:
        text = raw_content.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise ValueError(
            "This TXT file could not decoded. Please use UTF-8 encoding."
        ) from error
    text = text.strip()

    if not text:
        raise ValueError("The uploaded TXT file contains no text.")

    return [{"page_content": text, "metadata": {"source": filename}}]


def load_docx(file_stream: BinaryIO, filename: str) -> list[dict]:
    try:
        text = docx2txt.process(file_stream)
    except (BadZipFile, KeyError, ParseError) as error:
        raise ValueError("The uploaded DOCX file could not be read.") from error

    text = text.strip()

    if not text:
        raise ValueError("The uploaded DOCX file contains no text.")

    return [
        {
            "page_content": text,
            "metadata": {
                "source": filename,
            },
        }
    ]
