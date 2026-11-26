import unittest
from io import BytesIO
from zipfile import ZipFile

from pypdf import PdfWriter

from app.ingestion.loaders import load_docx, load_pdf, load_txt


class DocumentLoaderTests(unittest.TestCase):
    def test_txt_preserves_text_and_source_and_removes_utf8_bom(self):
        document = load_txt(
            BytesIO(b"\xef\xbb\xbf  Neural networks.\n\nEmbeddings.  "), "notes.txt"
        )
        self.assertEqual(document[0]["page_content"], "Neural networks.\n\nEmbeddings.")
        self.assertEqual(document[0]["metadata"], {"source": "notes.txt"})

    def test_whitespace_only_txt_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "contains no text"):
            load_txt(BytesIO(b" \n\t "), "empty.txt")

    def test_non_utf8_txt_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "UTF-8"):
            load_txt(BytesIO(b"\xff\xfe\xfa"), "invalid.txt")

    def test_docx_extracts_paragraphs_and_source(self):
        stream = BytesIO()
        with ZipFile(stream, "w") as archive:
            archive.writestr(
                "word/document.xml",
                '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
                "<w:body><w:p><w:r><w:t>Return within 30 days.</w:t></w:r></w:p>"
                "</w:body></w:document>",
            )
        stream.seek(0)
        documents = load_docx(stream, "policy.docx")
        self.assertEqual(documents[0]["page_content"], "Return within 30 days.")
        self.assertEqual(documents[0]["metadata"]["source"], "policy.docx")

    def test_renamed_text_file_is_not_accepted_as_docx(self):
        with self.assertRaisesRegex(ValueError, "could not be read"):
            load_docx(BytesIO(b"This is not a DOCX archive."), "fake.docx")

    def test_pdf_without_extractable_text_is_rejected(self):
        stream = BytesIO()
        writer = PdfWriter()
        writer.add_blank_page(width=72, height=72)
        writer.write(stream)
        stream.seek(0)
        with self.assertRaisesRegex(ValueError, "No extractable text"):
            load_pdf(stream, "blank.pdf")
