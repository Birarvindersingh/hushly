# Hushly

**Make every screenshot safe to share**

Hushly is a browser-based tool that finds potentially sensitive information in screenshots and images, lets you redact it, and exports a new copy.

## Overview

Screenshots often capture more than intended: an email address in a corner, a phone number in a chat, or a token in a terminal. Hushly gives you a chance to find and cover those details before sharing, without uploading the original to a server.

## Features

- Automatic detection using in-browser OCR (English text) and pattern matching
- Detects emails, phone numbers, IP addresses, API keys and access tokens, passwords and secrets, payment card numbers and some ID number formats
- Review, filter, select, move, resize or remove detected areas
- Draw manual redaction boxes with mouse or touch
- Black, white, custom colour or blur, with adjustable opacity and blur strength
- Zoomable preview, undo and redo
- Responsive layout for phones, tablets and desktops

## How It Works

1. **Upload:** choose, drop or paste an image.
2. **Review:** check the detected areas and add any that were missed.
3. **Redact:** pick a style and apply it.
4. **Download:** save the new image.

## Built With

React, Vite, JavaScript, Tailwind CSS, Tesseract.js, Canvas API and Lucide icons.

## Getting Started

You need [Node.js](https://nodejs.org) 20.19 or later in the 20.x line, or 22.12 or later, with npm.

```bash
npm install
npm run dev
```

Open the address shown in the terminal. To create and preview a production build:

```bash
npm run build
npm run preview
```

The `dev` and `build` commands first copy the OCR engine and English language data from `node_modules` into `public/ocr`.

## Images and Export

- **Input:** PNG, JPG/JPEG and WebP, up to 25 MB and 40 megapixels
- **Output:** the same format where the browser supports it, otherwise PNG with a notice
- Dimensions are preserved. JPG and WebP are re-compressed, and source metadata is not carried over.

## Privacy

Images are opened, scanned and edited in your browser. Hushly has no backend, accounts, analytics or advertising, and does not upload your images or the text read from them. Your browser downloads the app, font and OCR files from the site hosting it, and that host may log ordinary request details.

## Limitations

- Automatic detection is a first pass. It can miss small, blurry, stylised or unusual text, and can flag harmless text.
- Faces, QR codes and barcodes are not detected.

## Redacting Safely

- Use a **solid colour at 100% opacity** for anything sensitive. Blur and reduced opacity can leave information readable or recoverable.
- Cover the whole value, with a small margin.
- Inspect the downloaded image at full size before sharing it.
- If a password or key has already been exposed, replace it.

## Project Structure

```
src/
  components/   Interface and pages
  services/     OCR, detection, image processing and redaction
  constants/    Shared settings
scripts/        Copies OCR assets before dev and build
public/         Static files
```
