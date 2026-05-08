// api/detect.js
// Backend-Funktion mit Rate Limiting und besserer Fehlerbehandlung.
// Der API Key bleibt sicher auf dem Vercel-Server.

// In-Memory Rate Limit Store (pro Server-Instanz)
const rateLimitStore = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 Stunde
  const maxRequests = 30; // 30 Calls pro IP pro Stunde

  if (!rateLimitStore.has(ip)) {
    rateLimitStore.set(ip, []);
  }

  const timestamps = rateLimitStore.get(ip);
  const recent = timestamps.filter(t => now - t < windowMs);

  if (recent.length >= maxRequests) {
    return { allowed: false, retryAfter: Math.ceil((recent[0] + windowMs - now) / 1000) };
  }

  recent.push(now);
  rateLimitStore.set(ip, recent);

  if (rateLimitStore.size > 1000) {
    const oldestKey = rateLimitStore.keys().next().value;
    rateLimitStore.delete(oldestKey);
  }

  return { allowed: true };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
    || req.headers['x-real-ip']
    || 'unknown';

  const rateCheck = checkRateLimit(ip);
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfter));
    return res.status(429).json({
      error: 'Zu viele Anfragen. Bitte warte einen Moment.',
      retryAfter: rateCheck.retryAfter
    });
  }

  try {
    const { productName } = req.body;

    if (!productName || typeof productName !== 'string') {
      return res.status(400).json({ error: 'productName fehlt' });
    }

    const trimmed = productName.trim();

    if (trimmed.length < 3) return res.status(400).json({ error: 'productName zu kurz' });
    if (trimmed.length > 200) return res.status(400).json({ error: 'productName zu lang' });

    const systemPrompt = `Du bist ein Zoll-Experte für EU-Importe aus China. Deine Aufgabe: Ordne eine Produktbeschreibung einer Kategorie zu.

Verfügbare Kategorien (Key · Beschreibung):
- cloth-knit: Bekleidung aus Baumwolle, gestrickt/gewirkt (T-Shirt Baumwolle, Hoodie, Sweatshirt, Socken, Strickpulli)
- cloth-woven: Bekleidung gewebt (Hemd, Bluse, Jeans, Chino, Shorts, Kleid, leichte Jacke, Mantel)
- cloth-synth: Bekleidung aus Synthetik/Chemiefasern (Sport-Shirts, Trikots, Performance-Wear, Jersey)
- underwear: Unterwäsche, Feinstrumpfhosen, Leggings, Tights, BH, Boxershorts
- headwear: Kopfbedeckungen (Cap, Mütze, Beanie, Hut, Bucket Hat)
- leather-bag: Handtaschen/Rucksäcke aus echtem Leder
- syn-bag: Handtaschen aus Kunstleder/PU/Textil (nicht echtes Leder)
- backpack: Rucksäcke, Sporttaschen, Reisetaschen aus Kunststoff/Textil
- leather-acc: Gürtel/Wallets/Geldbörsen aus echtem Leder
- textile-acc: Textile Accessoires (Gürtel aus Stoff, Schals, Tücher)
- jewelry: Modeschmuck (Ketten, Armbänder, Ringe aus Metall/Bijouterie)
- sunglasses: Sonnenbrillen, Brillen
- watch: Armbanduhren
- sneaker: Sportschuhe/Sneaker/Turnschuhe
- leather-shoe: Schuhe mit Leder-Oberteil (Business, Anzug)
- plastic-shoe: Schuhe aus Kunststoff (Flip-Flops, Crocs, Badelatschen)
- paper-pack: Verpackungen/Hangtags/Karton aus Papier
- plastic-pack: Verpackung aus Kunststoff (Polybags, Folien)
- woven-label: Gewebte/gestickte Labels und Patches
- metal-hw: Metall-Hardware (Knöpfe, Schnallen, Nieten, Ösen)
- zipper: Reißverschlüsse
- home-cotton: Haushaltstextil aus Baumwolle (Handtuch, Decke, Bettwäsche, Kissenbezug)
- plastic-goods: Allgemeine Kunststoffwaren (Handyhülle, Yogamatte, Regenschirm)
- candles: Kerzen, Duftkerzen
- electronics: Elektronik (Kopfhörer, Kabel, Powerbank, Phones)
- other: Passt in keine der obigen Kategorien

Regel: Bei Schuhen und Taschen ist das Material entscheidend (Leder vs. Kunststoff/Kunstleder). Bei Bekleidung ist die Herstellungsart entscheidend (gestrickt = Kapitel 61, gewebt = Kapitel 62) und das Material. Im Zweifel: Wenn Baumwolle/Cotton erwähnt ist → cloth-knit für Shirts/Hoodies. Wenn nur "T-Shirt" → cloth-knit. Sport-T-Shirts/Performance-Wear → cloth-synth.

Antworte NUR mit einem JSON-Objekt in diesem exakten Format (kein Markdown, kein Text davor/danach):
{"key": "cloth-knit", "confidence": "high", "reason": "Kurze Begründung auf Deutsch, max 1 Satz"}

confidence: "high" wenn eindeutig, "medium" wenn mehrere Kategorien passen könnten, "low" wenn Produktbeschreibung unklar ist.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 200,
        system: systemPrompt,
        messages: [
          { role: 'user', content: `Produktbeschreibung: "${trimmed}"` }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Anthropic API error:', response.status, errorText);
      return res.status(500).json({ error: 'API-Fehler' });
    }

    const data = await response.json();
    const text = data.content
      .filter(i => i.type === 'text')
      .map(i => i.text)
      .join('')
      .trim();

    const clean = text.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch (e) {
      console.error('JSON parse error:', clean);
      return res.status(500).json({ error: 'Antwort konnte nicht gelesen werden' });
    }

    return res.status(200).json(parsed);

  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
}
