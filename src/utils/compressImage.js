// Vercel serverless functions reject request bodies larger than 4.5 MB
// (FUNCTION_PAYLOAD_TOO_LARGE) before the request reaches the API. To keep
// payment proofs uploadable from phones (photos are often 5-10 MB), large
// images are downscaled/re-encoded in the browser before submission.
//
// PDFs cannot be compressed here, so they must already be under the limit.

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// Leave headroom for the multipart form fields and boundaries.
const TARGET_BYTES = MAX_UPLOAD_BYTES - 256 * 1024;

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "This image could not be read. Please choose a JPG, PNG or PDF file."
        )
      );
    };

    image.src = url;
  });

const toBlob = (canvas, quality) =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });

const replaceExtension = (name) => {
  const baseName = String(name || "payment-proof").replace(/\.[^.]+$/, "");

  return `${baseName || "payment-proof"}.jpg`;
};

/**
 * Returns a file that is safe to submit through the Vercel API.
 * Images that exceed the limit are compressed; other files are validated
 * and rejected with a readable message when they are too large.
 */
export const preparePaymentProofFile = async (file) => {
  if (!file) return file;

  const isImage =
    typeof file.type === "string" &&
    file.type.startsWith("image/") &&
    file.type !== "image/svg+xml";

  if (!isImage) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(
        "File is too large. PDF files must be smaller than 4 MB."
      );
    }

    return file;
  }

  if (file.size <= MAX_UPLOAD_BYTES) {
    return file;
  }

  const image = await loadImage(file);

  let maxDimension = 2000;
  let quality = 0.85;

  for (let attempt = 0; attempt < 7; attempt += 1) {
    const scale = Math.min(
      1,
      maxDimension / Math.max(image.width, image.height)
    );

    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) break;

    context.drawImage(image, 0, 0, width, height);

    const blob = await toBlob(canvas, quality);

    if (blob && blob.size <= TARGET_BYTES) {
      return new File([blob], replaceExtension(file.name), {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
    }

    maxDimension = Math.round(maxDimension * 0.8);
    quality = Math.max(0.5, quality - 0.1);
  }

  throw new Error(
    "This image is too large to upload. Please choose a smaller image or a PDF under 4 MB."
  );
};

export default preparePaymentProofFile;
