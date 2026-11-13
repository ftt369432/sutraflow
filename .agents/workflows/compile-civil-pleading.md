---
description: How to draft and compile California Superior Court civil pleadings
---

# Workflow: Compile Civil Pleading Paper (Superior Court Standard)

Follow these steps to draft, configure, and compile a civil legal document (Declaration, Opposition, Petition) into California Superior Court pleading paper format.

---

## 🛠️ 1. Prerequisites & Environment
Ensure the compilation infrastructure is available in the workspace:
*   **Compiler Script:** [`compile_markdown_to_pleading.py`](../../src/compile_markdown_to_pleading.py)
*   **Base Pleading Template:** [`template.docx`](../../src/template.docx) (contains standard 28-line left margin and vertical lines)
*   **Verification Script:** [`convert_docs.py`](../../src/convert_docs.py)

---

## 📝 2. Drafting the Pleading (Markdown + YAML Configuration)
Create a new markdown file (e.g., `cuevas_mayra_declaration.md`) and configure the YAML front matter at the top. The compiler reads these values to overwrite the Workers' Comp defaults:

```yaml
---
client_name: "MAYRA CUEVAS"
defendants: "IVANCO CONSTRUCTION, IVAN VASILJ, IVA VASILJ, VASILJ INC., and THOMAS GOMEZ"
case_nos: "CVCO2509932"
pleading_title: "DECLARATION OF ARNULFO GUTIERREZ, ESQ., IN OPPOSITION TO ORDER TO SHOW CAUSE"
footer_text: "DECLARATION OF ARNULFO GUTIERREZ IN OPPOSITION TO OSC"
attorney_for: "ATTORNEY FOR PLAINTIFF\nMAYRA CUEVAS"
court_name_1: "SUPERIOR COURT OF THE STATE OF CALIFORNIA"
court_name_2: "FOR THE COUNTY OF RIVERSIDE - CORONA COURTHOUSE"
plaintiff_label: "Plaintiff"
defendant_label: "Defendants"
---
```

### Writing Rules:
*   **Paragraph Numbers:** Number each factual paragraph sequentially (e.g., `1. `, `2. `) to align with standard California declaration practices.
*   **Line Breaks:** Use double returns between paragraphs.
*   **Signature Block:** Conclude with the execution block:
    ```markdown
    I declare under penalty of perjury under the laws of the State of California that the foregoing is true and correct.
    Executed this 22nd day of June, 2026, at Pomona, California.

    __________________________________________
    ARNULFO F. GUTIERREZ, ESQ.
    Declarant / Attorney for Plaintiff
    ```

---

## ⚙️ 3. Execution (Compilation)
Run the python compiler from the terminal, specifying the source markdown path and the target docx path:

```powershell
python "src/compile_markdown_to_pleading.py" "path/to/source.md" "path/to/output.docx"
```

*Example:*
```powershell
python "f:\01 FRANK URENO TASK\src\compile_markdown_to_pleading.py" "f:\01 FRANK URENO TASK\brain\cases\cuevas_mayra_declaration_osc_opposition.md" "f:\01 FRANK URENO TASK\brain\cases\cuevas_mayra_declaration_osc_opposition.docx"
```

---

## 🔍 4. Verification & Layout Audit
After compilation, audit the docx layout to ensure it meets civil pleading rules:
1.  **Run Text Extraction:**
    ```powershell
    python "src/convert_docs.py" "path/to/output.docx" "path/to/verification.txt"
    ```
2.  **Verify Layout Constraints:**
    *   **Header Info:** SBN and firm contact details must occupy lines 1-6.
    *   **Representation Block:** "ATTORNEY FOR PLAINTIFF [Name]" must sit above the court name.
    *   **Court Name:** Must read `SUPERIOR COURT OF THE STATE OF CALIFORNIA` (centered).
    *   **Caption Table:** Must read `Plaintiff` (instead of Applicant) and `Defendants`.
    *   **Paragraph Spacing:** Check that paragraph spacing is set to exactly 24pt (double-spaced) to align with the 1-28 left line numbers.
