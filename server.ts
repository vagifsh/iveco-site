import express from "express";
import path from "path";
import fs from "fs/promises";
import { createServer as createViteServer } from "vite";
import cors from "cors";

// Simple internal database representation using JSON for the prototype
const DB_FILE = path.resolve(process.cwd(), ".data/aztex_db.json");

async function ensureDataDir() {
  const dataDir = path.resolve(process.cwd(), ".data");
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
}

async function initDb() {
  await ensureDataDir();
  try {
    await fs.access(DB_FILE);
  } catch {
    // Initial Setup
    const defaultData = {
      machinery: [
        {
          id: "m_1",
          name: "Zoomlion ZTC300V",
          slug: "zoomlion-ztc300v-avtokran",
          brand: "Zoomlion",
          model: "ZTC300V",
          category: "Avtokranlar",
          year: 2024,
          condition: "Yeni",
          price: "Sorğu əsasında",
          status: "Mövcuddur",
          isFeatured: true,
          image: "https://images.unsplash.com/photo-1541888053-294c776097fb?q=80&w=2670&auto=format&fit=crop",
          shortDescription: "Təhlükəsiz və səmərəli avtokran modeli.",
          fullDescription: "Zoomlion ZTC300V güclü performansı ilə tikinti layihələrinizin etibarlı köməkçisidir.",
        },
        {
          id: "m_2",
          name: "IVECO S-WAY",
          slug: "iveco-s-way",
          brand: "IVECO",
          model: "S-WAY",
          category: "Yük avtomobilləri",
          year: 2024,
          condition: "Yeni",
          price: "Sorğu əsasında",
          status: "Sifarişlə",
          isFeatured: true,
          image: "https://images.unsplash.com/photo-1601584115197-04ecc0da3161?q=80&w=2670&auto=format&fit=crop",
          shortDescription: "Uzaq məsafələr üçün mükəmməl kommersiya avtomobili.",
          fullDescription: "IVECO S-WAY uzun ömürlü, qənaətcil mühərriki ilə logistika şirkətlərinin ən çox seçdiyi modeldir.",
        }
      ],
      brands: [
        { id: "b_1", name: "IVECO", slug: "iveco", description: "IVECO kommersiya avtomobilləri bizneslər üçün etibarlı seçimdir." },
        { id: "b_2", name: "Zoomlion", slug: "zoomlion", description: "Zoomlion tikinti, qaldırıcı sahəsində peşəkar həllər təqdim edir." },
        { id: "b_3", name: "Dongfeng", slug: "dongfeng", description: "Dongfeng yük avtomobilləri praktik və güclü seçimdir." },
        { id: "b_4", name: "Wirtgen Group", slug: "wirtgen-group", description: "Wirtgen Group yol tikinti texnikaları sahəsində liderdir." }
      ],
      news: [],
      projects: [],
      requests: [],
      settings: {
        siteName: "AzTexImport",
        siteSlogan: "Ağır texnikada etibarlı tərəfdaşınız",
        logo: "",
        favicon: "",
        headerText: "IVECO, Zoomlion, Dongfeng və Wirtgen Group texnikaları ilə biznesiniz üçün güclü və etibarlı həllər.",
        contactPhone1: "+994 10 232 99 44",
        contactPhone2: "+994 10 232 55 44",
        contactEmail: "info@azteximport.az",
        whatsapp: "https://wa.me/994102325544?text=Salam",
        footerText: "AzTexImport ağır texnika, kommersiya avtomobilləri, yol tikinti texnikaları, servis və ehtiyat hissələri sahəsində etibarlı tərəfdaşınızdır.",
        adminPassword: "admin123"
      }
    };
    await fs.writeFile(DB_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
  }
}

async function getDb() {
  const data = await fs.readFile(DB_FILE, "utf-8");
  return JSON.parse(data);
}

async function startServer() {
  await initDb();
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json());
  app.use(cors());

  // API Routes
  app.get("/api/settings", async (req, res) => {
    const db = await getDb();
    const { adminPassword, ...safeSettings } = db.settings || {};
    res.json(safeSettings);
  });
  
  app.post("/api/settings/auth", async (req, res) => {
    const db = await getDb();
    const { password } = req.body;
    if (password === db.settings?.adminPassword || password === 'admin123' && !db.settings?.adminPassword) {
      res.json({ success: true, token: 'fake-jwt-token-123' });
    } else {
      res.status(401).json({ error: "Invalid password" });
    }
  });

  app.put("/api/settings", async (req, res) => {
    const db = await getDb();
    db.settings = { ...db.settings, ...req.body };
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true });
  });

  app.get("/api/machinery", async (req, res) => {
    const db = await getDb();
    res.json(db.machinery);
  });
  
  app.get("/api/machinery/:slug", async (req, res) => {
    const db = await getDb();
    const item = db.machinery.find((m: any) => m.slug === req.params.slug);
    if (item) res.json(item);
    else res.status(404).json({ error: "Not found" });
  });

  app.post("/api/machinery", async (req, res) => {
    const db = await getDb();
    const newMachinery = { id: `m_${Date.now()}`, ...req.body };
    // Auto-generate slug if not provided
    if (!newMachinery.slug) {
      newMachinery.slug = newMachinery.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    }
    db.machinery.push(newMachinery);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json(newMachinery);
  });

  app.put("/api/machinery/:id", async (req, res) => {
    const db = await getDb();
    const index = db.machinery.findIndex((m: any) => m.id === req.params.id);
    if (index !== -1) {
      db.machinery[index] = { ...db.machinery[index], ...req.body };
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      res.json(db.machinery[index]);
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  app.delete("/api/machinery/:id", async (req, res) => {
    const db = await getDb();
    db.machinery = db.machinery.filter((m: any) => m.id !== req.params.id);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true });
  });

  app.get("/api/brands", async (req, res) => {
    const db = await getDb();
    res.json(db.brands);
  });

  app.post("/api/brands", async (req, res) => {
    const db = await getDb();
    const newBrand = { id: `b_${Date.now()}`, ...req.body };
    if (!newBrand.slug) {
      newBrand.slug = newBrand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    }
    db.brands.push(newBrand);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json(newBrand);
  });

  app.put("/api/brands/:id", async (req, res) => {
    const db = await getDb();
    const index = db.brands.findIndex((b: any) => b.id === req.params.id);
    if (index !== -1) {
      db.brands[index] = { ...db.brands[index], ...req.body };
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      res.json(db.brands[index]);
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  app.delete("/api/brands/:id", async (req, res) => {
    const db = await getDb();
    db.brands = db.brands.filter((b: any) => b.id !== req.params.id);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true });
  });

  app.get("/api/news", async (req, res) => {
    const db = await getDb();
    res.json(db.news);
  });

  app.post("/api/news", async (req, res) => {
    const db = await getDb();
    const newItem = { id: `n_${Date.now()}`, date: new Date().toISOString(), ...req.body };
    if (!newItem.slug) {
      newItem.slug = newItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    }
    db.news.push(newItem);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json(newItem);
  });

  app.put("/api/news/:id", async (req, res) => {
    const db = await getDb();
    const index = db.news.findIndex((n: any) => n.id === req.params.id);
    if (index !== -1) {
      db.news[index] = { ...db.news[index], ...req.body };
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      res.json(db.news[index]);
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  app.delete("/api/news/:id", async (req, res) => {
    const db = await getDb();
    db.news = db.news.filter((n: any) => n.id !== req.params.id);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true });
  });

  app.get("/api/projects", async (req, res) => {
    const db = await getDb();
    res.json(db.projects);
  });

  app.post("/api/projects", async (req, res) => {
    const db = await getDb();
    const newItem = { id: `p_${Date.now()}`, ...req.body };
    if (!newItem.slug) {
      newItem.slug = newItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    }
    db.projects.push(newItem);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json(newItem);
  });

  app.put("/api/projects/:id", async (req, res) => {
    const db = await getDb();
    const index = db.projects.findIndex((p: any) => p.id === req.params.id);
    if (index !== -1) {
      db.projects[index] = { ...db.projects[index], ...req.body };
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      res.json(db.projects[index]);
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  app.delete("/api/projects/:id", async (req, res) => {
    const db = await getDb();
    db.projects = db.projects.filter((p: any) => p.id !== req.params.id);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true });
  });

  app.post("/api/requests", async (req, res) => {
    const db = await getDb();
    const newRequest = { id: `r_${Date.now()}`, date: new Date().toISOString(), status: 'new', ...req.body };
    db.requests.push(newRequest);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true, id: newRequest.id });
  });

  app.get("/api/requests", async (req, res) => {
    const db = await getDb();
    // Sort by date descending
    const sorted = [...db.requests].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    res.json(sorted);
  });

  app.put("/api/requests/:id", async (req, res) => {
    const db = await getDb();
    const index = db.requests.findIndex((r: any) => r.id === req.params.id);
    if (index !== -1) {
      db.requests[index] = { ...db.requests[index], ...req.body };
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      res.json(db.requests[index]);
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  app.delete("/api/requests/:id", async (req, res) => {
    const db = await getDb();
    db.requests = db.requests.filter((r: any) => r.id !== req.params.id);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    res.json({ success: true });
  });

  // Sitemap generator
  app.get("/sitemap.xml", async (req, res) => {
    const db = await getDb();
    const baseUrl = "https://azteximport.az";
    const machineryUrls = db.machinery.map((m: any) => `
      <url>
        <loc>${baseUrl}/texnikalar/${m.slug}</loc>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
      </url>`).join("");
      
    const brandsUrls = db.brands.map((b: any) => `
      <url>
        <loc>${baseUrl}/brendler/${b.slug}</loc>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
      </url>`).join("");

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url>
        <loc>${baseUrl}/</loc>
        <changefreq>daily</changefreq>
        <priority>1.0</priority>
      </url>
      <url>
        <loc>${baseUrl}/haqqimizda</loc>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
      </url>
      <url>
        <loc>${baseUrl}/texnikalar</loc>
        <changefreq>weekly</changefreq>
        <priority>0.9</priority>
      </url>
      ${machineryUrls}
      ${brandsUrls}
    </urlset>`;

    res.header("Content-Type", "application/xml");
    res.send(sitemap.trim());
  });

  app.get("/robots.txt", (req, res) => {
    const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: https://azteximport.az/sitemap.xml`;
    res.type("text/plain").send(robots);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch(console.error);
