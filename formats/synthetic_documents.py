"""Local PDF/DOCX round-trip adapter. Only known generated synthetic records are processed."""
from pathlib import Path
from io import BytesIO
import json, hashlib
from reportlab.pdfgen import canvas
from docx import Document
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
def load_records():
    return json.loads((ROOT/'fixtures/records.json').read_text())
def make_pdf(text):
    result=BytesIO()
    c=canvas.Canvas(result,pagesize=(612,792), invariant=1)
    t=c.beginText(40,750);t.setFont('Helvetica',10);t.setLeading(15)
    for line in text.splitlines(): t.textLine(line)
    c.drawText(t);c.save();return result.getvalue()
def make_docx(text):
    b=BytesIO();d=Document()
    for line in text.splitlines():d.add_paragraph(line)
    d.save(b);return b.getvalue()
def extract_pdf(data):
    return '\n'.join(page.extract_text().strip() for page in PdfReader(BytesIO(data)).pages)
def extract_docx(data):
    return '\n'.join(p.text for p in Document(BytesIO(data)).paragraphs)
def main():
    out=ROOT/'fixtures/documents';out.mkdir(exist_ok=True)
    rows=[]
    for record in load_records():
        text=record['text'];candidate=record['id']
        for ext,make,extract in [('pdf',make_pdf,extract_pdf),('docx',make_docx,extract_docx),('txt',lambda t:t.encode(),lambda b:b.decode())]:
            data=make(text);(out/f'{candidate}.{ext}').write_bytes(data)
            actual=extract(data).strip()
            rows.append({'id':candidate,'format':ext,'exact':actual==text,'text':actual,'sha256':hashlib.sha256(data).hexdigest()})
    (ROOT/'fixtures/roundtrip.json').write_text(json.dumps(rows,indent=2)+'\n')
    if not all(r['exact'] for r in rows):raise SystemExit('Round-trip mismatch')
    print(f'{len(rows)}/{len(rows)} synthetic file round-trips exact')
if __name__=='__main__':main()
