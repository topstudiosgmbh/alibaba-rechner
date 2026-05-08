# Alibaba True-Cost Rechner — Live-Setup auf Vercel

## Was du am Ende hast
Eine Live-Webseite (z.B. unter `dein-rechner.vercel.app` oder eigene Domain wie `rechner.stephan-wilske.de`), bei der die KI automatisch jedes Produkt erkennt — mit eingebauten Token-Sparern und Schutz vor Kostenexplosion.

## Optimierungen die schon eingebaut sind
- **Lokale Quick-Erkennung** für 60+ häufige Produkte (kein API-Call nötig)
- **Browser-Cache** speichert Erkennungen für 7 Tage
- **Mindestlänge 4 Zeichen** + 1 Sek Wartezeit (kein Spam-Calling)
- **Rate Limit:** 30 Calls pro IP pro Stunde (Schutz vor Bots)
- **Claude Haiku** als Modell (3-4x billiger als Sonnet)
- **Tooltips** für FOB, EUSt, Verzollung
- **Beispiel-Chips** zum schnellen Ausprobieren

→ Geschätzt: 5€ Guthaben reichen für 2.000-3.000 echte User.

---

## SCHRITT 1 — Anthropic API Key holen (5-10 Min)
*Wenn du den schon hast → weiter zu Schritt 2*

1. **https://console.anthropic.com/**
2. Sign Up mit deiner Email
3. **Plans & Billing** → Kreditkarte hinterlegen
4. **10€ Guthaben** aufladen (Add Credit)
5. **Spending Limit** setzen auf 20€/Monat (Schutz)
6. **API Keys** → Create Key → Name: "Alibaba-Rechner"
7. ⚠️ Key kopieren (beginnt mit `sk-ant-api03-...`) und sicher speichern (Passwort-Manager)
8. ⚠️ NIEMALS den Key in Screenshots, Chats oder öffentlich teilen

---

## SCHRITT 2 — GitHub Account (5 Min)
*Wenn du schon einen hast → weiter zu Schritt 3*

1. **https://github.com** → Sign up
2. Email bestätigen
3. Free Plan wählen

---

## SCHRITT 3 — Projekt auf GitHub hochladen (5 Min)

1. Eingeloggt → oben rechts **+** → **New repository**
2. Name: `alibaba-rechner` · Public · "Add a README" ankreuzen → Create
3. Im neuen Repo: **Add file** → **Upload files**
4. ZIP entpacken (du hast `vercel-projekt/` mit 3 Dateien drin)
5. Diese 3 Sachen hochladen:
   - `index.html`
   - `vercel.json`
   - **Ordner `api` mit `detect.js` darin** ← wichtig!
6. Falls beim Upload der Ordner-Pfad fehlt: Dateinamen umbenennen zu `api/detect.js` damit GitHub den Ordner anlegt
7. **Commit changes** (unten)

---

## SCHRITT 4 — Vercel Setup (10 Min)

1. **https://vercel.com** → Sign Up → **Continue with GitHub**
2. Vercel Zugriff auf GitHub erlauben
3. Im Vercel-Dashboard: **Add New** → **Project**
4. Repository **alibaba-rechner** suchen → **Import**
5. Bei "Configure Project":
   - **Environment Variables** aufklappen
   - Name: `ANTHROPIC_API_KEY`
   - Value: dein Key aus Schritt 1
   - **Add**
6. **Deploy** klicken
7. ⏳ ~1 Minute warten
8. Wenn fertig: **Visit** klicken → Webseite ist live!

URL sieht aus wie: `alibaba-rechner-xyz123.vercel.app`

---

## SCHRITT 5 — Eigene Domain (optional, 10 Min)

Wenn du eine eigene Domain wie `rechner.stephan-wilske.de` willst:

1. Vercel Projekt → **Settings** → **Domains**
2. Domain eintragen (musst du gekauft haben — IONOS, Namecheap, GoDaddy)
3. Vercel zeigt DNS-Einträge — diese bei deinem Domain-Provider eintragen
4. Nach 5-30 Min ist die Domain live

---

## TESTEN

1. Öffne deine URL
2. Klicke einen der Beispiel-Chips ("Hoodie")
3. Innerhalb 1 Sekunde sollte stehen: "✓ Erkannt: Bekleidung Baumwolle / gestrickt"
   → Das war Quick-Match (lokal, kein API-Call!)
4. Tippe etwas Ungewöhnliches: "Bambus Bettwäsche Set"
5. Nach ~1-2 Sek: KI-Erkennung sollte greifen
6. FOB-Preis 8.00, Stückzahl 200 → Berechnen
7. ✅ Wenn alles funktioniert: du bist live!

---

## FEHLERBEHEBUNG

**KI-Erkennung funktioniert nicht (immer "Verbindungsfehler")**
- Vercel Settings → Environment Variables → `ANTHROPIC_API_KEY` korrekt gesetzt?
- Anthropic Console → Account hat Guthaben?
- Nach Änderung der Variable: Vercel → Deployments → letztes → 3 Punkte → **Redeploy**

**"Zu viele Anfragen" sofort beim ersten Versuch**
- Sehr unwahrscheinlich. Eventuell teilst du dir IP mit anderen (VPN, Firmennetzwerk).
- Limit ist 30/Stunde pro IP. Lockern? In `api/detect.js` Zeile mit `maxRequests = 30` ändern.

**Domain funktioniert nicht**
- DNS-Einträge brauchen bis zu 24h
- Bei Cloudflare-DNS: Proxy auf "DNS only" stellen, nicht auf "Proxied"

---

## KOSTEN-ÜBERSICHT

- **Vercel Hosting:** kostenlos (Hobby Plan)
- **Anthropic API (Claude Haiku):**
  - ~0,001€ pro KI-Erkennung
  - Bei 60% Quick-Match-Rate: ~0,0004€ pro User
  - 1.000 User = ~0,40€
  - 10.000 User = ~4€
- **Domain:** 10-15€/Jahr (optional)

**Mit Spending Limit von 20€/Monat:** Du kannst NIE mehr ausgeben als du willst.

---

## NEXT STEPS NACH DEM GO-LIVE

1. ManyChat-Automation einrichten (Keyword "RECHNER" → Link)
2. Erstes Reel drehen: "Schau was dein Hoodie wirklich kostet" (Format: Schock-Reveal)
3. Email-Capture später nachrüsten (z.B. Modal nach erstem Berechnen)

Viel Erfolg, Stephan!
