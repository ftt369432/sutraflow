import { getPDFDocument } from '../../lib/pdfService';
import { subscriptionService } from '../subscription/SubscriptionService';
import { PaidFeature } from '../AIServiceRouter';
import { toast } from 'react-hot-toast';

/**
 * 👁️ Visual OCR Service
 * 
 * Instead of traditional OCR, we render PDF pages directly to images
 * and send them to a Vision-capable AI model (Gemini Pro Vision) for analysis.
 * This provides superior accuracy for legal and medical documents.
 */
export class VisualOCRService {
    private static instance: VisualOCRService;

    private constructor() {}

    public static getInstance() {
        if (!VisualOCRService.instance) {
            VisualOCRService.instance = new VisualOCRService();
        }
        return VisualOCRService.instance;
    }

    /**
     * "Scan" a PDF document using hybrid text-layer extraction first,
     * falling back to Gemini 3 Flash Vision only on scanned image pages.
     * Supports large multi-page documents (up to 50 pages in browser;
     * use native `ingest_pdf_ocr` tool for 200+ page local Zero-PHI OCR).
     */
    public async scanDocument(blob: Blob, maxPages: number = 50): Promise<string> {
        // 🛡️ Gate Check
        if (!subscriptionService.checkAccess(PaidFeature.OCR)) {
            return "OCR processing is a Pro Creator feature. Please upgrade to analyze this document.";
        }

        try {
            console.log(`👁️ Visual OCR: Starting hybrid analysis of ${(blob as any).name || 'PDF Document'}...`);
            const toastId = toast.loading('🔍 Running Hybrid PDF & Neural OCR...');
            
            const pdf = await getPDFDocument(blob);
            const numPages = Math.min(pdf.numPages, maxPages);
            const extractedPagesText: string[] = [];

            const { AIServiceFactory } = await import('./aiServiceFactory');
            const ai = AIServiceFactory.getInstance();

            for (let i = 1; i <= numPages; i++) {
                toast.loading(`🔍 Processing page ${i}/${numPages}...`, { id: toastId });
                const page = await pdf.getPage(i);

                // Fast local text-layer check before burning Vision OCR calls
                try {
                    const textContent = await page.getTextContent();
                    const nativeText = (textContent?.items || [])
                        .map((item: any) => item.str || '')
                        .join(' ')
                        .replace(/\s+/g, ' ')
                        .trim();
                    if (nativeText.length >= 60) {
                        extractedPagesText.push(`## [PAGE ${String(i).padStart(3, '0')}] (TEXT)\n\n${nativeText}`);
                        continue;
                    }
                } catch {}

                const viewport = page.getViewport({ scale: 1.75 });
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                if (!context) throw new Error('Could not create canvas context');

                await (page as any).render({
                    canvasContext: context,
                    viewport: viewport
                }).promise;

                const base64Image = canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
                const result = await ai.generateText(
                    `TRANSCRIPTION_MODE: Extract all text and structure from this document page accurately. Include headers, footers, dates, and table contents verbatim.`,
                    { 
                        image: base64Image, 
                        inline: true,
                        model: 'gemini-3-flash-preview',
                        source: 'VisualOCRService'
                    }
                );

                extractedPagesText.push(`## [PAGE ${String(i).padStart(3, '0')}] (OCR)\n\n${result}`);
            }

            toast.success(`✅ Hybrid OCR Complete (${numPages} pages)`, { id: toastId });
            
            let finalOutput = extractedPagesText.join('\n\n');
            if (pdf.numPages > maxPages) {
                finalOutput += `\n\n[Note: Processed ${maxPages} of ${pdf.numPages} pages in browser. For 200+ page local Zero-PHI OCR, ask Agent HQ to run ingest_pdf_ocr on the file path.]`;
            }

            return finalOutput;
        } catch (error) {
            console.error('❌ Visual OCR Failed:', error);
            toast.error('Neural OCR failed. Falling back to basic processing.');
            return `OCR Failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
        }
    }
}

export const visualOCRService = VisualOCRService.getInstance();
