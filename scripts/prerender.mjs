import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const publicDir = path.resolve(root, "dist/public");
const templatePath = path.join(publicDir, "index.html");
const serverEntryPath = path.join(root, "dist/server/entry-server.js");
const siteUrl = "https://arquitectochile.com";
const buildDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Santiago",
}).format(new Date());

const prerenderRoutes = [
  "/",
  "/servicios-a-domicilio",
  "/asesoria-arquitectonica-terreno",
  "/regularizacion-inmuebles",
  "/regularizacion-viviendas-la-florida",
  "/disenemos-tus-nuevos-espacios",
  "/inspeccion-tecnica-viviendas",
  "/tasacion-viviendas-urbanas",
  "/reacondicionamiento-termico-viviendas",
  "/sistema-eifs",
  "/permiso-edificacion-recepcion-final",
  "/revisor-independiente-de-arquitectura",
  "/obras-menores-empresas",
  "/calculadora-costos",
  "/calculadora-carga-de-ocupacion",
  "/colaboradores",
  "/casos-de-exito",
  "/antes-de-construir",
  "/revista",
  "/blog",
  "/contacto",
  "/aviso-legal",
  "/politica-privacidad",
  "/politica-cookies",
];

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function upsertMeta(html, key, name, content) {
  const value = escapeHtml(content);
  const match = new RegExp(
    `<meta(?=[^>]*\\b${key}=["']${escapeRegExp(name)}["'])[^>]*>`,
    "i",
  );
  const tag = `<meta ${key}="${escapeHtml(name)}" content="${value}" />`;
  return match.test(html)
    ? html.replace(match, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

function upsertCanonical(html, url) {
  const match = /<link(?=[^>]*\brel=["']canonical["'])[^>]*>/i;
  const tag = `<link rel="canonical" href="${escapeHtml(url)}" />`;
  return match.test(html)
    ? html.replace(match, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

function applyPageHead(template, pageHead, route) {
  const title = pageHead?.title || "ArquitectoChile | Arquitectura en Santiago";
  const description =
    pageHead?.description ||
    "Arquitecto con 27 años de experiencia. Diseño, permisos, regularizaciones y revisión independiente en Santiago.";
  const canonical = `${siteUrl}${route === "/" ? "" : route}`;
  const robots = pageHead?.noindex ? "noindex, nofollow" : "index, follow";

  let html = template.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(title)}</title>`,
  );
  html = upsertMeta(html, "name", "description", description);
  html = upsertMeta(html, "name", "robots", robots);
  html = upsertMeta(html, "property", "og:title", title);
  html = upsertMeta(html, "property", "og:description", description);
  html = upsertMeta(html, "property", "og:url", canonical);
  html = upsertMeta(
    html,
    "property",
    "og:image",
    pageHead?.ogImage || `${siteUrl}/og-image.jpg`,
  );
  html = upsertMeta(html, "name", "twitter:title", title);
  html = upsertMeta(html, "name", "twitter:description", description);
  if (route === "/__prerender_not_found__") {
    html = html.replace(
      /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi,
      "",
    );
  } else {
    html = upsertCanonical(html, canonical);
  }

  html = html.replace(
    /<script\b(?=[^>]*\bid=["']page-jsonld["'])[^>]*>[\s\S]*?<\/script>/gi,
    "",
  );
  if (pageHead?.jsonLd) {
    const jsonLd = JSON.stringify(pageHead.jsonLd).replace(/</g, "\\u003c");
    html = html.replace(
      "</head>",
      `  <script type="application/ld+json" id="page-jsonld">${jsonLd}</script>\n  </head>`,
    );
  }

  return html;
}

function insertRenderedApp(template, renderedHtml, route) {
  const rootMarkup = `<div id="root">${renderedHtml}</div>`;
  const renderedTemplate = template.replace(
    /<div id="root">[\s\S]*?<\/div>/i,
    rootMarkup,
  );
  if (renderedTemplate === template) {
    throw new Error(`Could not find the #root placeholder while prerendering ${route}`);
  }
  return renderedTemplate;
}

async function main() {
  const template = await readFile(templatePath, "utf8");
  const { render, blogSlugs = [] } = await import(pathToFileURL(serverEntryPath).href);
  prerenderRoutes.push(...blogSlugs.map((slug) => `/blog/${slug}`));
  const sitemapEntries = [];
  const llmsEntries = [];
  const spaShell = applyPageHead(
    template,
    {
      title: "ArquitectoChile | Arquitectura, permisos y regularización en Santiago",
      description:
        "Arquitecto con 27 años de experiencia. Diseño, permisos, regularizaciones y revisión independiente en Santiago.",
      path: "/",
    },
    "/",
  );
  await writeFile(path.join(publicDir, "spa-shell.html"), spaShell);

  for (const route of prerenderRoutes) {
    const result = render(route);
    const renderedHtml = typeof result === "string" ? result : result.html;
    const pageHead = typeof result === "string" ? {} : result.head;
    const html = applyPageHead(
      insertRenderedApp(template, renderedHtml, route),
      pageHead,
      route,
    );
    const relativePath = route === "/" ? "index.html" : `${route.slice(1)}/index.html`;
    const outputPath = path.join(publicDir, relativePath);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, html);

    llmsEntries.push({ route, title: pageHead?.title, description: pageHead?.description });
    sitemapEntries.push(
      `  <url>\n    <loc>${siteUrl}${route === "/" ? "" : route}</loc>\n    <lastmod>${buildDate}</lastmod>\n  </url>`,
    );
    console.log(`Prerendered ${route} -> ${path.relative(root, outputPath)}`);
  }
  // Páginas de venta estáticas (client/public/*.html) que también van al sitemap
  for (const route of ["/subdivision", "/guia-subdivision", "/como-pedir-cip", "/fusion-de-terrenos", "/certificado-de-informes-previos"]) {
    sitemapEntries.push(`  <url>\n    <loc>${siteUrl}${route}</loc>\n    <lastmod>${buildDate}</lastmod>\n  </url>`);
  }

  const notFound = render("/__prerender_not_found__");
  const notFoundHtml = insertRenderedApp(
    template,
    typeof notFound === "string" ? notFound : notFound.html,
    "/__prerender_not_found__",
  );
  await writeFile(
    path.join(publicDir, "404.html"),
    applyPageHead(
      notFoundHtml,
      typeof notFound === "string" ? {} : notFound.head,
      "/__prerender_not_found__",
    ),
  );

  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapEntries,
    "</urlset>",
    "",
  ].join("\n");
  await writeFile(path.join(publicDir, "sitemap.xml"), sitemap);
  console.log(`Generated ${path.relative(root, path.join(publicDir, "sitemap.xml"))} (${buildDate})`);

  // llms.txt: mapa del sitio para asistentes de IA (ChatGPT, Claude, Perplexity, Gemini)
  const clean = (t = "") => String(t).replace(/\s*\|\s*ArquitectoChile.*$/i, "").trim();
  const line = (e) => `- [${clean(e.title) || e.route}](${siteUrl}${e.route === "/" ? "" : e.route})${e.description ? `: ${e.description}` : ""}`;
  const blog = llmsEntries.filter((e) => e.route.startsWith("/blog/"));
  const pages = llmsEntries.filter((e) => !e.route.startsWith("/blog/") && e.route !== "/blog");
  const llms = [
    "# ArquitectoChile.com",
    "",
    "> Oficina de arquitectura de Patricio Becar Elissegaray, arquitecto de la Universidad de Chile (1999), con 27 años de experiencia y Revisor Independiente de Arquitectura inscrito en el Registro MINVU. Trabajó en las Direcciones de Obras de Peñalolén, Santiago y La Florida. Especialista en Permiso de Edificación, Recepción Final, Regularización de viviendas, fusión de terrenos y revisión independiente en Santiago de Chile.",
    "",
    "## Servicios",
    ...pages.map(line),
    "",
    "## Guías del blog",
    ...blog.map(line),
    "",
    "## Contacto",
    `- Sitio: ${siteUrl}`,
    "- Correo: contacto@arquitectochile.com",
    "",
  ].join("\n");
  await writeFile(path.join(publicDir, "llms.txt"), llms);
  console.log("Generated llms.txt");
}

main().catch((error) => {
  console.error("Prerender failed:", error);
  process.exitCode = 1;
});
