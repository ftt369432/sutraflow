---
description: Workflow for compiling case briefs, citation maps, or pleadings into a printable HTML or PDF view.
---

# 📋 WORKFLOW: GENERATING PRINTABLE HTML COMPILATIONS

Use this workflow whenever the user asks to compile case briefs, citation maps, or pleadings into a "printable view" or "PDF-ready format."

---

## 🎨 HTML/CSS Design Specifications
To ensure professional-grade, bound-book appearance when printed from a web browser, the output HTML file must adhere to the following styling protocol:

1.  **Typography:**
    *   **Body & Headings:** Use Georgia, Times New Roman, or standard serif fonts.
    *   **Line-Height:** 1.6 for high readability.
    *   **Page Margins:** Max-width of `900px` for screen reading, auto-centered.

2.  **Visual Elements:**
    *   **Blockquotes:** 4px dark gray left border, light gray background (`#f9f9f9`), italic text. Used for verbatim quotes.
    *   **Tables:** Collapse borders, header row shaded light gray (`#f2f2f2`), clean gray gridlines (`#ddd`).
    *   **Headings:** Modern sizes with h1 having a bottom border to delineate major sections.

3.  **Print Optimization (`@media print`):**
    *   **Page Breaks:** Apply `page-break-before: always;` to every major logical section (e.g., each individual brief or citation map) so sections start on new pages.
    *   **Width:** Scale to `100%` width with `0` body margins.
    *   **Backgrounds:** Ensure blockquotes and table headings are styled cleanly without consuming excessive ink.

---

## 🛠️ Python Compilation Script
We utilize a python script that imports `markdown` to convert the markdown source documents (`.md`) into HTML blocks, injects the premium styling, and outputs a single `.html` file.

*   **Location of script:** `f:\01 FRANK URENO TASK\brain\knowledge\consolidate_library_html.py` (or similar scratch script).
*   **Execution Command:** `python C:\path\to\script.py`
