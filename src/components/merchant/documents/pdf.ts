/**
 * Joins photos (the front and back of an ID card, say) into one PDF, entirely in the browser, so the
 * team receives a single document per request. Each photo is shrunk to at most 1800 px and stored as JPEG.
 */

type Page = { bytes: Uint8Array; width: number; height: number };

async function toJpegPage(file: File): Promise<Page> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("jpeg");
    return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}

export async function imagesToPdf(files: File[], name: string): Promise<File> {
    const pages: Page[] = [];
    for (const file of files) pages.push(await toJpegPage(file));

    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    const offsets: number[] = [];
    let length = 0;
    const push = (part: string | Uint8Array) => {
        const bytes = typeof part === "string" ? encoder.encode(part) : part;
        chunks.push(bytes);
        length += bytes.length;
    };
    const object = (id: number, body: () => void) => {
        offsets[id] = length;
        push(`${id} 0 obj\n`);
        body();
        push("\nendobj\n");
    };

    push("%PDF-1.4\n");
    // 1 = catalog, 2 = page tree, then three objects per page: page, contents, image.
    object(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
    object(2, () => push(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`));
    pages.forEach((page, index) => {
        const base = 3 + index * 3;
        const pageWidth = 595;
        const pageHeight = Math.round((pageWidth * page.height) / page.width);
        const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
        object(base, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 ${base + 2} 0 R >> >> /Contents ${base + 1} 0 R >>`));
        object(base + 1, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
        object(base + 2, () => {
            push(`<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`);
            push(page.bytes);
            push("\nendstream");
        });
    });

    const count = 3 + pages.length * 3;
    const xref = length;
    push(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for (let id = 1; id < count; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

    const all = new Uint8Array(length);
    let position = 0;
    for (const chunk of chunks) { all.set(chunk, position); position += chunk.length; }
    return new File([all], name, { type: "application/pdf" });
}
