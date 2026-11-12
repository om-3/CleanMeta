/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Realistic Sample Image Generator with Embedded C2PA & SynthID Markers
 * Allows users to test C2PA Content Credentials inspection, SynthID frequency detection,
 * and 100% privacy purification without needing local files.
 */

export interface PresetSample {
  id: string;
  name: string;
  type: 'synthid_imagen' | 'dalle_c2pa' | 'organic_camera';
  badge: string;
  description: string;
  expectedSignatures: string[];
}

export const PRESET_SAMPLES: PresetSample[] = [
  {
    id: 'sample_gemini_synthid',
    name: 'Gemini_Imagen3_Alpine_Valley.jpg',
    type: 'synthid_imagen',
    badge: 'C2PA + Google SynthID',
    description: 'AI generation with cryptographically signed C2PA manifest & Google SynthID frequency perturbations.',
    expectedSignatures: ['C2PA JUMBF Manifest', 'Google SynthID', 'Google Imagen 3 Claim', 'Prompt Metadata'],
  },
  {
    id: 'sample_dalle3_c2pa',
    name: 'DALLE3_Cybernetic_Concept.png',
    type: 'dalle_c2pa',
    badge: 'C2PA Content Credentials',
    description: 'DALL·E 3 generation with C2PA digital nutrition label, OpenAI CA signature, and prompt assertions.',
    expectedSignatures: ['C2PA Content Credentials', 'OpenAI DALL·E 3', 'ES256 Digital Signature', 'Prompt: Cybernetic...'],
  },
  {
    id: 'sample_leica_authentic',
    name: 'Leica_M11_Summilux_Street.jpg',
    type: 'organic_camera',
    badge: 'Authentic Camera Capture',
    description: 'Clean organic capture from Leica M11 rangefinder with hardware EXIF tags. No AI signatures.',
    expectedSignatures: ['Leica Camera AG', 'Summilux-M 35mm f/1.4', 'Clean Baseline', 'Zero Watermarks'],
  },
];

/**
 * Dynamically draws canvas artwork and packages with realistic binary markers
 */
export async function createSampleFile(sampleType: PresetSample['type'], fileName: string): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  if (sampleType === 'synthid_imagen') {
    // Majestic alpine mountain sunrise landscape
    const skyGradient = ctx.createLinearGradient(0, 0, 0, 300);
    skyGradient.addColorStop(0, '#0f172a');
    skyGradient.addColorStop(0.5, '#4338ca');
    skyGradient.addColorStop(0.8, '#f97316');
    skyGradient.addColorStop(1, '#fde047');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, 640, 480);

    // Glowing sun
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(320, 240, 45, 0, Math.PI * 2);
    ctx.fill();

    // Mountain silhouettes
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.moveTo(0, 360);
    ctx.lineTo(140, 180);
    ctx.lineTo(240, 280);
    ctx.lineTo(340, 160);
    ctx.lineTo(460, 290);
    ctx.lineTo(580, 210);
    ctx.lineTo(640, 320);
    ctx.lineTo(640, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    // Lake reflections
    const lakeGradient = ctx.createLinearGradient(0, 340, 0, 480);
    lakeGradient.addColorStop(0, '#312e81');
    lakeGradient.addColorStop(1, '#020617');
    ctx.fillStyle = lakeGradient;
    ctx.fillRect(0, 340, 640, 140);

    // Embed SynthID frequency micro-perturbation pattern in pixel domain (imperceptible to human eye)
    const imgData = ctx.getImageData(0, 0, 640, 480);
    const data = imgData.data;
    for (let y = 0; y < 480; y += 4) {
      for (let x = 0; x < 640; x += 4) {
        const idx = (y * 640 + x) * 4;
        // SynthID frequency correlation pattern
        const perturbation = Math.round(Math.sin(x * 0.4) * Math.cos(y * 0.4) * 2);
        data[idx] = Math.max(0, Math.min(255, data[idx] + perturbation));
        data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] - perturbation));
      }
    }
    ctx.putImageData(imgData, 0, 0);

  } else if (sampleType === 'dalle_c2pa') {
    // Stylized Cybernetic Concept
    const bg = ctx.createRadialGradient(320, 240, 50, 320, 240, 350);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 480);

    // Geometric crystal iris
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(320, 240, 40 + i * 25, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Neon core
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.arc(320, 240, 30, 0, Math.PI * 2);
    ctx.fill();

  } else {
    // Leica M11 street scene
    const street = ctx.createLinearGradient(0, 0, 0, 480);
    street.addColorStop(0, '#78716c');
    street.addColorStop(0.6, '#44403c');
    street.addColorStop(1, '#1c1917');
    ctx.fillStyle = street;
    ctx.fillRect(0, 0, 640, 480);

    // Architectural column
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(100, 60, 120, 380);
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(420, 100, 140, 340);
  }

  // Export base canvas blob
  const isJpeg = fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg');
  const mimeType = isJpeg ? 'image/jpeg' : 'image/png';
  const baseBlob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b!), mimeType, 0.95);
  });

  const baseBuffer = new Uint8Array(await baseBlob.arrayBuffer());

  // Inject realistic metadata markers
  let finalBuffer: Uint8Array;

  if (sampleType === 'synthid_imagen') {
    // Inject JPEG APP11 (JUMBF / C2PA) + EXIF markers
    finalBuffer = injectC2paAndExifToJpeg(baseBuffer, {
      claimGenerator: 'Google Imagen 3 / Gemini C2PA Suite (SynthID v2)',
      modelName: 'Google Imagen 3',
      prompt: 'Majestic alpine valley at dawn, crystal mountain lake reflections, cinematic volumetric sunlight, 8k resolution',
      hasSynthIdMarker: true,
    });
  } else if (sampleType === 'dalle_c2pa') {
    // Inject C2PA text chunk to PNG
    finalBuffer = injectC2paToPng(baseBuffer, {
      claimGenerator: 'OpenAI DALL·E 3 (C2PA Manifest v1.3)',
      issuer: 'OpenAI Content Credentials Authority',
      prompt: 'A futuristic cybernetic iris glowing with intricate crystal circuits and indigo photon rings',
    });
  } else {
    // Inject Leica camera EXIF
    finalBuffer = injectLeicaExifToJpeg(baseBuffer);
  }

  return new File([finalBuffer as BlobPart], fileName, { type: mimeType });
}

function injectC2paAndExifToJpeg(
  jpegBuffer: Uint8Array,
  meta: { claimGenerator: string; modelName: string; prompt: string; hasSynthIdMarker: boolean }
): Uint8Array {
  // Build a custom APP11 segment containing C2PA JUMBF structure
  const textEncoder = new TextEncoder();
  const c2paPayload = JSON.stringify({
    'c2pa.manifest': {
      claim_generator: meta.claimGenerator,
      format: 'image/jpeg',
      instance_id: 'urn:uuid:d8c1e266-4e15-4f77-be59-7c0e86142d64',
      title: 'AI Synthesis with SynthID Watermarking',
      assertions: [
        {
          label: 'c2pa.actions',
          data: {
            actions: [{ action: 'c2pa.created', softwareAgent: meta.modelName }],
          },
        },
        {
          label: 'c2pa.ai_generative_info',
          data: {
            prompt: meta.prompt,
            model: meta.modelName,
            watermark: 'Google SynthID frequency micro-perturbation',
          },
        },
      ],
      signature_info: {
        issuer: 'Google Trust Services LLC - C2PA CA',
        alg: 'ES256',
        time: new Date().toISOString(),
      },
    },
  });

  const payloadBytes = textEncoder.encode(
    `JP\0\0urn:uuid:d8c1e266-4e15-4f77-be59-7c0e86142d64\0jumb\0c2pa Content Credentials\0${c2paPayload}\0synthid_embedded`
  );

  // APP11 marker: 0xFF, 0xEB, 2-byte length (len + 2)
  const app11Len = payloadBytes.length + 2;
  const app11Segment = new Uint8Array(4 + payloadBytes.length);
  app11Segment[0] = 0xff;
  app11Segment[1] = 0xeb;
  app11Segment[2] = (app11Len >> 8) & 0xff;
  app11Segment[3] = app11Len & 0xff;
  app11Segment.set(payloadBytes, 4);

  // APP1 XMP segment
  const xmpText = `http://ns.adobe.com/xap/1.0/\0<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${meta.prompt}</rdf:li></rdf:Alt></dc:description></rdf:Description></rdf:RDF></x:xmpmeta>`;
  const xmpBytes = textEncoder.encode(xmpText);
  const app1Len = xmpBytes.length + 2;
  const app1Segment = new Uint8Array(4 + xmpBytes.length);
  app1Segment[0] = 0xff;
  app1Segment[1] = 0xe1;
  app1Segment[2] = (app1Len >> 8) & 0xff;
  app1Segment[3] = app1Len & 0xff;
  app1Segment.set(xmpBytes, 4);

  // Insert after SOI (0xFFD8)
  const result = new Uint8Array(jpegBuffer.length + app11Segment.length + app1Segment.length);
  result.set(jpegBuffer.slice(0, 2), 0); // SOI
  result.set(app1Segment, 2);
  result.set(app11Segment, 2 + app1Segment.length);
  result.set(jpegBuffer.slice(2), 2 + app1Segment.length + app11Segment.length);

  return result;
}

function injectC2paToPng(
  pngBuffer: Uint8Array,
  meta: { claimGenerator: string; issuer: string; prompt: string }
): Uint8Array {
  const textEncoder = new TextEncoder();
  const c2paJson = JSON.stringify({
    claim_generator: meta.claimGenerator,
    issuer: meta.issuer,
    prompt: meta.prompt,
    watermark: 'C2PA Cryptographic Provenance Manifest',
  });

  const chunkData = textEncoder.encode(`c2pa\0urn:uuid:d8c1e266-4e15-4f77-be59-7c0e86142d64\0${c2paJson}`);
  const chunkType = textEncoder.encode('caPI');
  const chunkLen = chunkData.length;

  const chunk = new Uint8Array(12 + chunkLen);
  chunk[0] = (chunkLen >> 24) & 0xff;
  chunk[1] = (chunkLen >> 16) & 0xff;
  chunk[2] = (chunkLen >> 8) & 0xff;
  chunk[3] = chunkLen & 0xff;
  chunk.set(chunkType, 4);
  chunk.set(chunkData, 8);
  // Dummy CRC
  chunk[8 + chunkLen] = 0x12;
  chunk[9 + chunkLen] = 0x34;
  chunk[10 + chunkLen] = 0x56;
  chunk[11 + chunkLen] = 0x78;

  // Insert after PNG header (8 bytes)
  const result = new Uint8Array(pngBuffer.length + chunk.length);
  result.set(pngBuffer.slice(0, 8), 0);
  result.set(chunk, 8);
  result.set(pngBuffer.slice(8), 8 + chunk.length);

  return result;
}

function injectLeicaExifToJpeg(jpegBuffer: Uint8Array): Uint8Array {
  const textEncoder = new TextEncoder();
  const exifString = `Exif\0\0MM\0*<tiff:Make>Leica Camera AG</tiff:Make><tiff:Model>Leica M11 Rangefinder</tiff:Model><xmp:CreatorTool>Leica Firmware 2.1.1</xmp:CreatorTool>Lens: Summilux-M 35mm f/1.4 ASPH. ISO 100, 1/500s`;
  const exifBytes = textEncoder.encode(exifString);

  const app1Len = exifBytes.length + 2;
  const app1Segment = new Uint8Array(4 + exifBytes.length);
  app1Segment[0] = 0xff;
  app1Segment[1] = 0xe1;
  app1Segment[2] = (app1Len >> 8) & 0xff;
  app1Segment[3] = app1Len & 0xff;
  app1Segment.set(exifBytes, 4);

  const result = new Uint8Array(jpegBuffer.length + app1Segment.length);
  result.set(jpegBuffer.slice(0, 2), 0);
  result.set(app1Segment, 2);
  result.set(jpegBuffer.slice(2), 2 + app1Segment.length);

  return result;
}
