#!/usr/bin/env python3
"""
SutraFlow Local Zero-PHI 200-Page PDF OCR & Page-Indexed Ingestion Engine
===========================================================================
Upgrades legacy convert_pdf_ocr.py into a fast, hybrid, 100% local OCR tool:
  1. Extracts embedded text layers in <1ms per page via PyMuPDF (fitz).
  2. Automatically runs offline Neural OCR (RapidOCR ONNX) ONLY on scanned
     image pages (zero cloud upload, zero PHI egress, no external binary).
  3. Writes two structured Markdown artifacts to your active Vault / AI Drive:
     - <stem>_OCR.md   (full page-anchored text: ## [PAGE 001] ... ## [PAGE 200])
     - <stem>_INDEX.md (compact page map with dates, char counts & preview)
"""

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path


DATE_RE = re.compile(
    r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b",
    re.IGNORECASE,
)


def ingest_pdf_ocr(
    pdf_path: str,
    output_dir: str = "AI_GENERATED_DOCS/ocr_ingested",
    start_page: int = 1,
    end_page: int = 0,
    dpi: int = 200,
    force_ocr: bool = False,
) -> dict:
    t0 = time.time()
    src = Path(pdf_path)
    if not src.exists() or not src.is_file():
        return {"success": False, "error": f"PDF file not found: {pdf_path}"}

    try:
        import pymupdf as fitz  # PyMuPDF
    except ImportError:
        return {"success": False, "error": "PyMuPDF (fitz) is not installed. Run: python -m pip install --break-system-packages pymupdf rapidocr-onnxruntime"}

    ocr_engine = None
    ocr_engine_name = "none"

    def get_ocr():
        nonlocal ocr_engine, ocr_engine_name
        if ocr_engine is not None:
            return ocr_engine
        try:
            from rapidocr_onnxruntime import RapidOCR
            ocr_engine = RapidOCR()
            ocr_engine_name = "rapidocr-onnxruntime"
            return ocr_engine
        except Exception:
            return None

    out_root = Path(output_dir)
    out_root.mkdir(parents=True, exist_ok=True)
    safe_stem = re.sub(r"[^A-Za-z0-9._-]+", "_", src.stem).strip("_") or "document"
    ocr_md_path = out_root / f"{safe_stem}_OCR.md"
    index_md_path = out_root / f"{safe_stem}_INDEX.md"

    doc = fitz.open(str(src))
    total_pages = len(doc)
    p_start = max(1, int(start_page or 1))
    p_end = min(total_pages, int(end_page)) if end_page and int(end_page) > 0 else total_pages

    ocr_sections = [
        f"# OCR & Text Extraction: {src.name}",
        f"- **Source PDF:** `{src}`",
        f"- **Pages Processed:** {p_start}–{p_end} of {total_pages}",
        f"- **Privacy Mode:** 100% Local Zero-PHI Pipeline\n",
        "---",
    ]
    index_rows = [
        f"# Page Index: {src.name}",
        f"- **Source:** `{src}` | **Full OCR Text:** `{ocr_md_path}`",
        f"- **Pages Processed:** {p_start}–{p_end} of {total_pages}\n",
        "| Page | Mode | Chars | Dates Found | First Line / Preview |",
        "| :---: | :---: | :---: | :--- | :--- |",
    ]

    text_layer_pages = 0
    ocr_pages = 0
    total_chars = 0
    mat = fitz.Matrix(dpi / 72.0, dpi / 72.0)

    for pno in range(p_start, p_end + 1):
        page = doc[pno - 1]
        extracted = "" if force_ocr else (page.get_text("text") or "").strip()
        mode = "TEXT"

        if len(extracted) < 40:
            engine = get_ocr()
            if engine is not None:
                pix = page.get_pixmap(matrix=mat, colorspace=fitz.csRGB)
                img_bytes = pix.tobytes("png")
                result, _ = engine(img_bytes)
                if result:
                    extracted = "\n".join(str(line[1]) for line in result if len(line) >= 2).strip()
                mode = "OCR"
                ocr_pages += 1
            else:
                mode = "SCANNED_NO_OCR"
        else:
            text_layer_pages += 1

        total_chars += len(extracted)
        dates = list(dict.fromkeys(DATE_RE.findall(extracted)))[:3]
        first_line = next((ln.strip() for ln in extracted.splitlines() if ln.strip()), "(blank page)")
        first_line_clean = first_line.replace("|", "/").replace("\r", "")[:95]

        ocr_sections.append(f"\n## [PAGE {pno:03d}] ({mode})\n\n{extracted or '*(blank or unreadable page)*'}\n")
        index_rows.append(
            f"| {pno:03d} | {mode} | {len(extracted)} | {', '.join(dates) if dates else '—'} | {first_line_clean} |"
        )

    doc.close()

    ocr_md_path.write_text("\n".join(ocr_sections), encoding="utf-8")
    index_md_path.write_text("\n".join(index_rows) + "\n", encoding="utf-8")

    elapsed = round(time.time() - t0, 2)
    return {
        "success": True,
        "source_pdf": str(src),
        "total_pages": total_pages,
        "pages_processed": p_end - p_start + 1,
        "text_layer_pages": text_layer_pages,
        "ocr_pages": ocr_pages,
        "ocr_engine": ocr_engine_name,
        "total_chars": total_chars,
        "elapsed_sec": elapsed,
        "ocr_md_path": str(ocr_md_path.resolve()),
        "index_md_path": str(index_md_path.resolve()),
    }


def main():
    parser = argparse.ArgumentParser(description="SutraFlow Local 200-Page PDF OCR & Indexing Engine")
    parser.add_argument("--pdf", required=True, help="Path to PDF file")
    parser.add_argument("--out", default="AI_GENERATED_DOCS/ocr_ingested", help="Output directory")
    parser.add_argument("--start-page", type=int, default=1)
    parser.add_argument("--end-page", type=int, default=0)
    parser.add_argument("--dpi", type=int, default=200)
    parser.add_argument("--force-ocr", action="store_true")
    args = parser.parse_args()

    res = ingest_pdf_ocr(
        pdf_path=args.pdf,
        output_dir=args.out,
        start_page=args.start_page,
        end_page=args.end_page,
        dpi=args.dpi,
        force_ocr=args.force_ocr,
    )
    print(json.dumps(res))
    sys.exit(0 if res.get("success") else 1)


if __name__ == "__main__":
    main()
