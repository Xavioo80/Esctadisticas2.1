import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import path from 'path';
import { mkdir, writeFile, unlink } from 'fs/promises';

export interface LoginSlide {
  id: number;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  orden: number;
  active: number;
}

function makeFluidWaveSvg(c1: string, c2: string, c3: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1600" viewBox="0 0 2560 1600" preserveAspectRatio="xMidYMid slice" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="35%" stop-color="${c2}"/>
      <stop offset="70%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
    <radialGradient id="glow1" cx="72%" cy="38%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.92"/>
      <stop offset="28%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="55%" stop-color="${c2}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="25%" cy="75%" r="50%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
      <stop offset="40%" stop-color="${c2}" stop-opacity="0.32"/>
      <stop offset="70%" stop-color="${c3}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ribbon" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.9"/>
      <stop offset="30%" stop-color="#ffffff" stop-opacity="0.86"/>
      <stop offset="65%" stop-color="${accent}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${c2}" stop-opacity="0.25"/>
    </linearGradient>
  </defs>
  <rect width="2560" height="1600" fill="url(#bg)"/>
  <ellipse cx="1835" cy="605" rx="1240" ry="820" fill="url(#glow1)"/>
  <ellipse cx="595" cy="1210" rx="1110" ry="690" fill="url(#glow2)"/>
  <path d="M-170,1458 C256,995 470,213 917,196 C1301,178 1110,995 1621,1049 C2112,1102 2240,427 2730,302 L2730,960 C2218,1155 1984,1493 1429,1404 C938,1324 1024,604 704,640 C405,676 256,1351 -170,1635 Z" fill="url(#ribbon)" opacity="0.72"/>
  <path d="M-128,1138 C341,604 661,107 1152,249 C1600,373 1408,1138 1984,1102 C2325,1081 2496,729 2688,551 L2688,1227 C2304,1458 1749,1475 1323,1227 C981,1022 1045,462 747,489 C459,515 256,1049 -128,1404 Z" fill="${c1}" opacity="0.45"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEFAULT_SLIDES: Array<{ title: string; subtitle: string; image_url: string; orden: number }> = [
  {
    title: 'Bienvenido.',
    subtitle: 'Sistema de Información Estadística y Vigilancia Epidemiológica • Región Metropolitana del Distrito Central.',
    image_url: makeFluidWaveSvg('#172554', '#1d4ed8', '#0f172a', '#fde68a'),
    orden: 1,
  },
  {
    title: 'Vigilancia CIS.',
    subtitle: 'Consolidación oportuna de informes mensuales AT1, AT2R-N, Morbilidad, Salud Mental y Monitoría.',
    image_url: makeFluidWaveSvg('#042f2e', '#0284c7', '#0f172a', '#a7f3d0'),
    orden: 2,
  },
  {
    title: 'Gestión Segura.',
    subtitle: 'Control de accesos por roles, exportación oficial PDF/Excel y resguardo local en tiempo real.',
    image_url: makeFluidWaveSvg('#1e1b4b', '#4338ca', '#090d16', '#f5d0fe'),
    orden: 3,
  },
];

async function ensureSlidesTable() {
  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS login_carousel_slides (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NULL,
      subtitle VARCHAR(500) NULL,
      image_url LONGTEXT NOT NULL,
      orden INT NOT NULL DEFAULT 0,
      active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

async function seedDefaultSlides() {
  for (const s of DEFAULT_SLIDES) {
    await queryDatabase(
      `INSERT INTO login_carousel_slides (title, subtitle, image_url, orden, active)
       VALUES (?, ?, ?, ?, 1)`,
      [s.title, s.subtitle, s.image_url, s.orden]
    );
  }
}

export async function GET() {
  try {
    await ensureSlidesTable();
    let slides = await queryDatabase<LoginSlide>(
      `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
    );
    if (slides.length === 0) {
      await seedDefaultSlides();
      slides = await queryDatabase<LoginSlide>(
        `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
      );
    } else {
      let upgraded = false;
      for (const s of slides) {
        if (s.image_url.startsWith('data:image/svg+xml') && s.image_url.includes('1200%20900')) {
          const match = DEFAULT_SLIDES.find((d) => d.orden === s.orden || d.title === s.title);
          if (match) {
            await queryDatabase(
              `UPDATE login_carousel_slides SET image_url = ? WHERE id = ?`,
              [match.image_url, s.id]
            );
            upgraded = true;
          }
        }
      }
      if (upgraded) {
        slides = await queryDatabase<LoginSlide>(
          `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
        );
      }
    }
    return NextResponse.json({ success: true, slides });
  } catch (error: any) {
    console.error('[Login Settings GET Error]:', error);
    return NextResponse.json({ success: false, slides: [], error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    await ensureSlidesTable();
    const body = await request.json();

    const title = String(body.title ?? '').trim() || 'Bienvenido.';
    const subtitle = String(body.subtitle ?? '').trim() || 'Sistema de Información Estadística CIS';
    let imageUrl = String(body.image_url ?? '').trim();
    const imageData = String(body.image_data ?? '').trim();

    if (imageData.startsWith('data:image/')) {
      const match = /^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/.exec(imageData);
      if (match) {
        const rawExt = match[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
        const safeExt = ['png', 'jpg', 'webp', 'gif', 'svg'].includes(rawExt) ? rawExt : 'jpg';
        const buffer = Buffer.from(match[2], 'base64');
        if (buffer.length > 5 * 1024 * 1024) {
          return NextResponse.json(
            { success: false, message: 'La imagen supera el tamaño máximo permitido (5 MB).' },
            { status: 400 }
          );
        }
        if (safeExt === 'svg') {
          const text = buffer.toString('utf8');
          if (/<script\b|on[a-z]+\s*=|javascript:/i.test(text)) {
            return NextResponse.json(
              { success: false, message: 'El archivo SVG contiene contenido potencialmente inseguro.' },
              { status: 400 }
            );
          }
        }
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'login');
        await mkdir(uploadDir, { recursive: true });
        const filename = `slide-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
        await writeFile(path.join(uploadDir, filename), buffer);
        imageUrl = `/uploads/login/${filename}`;
      } else {
        return NextResponse.json({ success: false, message: 'Formato de imagen base64 inválido.' }, { status: 400 });
      }
    } else if (imageUrl) {
      if (!/^(\/|https?:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(imageUrl)) {
        return NextResponse.json(
          { success: false, message: 'URL de imagen no permitida.' },
          { status: 400 }
        );
      }
    }

    if (!imageUrl) {
      return NextResponse.json(
        { success: false, message: 'Debe proporcionar una imagen o URL válida.' },
        { status: 400 }
      );
    }

    const maxRes = await queryDatabase<{ max_ord: number }>(
      `SELECT COALESCE(MAX(orden), 0) AS max_ord FROM login_carousel_slides`
    );
    const nextOrden = (Number(maxRes[0]?.max_ord) || 0) + 1;

    await queryDatabase(
      `INSERT INTO login_carousel_slides (title, subtitle, image_url, orden, active)
       VALUES (?, ?, ?, ?, 1)`,
      [title, subtitle, imageUrl, nextOrden]
    );

    const slides = await queryDatabase<LoginSlide>(
      `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
    );
    return NextResponse.json({ success: true, slides });
  } catch (error: any) {
    console.error('[Login Settings POST Error]:', error);
    return NextResponse.json({ success: false, message: 'Error al guardar imagen de login.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    await ensureSlidesTable();
    const body = await request.json();

    if (body.action === 'reset_defaults') {
      await queryDatabase(`DELETE FROM login_carousel_slides`);
      await seedDefaultSlides();
      const slides = await queryDatabase<LoginSlide>(
        `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
      );
      return NextResponse.json({ success: true, slides });
    }

    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    }

    const title = String(body.title ?? '').trim() || 'Bienvenido.';
    const subtitle = String(body.subtitle ?? '').trim();
    const active = body.active === undefined ? 1 : body.active ? 1 : 0;

    await queryDatabase(
      `UPDATE login_carousel_slides SET title = ?, subtitle = ?, active = ? WHERE id = ?`,
      [title, subtitle, active, id]
    );

    const slides = await queryDatabase<LoginSlide>(
      `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
    );
    return NextResponse.json({ success: true, slides });
  } catch (error: any) {
    console.error('[Login Settings PUT Error]:', error);
    return NextResponse.json({ success: false, message: 'Error al actualizar configuración.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    await ensureSlidesTable();
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    }

    const existing = await queryDatabase<{ image_url: string }>(
      `SELECT image_url FROM login_carousel_slides WHERE id = ? LIMIT 1`,
      [id]
    );

    if (existing[0]?.image_url?.startsWith('/uploads/login/')) {
      const filePath = path.join(process.cwd(), 'public', existing[0].image_url.replace(/^\//, ''));
      unlink(filePath).catch(() => {});
    }

    await queryDatabase(`DELETE FROM login_carousel_slides WHERE id = ?`, [id]);

    const slides = await queryDatabase<LoginSlide>(
      `SELECT id, title, subtitle, image_url, orden, active FROM login_carousel_slides ORDER BY orden ASC, id ASC`
    );
    return NextResponse.json({ success: true, slides });
  } catch (error: any) {
    console.error('[Login Settings DELETE Error]:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
