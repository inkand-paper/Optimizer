import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { getTokenFromRequest } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

function detectImageOrPdf(bytes: Uint8Array): { ext: string; mime: string } | null {
  if (bytes.length < 5) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  // PDF: %PDF-
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  return null;
}

// POST /api/student/upload — upload student ID card, returns blob URL
export async function POST(req: NextRequest) {
  try {
    const token = await getTokenFromRequest(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Rate limit: 5 uploads per hour per user
    const rl = await checkRateLimit(`student_upload_${token.userId}`, {
      maxRequests: 5,
      windowMs: 60 * 60 * 1000,
    });
    if (!rl.success) {
      return NextResponse.json({ error: 'Too many uploads. Please wait an hour.' }, { status: 429 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    // Validate size before reading bytes
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        error: 'File too large. Maximum size is 5MB.',
      }, { status: 400 });
    }

    // Verify magic bytes (do not trust client-supplied MIME or extension)
    const headerBuf = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const detected = detectImageOrPdf(headerBuf);
    if (!detected) {
      return NextResponse.json({
        error: 'Invalid file format. Only valid JPG, PNG, WebP, or PDF files are allowed.',
      }, { status: 400 });
    }

    // Upload to Vercel Blob using verified extension and MIME type
    const filename = `student-ids/${token.userId}/${Date.now()}.${detected.ext}`;

    const blob = await put(filename, file, {
      access: 'private', // ID cards contain sensitive personal data — private access only
      contentType: detected.mime,
    });

    return NextResponse.json({
      success: true,
      url: blob.url, // stored path — actual viewing requires a signed URL (see /api/admin/student-trials/signed-url)
    });

  } catch (error) {
    console.error('POST /api/student/upload error:', error);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
