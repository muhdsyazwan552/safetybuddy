// Phones and laptops produce HEIC, WEBP, GIF, very large photos and more. Browsers and the PDF reports only handle
// JPG / PNG reliably, so every picked image is converted here before the form sees it. PDFs pass through untouched.
import Swal from 'sweetalert2';
import { showAlert } from '@/Helpers/alert';

const IMAGE_EXT = /\.(jpe?g|jfif|png|gif|webp|bmp|avif|tiff?|heic|heif)$/i;
const HEIC = /heic|heif/i;
const SHRINK_ABOVE = 3 * 1024 * 1024; // larger photos are reduced so uploads stay quick
const MAX_SIDE = 2560;

const isImage = (file) => (file.type.startsWith('image/') && file.type !== 'image/svg+xml') || IMAGE_EXT.test(file.name);

const needsWork = (file) => isImage(file) && (!['image/jpeg', 'image/png'].includes(file.type) || file.size > SHRINK_ABOVE);

async function toJpeg(file) {
    let source = file;
    let bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' }).catch(() => null);
    if (!bitmap && (HEIC.test(file.type) || HEIC.test(file.name))) {
        // only Safari reads HEIC itself; the decoder is large, so it is loaded only when needed
        const { heicTo } = await import('heic-to');
        source = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
        bitmap = await createImageBitmap(source);
    }
    if (!bitmap) throw new Error('unreadable image');

    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff'; // JPG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('conversion failed');
    const name = `${file.name.replace(/\.[^.]*$/, '') || 'photo'}.jpg`;
    return new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified });
}

/** Converts what needs converting. A photo that cannot be read is returned as it was, for the form to reject. */
export async function prepareFiles(files) {
    const failed = [];
    const ready = [];
    for (const file of files) { // one at a time: decoding many large photos at once can crash a phone browser
        if (!needsWork(file)) {
            ready.push(file);
            continue;
        }
        try {
            ready.push(await toJpeg(file));
        } catch {
            failed.push(file.name);
            ready.push(file);
        }
    }
    return { files: ready, failed };
}

/**
 * Handles every file input of the app in one place: holds back the "change" event, converts the photos,
 * then sends the event again with the converted files.
 */
export function installFilePreparation() {
    const prepared = new WeakSet();

    document.addEventListener('change', async (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
        if (prepared.delete(input)) return; // our own second event

        const picked = Array.from(input.files || []);
        if (!picked.some(needsWork)) return;
        event.stopImmediatePropagation();

        // blocks the page so the form cannot be sent before the photos are ready
        Swal.fire({ title: 'Preparing photos…', allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, heightAuto: false, didOpen: () => Swal.showLoading() });
        const { files, failed } = await prepareFiles(picked);
        Swal.close();

        const transfer = new DataTransfer();
        files.forEach((file) => transfer.items.add(file));
        input.files = transfer.files;
        prepared.add(input);
        input.dispatchEvent(new Event('change', { bubbles: true }));

        if (failed.length) showAlert.warning(`Could not read: ${failed.join(', ')}. Please choose another photo.`, 'Photo not accepted');
    }, true);
}
