import { Router } from "express";
import {
  issueCertificate,
  listCertificates,
  getCertificateFiles,
  deleteCertificate,
} from "../lib/ca.js";
import { uploadCustomCertificate, requestLetsEncryptCertificate, renewLetsEncryptCertificate } from "../lib/npm.js";

const router = Router();

// Richiede a NPM un certificato Let's Encrypt per produzione (HTTP-01).
// body: { domains: "a.com, b.com" | ["a.com"], niceName?: string }
router.post("/letsencrypt", async (req, res, next) => {
  try {
    const raw = req.body?.domains;
    const list = Array.isArray(raw) ? raw : String(raw || "").split(/[\s,]+/);
    const domains = [...new Set(list.map((d) => String(d).trim().toLowerCase()).filter(Boolean))];
    if (domains.length === 0) {
      return res.status(400).json({ error: "Inserisci almeno un dominio" });
    }
    for (const d of domains) {
      if (d.includes("*")) {
        return res.status(400).json({ error: `Wildcard non supportato da Let's Encrypt HTTP-01: ${d}` });
      }
      if (!/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(d)) {
        return res.status(400).json({ error: `Dominio non valido: ${d}` });
      }
    }
    const niceName = String(req.body?.niceName || "").trim();
    const certificate = await requestLetsEncryptCertificate({ domainNames: domains, niceName });
    res.status(201).json({ certificate });
  } catch (err) {
    next(err);
  }
});

// Forza il rinnovo di un certificato Let's Encrypt su NPM.
router.post("/letsencrypt/:id/renew", async (req, res, next) => {
  try {
    const certificate = await renewLetsEncryptCertificate(req.params.id);
    res.json({ certificate });
  } catch (err) {
    next(err);
  }
});

// Lista dei certificati emessi localmente.
router.get("/", async (req, res, next) => {
  try {
    res.json({ certificates: await listCertificates() });
  } catch (err) {
    next(err);
  }
});

// Emette (firma) un nuovo certificato X.509 con la CA root.
router.post("/", async (req, res, next) => {
  try {
    const info = await issueCertificate(req.body || {});
    res.status(201).json({ certificate: info });
  } catch (err) {
    next(err);
  }
});

// Scarica i file di un certificato: ?file=cert|key|fullchain
router.get("/:id/download", async (req, res, next) => {
  try {
    const files = await getCertificateFiles(req.params.id);
    const which = req.query.file || "fullchain";
    const map = {
      cert: { content: files.cert, name: "cert.crt" },
      key: { content: files.key, name: "private.key" },
      fullchain: { content: files.fullchain, name: "fullchain.crt" },
    };
    const f = map[which];
    if (!f) return res.status(400).json({ error: "file non valido" });
    res.setHeader("Content-Type", "application/x-pem-file");
    res.setHeader("Content-Disposition", `attachment; filename="${f.name}"`);
    res.send(f.content);
  } catch (err) {
    next(err);
  }
});

// Invia un certificato emesso a Nginx Proxy Manager.
router.post("/:id/push-to-npm", async (req, res, next) => {
  try {
    const files = await getCertificateFiles(req.params.id);
    const niceName = req.body?.niceName || `cert-manager-${req.params.id.slice(0, 8)}`;
    const created = await uploadCustomCertificate({
      niceName,
      certificate: files.fullchain,
      certificateKey: files.key,
    });
    res.status(201).json({ certificate: created });
  } catch (err) {
    next(err);
  }
});

// Elimina un certificato emesso localmente.
router.delete("/:id", async (req, res, next) => {
  try {
    await deleteCertificate(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
