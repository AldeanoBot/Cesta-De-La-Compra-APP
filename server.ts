import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import { GoogleGenAI } from '@google/genai';
import {
  lookupBarcodeCatalog,
  resolveRealisticProductPhotoUrl,
} from './src/utils/shopping.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'micesta-server' });
  });

  // Lookup barcode in Spanish catalog + Open Food Facts + optional Gemini price/category estimate
  app.get('/api/barcode/:code', async (req, res) => {
    const cleanCode = String(req.params.code || '').replace(/\D/g, '');
    if (!cleanCode || cleanCode.length < 6 || cleanCode.length > 14) {
      res.status(400).json({ error: 'Código de barras no válido (usa 6 a 14 dígitos).' });
      return;
    }

    const catalogHit = lookupBarcodeCatalog(cleanCode);
    if (catalogHit) {
      res.json({
        found: true,
        source: 'catalog',
        ...catalogHit,
      });
      return;
    }

    // Try Open Food Facts public API (no key needed)
    let productName = '';
    let brand = '';
    let category = 'Despensa';
    let notes = '';

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const offRes = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${cleanCode}.json`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (offRes.ok) {
        const offData = (await offRes.json()) as {
          status?: number;
          product?: {
            product_name_es?: string;
            product_name?: string;
            brands?: string;
            quantity?: string;
            stores?: string;
            categories_tags?: string[];
          };
        };
        if (offData.status === 1 && offData.product) {
          productName =
            offData.product.product_name_es ||
            offData.product.product_name ||
            '';
          brand = offData.product.brands || '';
          const qty = offData.product.quantity ? ` · ${offData.product.quantity}` : '';
          notes = `${brand ? brand : 'Producto escaneado'}${qty}`.trim();
          const cats = (offData.product.categories_tags || []).join(' ').toLowerCase();
          if (cats.includes('beverage') || cats.includes('milk') || cats.includes('dairy')) {
            category = 'Lácteos y Bebidas';
          } else if (cats.includes('fruit') || cats.includes('vegetable')) {
            category = 'Frescos y Fruta';
          } else if (cats.includes('bread') || cats.includes('coffee')) {
            category = 'Panadería y Café';
          } else if (cats.includes('meat') || cats.includes('fish')) {
            category = 'Carnes y Pescado';
          }
        }
      }
    } catch {
      // Fallback gracefully if external network is unavailable
    }

    // Estimate price and enrich details via Gemini if API key is configured
    const ai = getGeminiClient();
    if (ai && productName) {
      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: `Producto español con código EAN ${cleanCode}: "${productName}" (${brand}). Estima un precio realista típico en supermercados de España (en euros, número decimal) y sugiere una tienda común (Mercadona, Carrefour, Lidl, Aldi o Dia).`,
          generation_config: { thinking_level: 'minimal' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                estimatedPrice: { type: 'number' },
                suggestedStore: { type: 'string' },
              },
              required: ['estimatedPrice', 'suggestedStore'],
            },
          },
        });
        const parsed = JSON.parse(interaction.output_text || '{}') as {
          estimatedPrice?: number;
          suggestedStore?: string;
        };
        res.json({
          found: true,
          source: 'openfoodfacts+ai',
          barcode: cleanCode,
          name: brand ? `${productName} (${brand})` : productName,
          price: Number(parsed.estimatedPrice) > 0 ? Number(parsed.estimatedPrice) : 2.5,
          store: parsed.suggestedStore || 'Mercadona',
          category,
          notes: `${notes} · Precio orientativo`,
        });
        return;
      } catch {
        // Return OpenFoodFacts data without AI price
      }
    }

    if (productName) {
      res.json({
        found: true,
        source: 'openfoodfacts',
        barcode: cleanCode,
        name: brand ? `${productName} (${brand})` : productName,
        price: 2.5,
        store: 'Mercadona',
        category,
        notes: notes || 'Precio orientativo — ajústalo al del lineal',
      });
      return;
    }

    res.json({
      found: false,
      barcode: cleanCode,
      message: 'Código no registrado aún. Introduce el nombre y precio una vez para recordarlo.',
    });
  });

  // Find real supermarket product photo via Open Food Facts or match realistic studio photo
  app.post('/api/ai/illustrate', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const category = String(req.body?.category || 'Despensa').trim();
    if (!name) {
      res.status(400).json({ error: 'Escribe el nombre del producto antes de buscar su foto.' });
      return;
    }

    // 1. Try real supermarket product photo from Open Food Facts Spain (public, free, no key)
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3200);
      const searchUrl = `https://es.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        name
      )}&search_simple=1&action=process&json=1&page_size=4&fields=product_name,image_front_small_url,image_front_url`;
      const searchRes = await fetch(searchUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (searchRes.ok) {
        const searchData = (await searchRes.json()) as {
          products?: Array<{ image_front_small_url?: string; image_front_url?: string }>;
        };
        const photoUrl = searchData.products?.find(
          (p) => p.image_front_small_url || p.image_front_url
        );
        const candidateUrl = photoUrl?.image_front_small_url || photoUrl?.image_front_url;
        if (candidateUrl && candidateUrl.startsWith('https://')) {
          const imgCtrl = new AbortController();
          const imgTimer = setTimeout(() => imgCtrl.abort(), 2800);
          const imgRes = await fetch(candidateUrl, { signal: imgCtrl.signal });
          clearTimeout(imgTimer);
          const contentType = imgRes.headers.get('content-type') || '';
          if (imgRes.ok && contentType.startsWith('image/')) {
            const arrayBuf = await imgRes.arrayBuffer();
            if (arrayBuf.byteLength > 500 && arrayBuf.byteLength < 600_000) {
              const base64 = Buffer.from(arrayBuf).toString('base64');
              res.json({
                imageUrl: `data:${contentType.split(';')[0]};base64,${base64}`,
                source: 'openfoodfacts',
              });
              return;
            }
          }
        }
      }
    } catch {
      // Fallback to realistic studio photograph below
    }

    // 2. Fallback to realistic studio product photograph (locally bundled, always crisp & offline-safe)
    const studioPhoto = resolveRealisticProductPhotoUrl(name, category);
    res.json({ imageUrl: studioPhoto, source: 'studio' });
  });

  // Recommend personalized offers for the stores where the user shops
  app.post('/api/ai/offers', async (req, res) => {
    const stores: string[] = Array.isArray(req.body?.stores)
      ? req.body.stores.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 8)
      : [];
    const itemNames: string[] = Array.isArray(req.body?.itemNames)
      ? req.body.itemNames.map((n: unknown) => String(n).trim()).filter(Boolean).slice(0, 10)
      : [];

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Clave de Gemini no configurada en el servidor. Añade GEMINI_API_KEY en Secrets para obtener recomendaciones IA en tiempo real.',
      });
      return;
    }

    const storeList = stores.length > 0 ? stores.join(', ') : 'Mercadona, Carrefour, Lidl, Dia';
    const contextItems = itemNames.length > 0 ? `Productos habituales del usuario: ${itemNames.join(', ')}.` : '';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Actúa como un recomendador de ofertas de supermercados en España (estilo Quoty). Genera 4 ofertas atractivas, variadas y realistas exclusivamente para estas tiendas donde compra el usuario: ${storeList}. ${contextItems} Asegúrate de que offerPrice sea menor que originalPrice.`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                store: { type: 'string' },
                title: { type: 'string' },
                originalPrice: { type: 'number' },
                offerPrice: { type: 'number' },
                discountLabel: { type: 'string' },
                validUntil: { type: 'string' },
                category: { type: 'string' },
                notes: { type: 'string' },
              },
              required: [
                'store',
                'title',
                'originalPrice',
                'offerPrice',
                'discountLabel',
                'validUntil',
                'category',
                'notes',
              ],
            },
          },
        },
      });

      const rawOffers = JSON.parse(interaction.output_text || '[]') as Array<{
        store: string;
        title: string;
        originalPrice: number;
        offerPrice: number;
        discountLabel: string;
        validUntil: string;
        category: string;
        notes: string;
      }>;

      const offers = rawOffers.map((o, idx) => ({
        id: `ai-offer-${Date.now()}-${idx}`,
        ...o,
      }));
      res.json({ offers });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al buscar ofertas recomendadas.';
      res.status(500).json({ error: msg });
    }
  });

  // Download complete Android Capacitor + PWA project ZIP for building APK
  app.get('/api/download-android-project', async (_req, res) => {
    try {
      const zip = new JSZip();

      const capacitorConfig = {
        appId: 'com.micesta.compra',
        appName: 'MiCesta',
        webDir: 'dist',
        bundledWebRuntime: false,
        android: {
          allowMixedContent: true,
          captureInput: true,
          webContentsDebuggingEnabled: false,
        },
        plugins: {
          LocalNotifications: {
            smallIcon: 'ic_stat_icon_config_sample',
            iconColor: '#0D9488',
          },
        },
      };

      zip.file('capacitor.config.json', JSON.stringify(capacitorConfig, null, 2));

      zip.file(
        'package.capacitor.json',
        JSON.stringify(
          {
            name: 'micesta-android',
            version: '1.0.0',
            type: 'module',
            scripts: {
              build: 'vite build',
              'android:init': 'npx cap add android',
              'android:sync': 'npm run build && npx cap sync android',
              'android:open': 'npx cap open android',
            },
            dependencies: {
              '@capacitor/android': '^6.1.2',
              '@capacitor/camera': '^6.0.2',
              '@capacitor/core': '^6.1.2',
              '@capacitor/local-notifications': '^6.1.0',
              '@zxing/browser': '^0.1.5',
              'lucide-react': '^0.546.0',
              react: '^19.0.1',
              'react-dom': '^19.0.1',
            },
            devDependencies: {
              '@capacitor/cli': '^6.1.2',
              '@tailwindcss/vite': '^4.3.3',
              '@vitejs/plugin-react': '^6.1.1',
              tailwindcss: '^4.3.3',
              typescript: '^5.8.0',
              vite: '^6.2.0',
              'vite-plugin-pwa': '^0.21.1',
            },
          },
          null,
          2
        )
      );

      zip.file(
        'android-config/AndroidManifest.xml',
        `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Permisos necesarios para Xiaomi Redmi Note 14/15 (HyperOS) y Android 7.0 a 15 -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">
        <activity
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
            android:name=".MainActivity"
            android:label="@string/title_activity_main"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`
      );

      zip.file(
        'android-config/variables.gradle',
        `ext {
    minSdkVersion = 24
    compileSdkVersion = 35
    targetSdkVersion = 35
    androidxActivityVersion = '1.9.2'
    androidxAppCompatVersion = '1.7.0'
    androidxCoordinatorLayoutVersion = '1.2.0'
    androidxCoreVersion = '1.15.0'
    androidxFragmentVersion = '1.8.4'
    coreSplashScreenVersion = '1.0.1'
    androidxWebkitVersion = '1.12.1'
    junitVersion = '4.13.2'
    androidxJunitVersion = '1.2.1'
    androidxEspressoCoreVersion = '3.6.1'
    cordovaAndroidVersion = '10.1.1'
}
`
      );

      zip.file(
        '.github/workflows/build-apk.yml',
        `name: Compilar APK Android MiCesta
on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21
      - name: Instalar dependencias y compilar Web
        run: |
          cp package.capacitor.json package.json
          npm install
          npm run build
      - name: Generar proyecto Android Capacitor
        run: |
          npx cap add android
          cp android-config/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
          cp android-config/variables.gradle android/variables.gradle
          npx cap sync android
      - name: Compilar APK Debug (Android 7.0 a 15 / Xiaomi Redmi Note 14-15)
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug
      - name: Subir APK listo para descargar
        uses: actions/upload-artifact@v4
        with:
          name: MiCesta-Android-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
`
      );

      zip.file(
        'README_XIAOMI_ANDROID.md',
        `# MiCesta — Guía para Xiaomi Redmi Note 14, 15 y Android (7.0 a 15+)

Este paquete contiene todo el código fuente completo de **MiCesta** configurado con **Capacitor Android** (\`minSdkVersion 24\` / Android 7.0 hasta \`targetSdkVersion 35\` / Android 15 HyperOS).

## Opción 1: Instalación inmediata sin compilar (Recomendada para Xiaomi Redmi Note)
1. Abre la URL de la app en **Google Chrome** o **Navegador Mi** en tu Xiaomi Redmi Note 14 / 15.
2. Pulsa el botón **"Instalar en Android"** dentro de la app (pestaña **Android**) o el menú \`⋮ -> Instalar aplicación\`.
3. Tendrás el icono nativo en tu pantalla de inicio, funcionamiento sin conexión, cámara para escanear códigos y notificaciones.

## Opción 2: Compilar el archivo .APK en la nube gratis (sin PC potente)
1. Sube el contenido de este ZIP a un repositorio privado o público en **GitHub**.
2. Ve a la pestaña **Actions** -> **Compilar APK Android MiCesta** -> **Run workflow**.
3. En ~2 minutos descarga el artefacto **MiCesta-Android-APK** (\`app-debug.apk\`) e instálalo en tu Xiaomi activando *"Instalar desde orígenes desconocidos"*.

## Opción 3: Compilar el .APK en tu PC con Android Studio
\`\`\`bash
cp package.capacitor.json package.json
npm install
npm run build
npx cap add android
cp android-config/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
cp android-config/variables.gradle android/variables.gradle
npx cap sync android
cd android && ./gradlew assembleDebug
\`\`\`
El archivo quedará en: \`android/app/build/outputs/apk/debug/app-debug.apk\`.

## Ajustes recomendados en Xiaomi HyperOS / MIUI para Alertas
- Mantén activado el permiso de **Notificaciones** y **Cámara** para MiCesta.
- Si compilas el APK, en *Ajustes > Aplicaciones > MiCesta > Ahorro de batería*, selecciona **Sin restricciones** para recibir alertas puntuales el día antes de cada compra.
`
      );

      // Bundle live project files cleanly into the ZIP
      const filesToCopy = [
        'index.html',
        'tsconfig.json',
        'vite.config.ts',
        'metadata.json',
      ];
      for (const relPath of filesToCopy) {
        const abs = path.join(__dirname, relPath);
        if (fs.existsSync(abs)) {
          zip.file(relPath, fs.readFileSync(abs));
        }
      }

      const dirsToCopy = ['src', 'public'];
      const addDirToZip = (dirRel: string) => {
        const absDir = path.join(__dirname, dirRel);
        if (!fs.existsSync(absDir)) return;
        for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
          const entryRel = path.join(dirRel, entry.name);
          if (entry.isDirectory()) {
            addDirToZip(entryRel);
          } else if (!entry.name.endsWith('.test.ts')) {
            zip.file(entryRel, fs.readFileSync(path.join(__dirname, entryRel)));
          }
        }
      };
      for (const d of dirsToCopy) {
        addDirToZip(d);
      }

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="MiCesta-Android-APK-Project.zip"'
      );
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error generando el archivo ZIP.';
      res.status(500).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MiCesta server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
