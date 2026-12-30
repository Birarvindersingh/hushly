# Hushly

**Make every screenshot safe to share**

Hushly is a browser-based privacy tool that finds potentially sensitive information in screenshots and images, lets you redact it, and exports a clean new copy.

## Overview

Screenshots often capture more than intended: an email address in a corner, a phone number in a chat, or a token in a terminal. Hushly helps you find and cover those details before sharing, without uploading the original to a server.

## Features

- Automatic detection using in-browser OCR (English text) and pattern matching
- Detects emails, phone numbers, IP addresses, API keys, access tokens, passwords, secrets, payment card numbers and some ID number formats
- Review, filter, move, resize or remove detected areas
- Manual redaction with mouse or touch
- Black, white, custom colour or blur, with adjustable opacity and blur strength
- Zoomable preview with undo and redo
- PNG, JPG and WebP support, keeping the original format where the browser allows
- Responsive design for phones, tablets and desktops

## How It Works

1. **Upload** an image.
2. **Review** what was detected and mark anything missed.
3. **Redact** with your chosen style.
4. **Download** the new image.

## Live Demo

[https://myhushly.vercel.app](https://myhushly.vercel.app/)

## Built With

React · Vite · JavaScript · Tailwind CSS · Tesseract.js · Canvas API

## Privacy

Images are scanned and edited entirely in the browser. There is no backend, account system or analytics, and images and extracted text are never uploaded.

## Limitations

Automatic detection can miss information or flag harmless text, and it does not detect faces or QR codes. Solid redaction at full opacity is the safest option, and the final image should always be reviewed before sharing.
