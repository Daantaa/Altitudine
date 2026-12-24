# Proiectarea și implementarea unui sistem informatic pentru gestionarea închirierii dronelor

**Altitudine** este o aplicație web în limba română pentru o companie de închiriere a dronelor din Republica Moldova.

## Scopul proiectului

Scopul proiectului este de a centraliza gestionarea flotei, a clienților, a punctelor de ridicare și a închirierilor. Sistemul urmărește fiecare cerere de la alegerea dronei până la înregistrarea returului și previne rezervarea aceleiași drone pentru intervale care se suprapun.

- **Vizitatorul** poate consulta catalogul, compara modelele și crea un cont.
- **Clientul** alege drona, locația și perioada, verifică disponibilitatea și costul estimat, apoi trimite cererea. Își poate urmări închirierile și poate anula o cerere în așteptare sau confirmată înainte de ora de început.
- **Administratorul** gestionează dronele, fotografiile, locațiile și datele clienților. Acesta soluționează cererile, înregistrează verificările tehnice, predarea și returul și consultă statisticile.

### Reguli de închiriere

PostgreSQL verifică suprapunerile inclusiv atunci când doi clienți trimit cereri simultan. Cererile în așteptare, confirmate sau active blochează perioada rezervată. De exemplu, pentru o dronă rezervată între 10:00 și 11:00, o nouă rezervare poate începe la 11:00. Predarea efectivă necesită returnarea dronei de către clientul precedent și verificarea cu succes a bateriei, elicelor și sistemului GPS.

Aplicația afișează orele în fusul orar `Europe/Chisinau`. Costul se calculează în lei moldovenești (MDL), proporțional cu durata exactă. La un tarif de 150 MDL/oră, o închiriere de 90 de minute costă 225 MDL. Sistemul păstrează tariful de la momentul cererii chiar dacă administratorul modifică ulterior prețul. Aplicația nu procesează plăți online.

## Tehnologii și instrumente utilizate

| Domeniu | Tehnologii și rol |
| --- | --- |
| Aplicație web | Next.js 16 cu App Router și Server Actions, React 19 și TypeScript 5 în mod strict |
| Interfață | Tailwind CSS 4, componente personalizate pe baza shadcn/ui și Radix UI, pictograme Lucide React |
| Bază de date | PostgreSQL prin Supabase, politici de acces la nivel de rând (RLS), funcții SQL și constrângeri de excludere GiST |
| Autentificare și fișiere | Supabase Auth pentru conturi și sesiuni, Supabase Storage pentru fotografii, `@supabase/ssr` și `@supabase/supabase-js` pentru integrare |
| Formulare și validare | React Hook Form, Zod și libphonenumber-js |
| Date și statistici | date-fns, date-fns-tz și Recharts |
| Dezvoltare și versionare | Node.js, npm, Git, GitHub, ESLint și Prettier |
| Testare | Modulul de testare Node.js, PGlite, Playwright și biblioteca pg pentru teste cu conexiuni PostgreSQL independente |

## Instrucțiuni de rulare

Pentru dezvoltare locală se recomandă Node.js 24 LTS și npm 11. Este necesar un proiect Supabase pentru autentificare, catalog și rezervări. Comenzile de mai jos se execută în PowerShell, din directorul care conține `package.json`.

### 1. Instalarea dependențelor

Clonează depozitul Git sau extrage arhiva proiectului, deschide directorul în terminal și instalează versiunile definite în `package-lock.json`.

```powershell
npm ci
```

### 2. Configurarea bazei de date

Pentru un proiect Supabase nou, deschide **SQL Editor** și execută integral fiecare fișier, în ordinea din tabel. Dacă baza de date este deja configurată, nu repeta migrările aplicate.

| Ordine | Fișier | Rol |
| --- | --- | --- |
| 1 | [001_schema.sql](supabase/migrations/001_schema.sql) | Tabele, relații, reguli de acces și prevenirea suprapunerilor |
| 2 | [002_operations.sql](supabase/migrations/002_operations.sql) | Disponibilitate, rezervări, inspecții și schimbări de stare |
| 3 | [003_storage.sql](supabase/migrations/003_storage.sql) | Spațiul de stocare `drone-images` și permisiunile pentru fotografii |
| 4 | [004_stats.sql](supabase/migrations/004_stats.sql) | Statistici pentru panoul de administrare |

În **Supabase Auth**, activează autentificarea prin e-mail și parolă și confirmarea adresei de e-mail. Pentru rularea locală, setează **Site URL** la `http://localhost:3000` și adaugă separat cele două adrese în **Redirect URLs**.

```text
http://localhost:3000/auth/callback
http://localhost:3000/auth/callback?reset=1
```

### 3. Configurarea variabilelor de mediu

Creează fișierul `.env.local` în rădăcina proiectului, dacă nu există deja.

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Înlocuiește valorile dintre parantezele unghiulare cu adresa proiectului și cheia publicabilă din panoul **Connect** al proiectului Supabase.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=<URL-ul proiectului Supabase>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<cheia publicabilă Supabase>
```

Nu introduce parola bazei de date sau cheia `service_role` în aceste variabile. Păstrează fișierul `.env.local` în afara depozitului Git.

### 4. Pornirea aplicației

```powershell
npm run dev
```

Deschide [pagina principală](http://localhost:3000) în browser. Păstrează terminalul deschis pe durata utilizării. Pentru oprire, apasă **Ctrl + C**. După modificarea fișierului `.env.local`, repornește serverul.

### 5. Configurarea primului administrator

1. Creează un cont pe [pagina de înregistrare](http://localhost:3000/inregistrare) și confirmă adresa de e-mail în același browser.
2. În **Supabase → Authentication → Users**, copiază identificatorul UUID al contului pe care îl vei folosi pentru administrare.
3. În **SQL Editor**, înlocuiește `<UUID_CONT>` cu identificatorul copiat și execută comanda de mai jos.

```sql
UPDATE public.profiles AS p
SET role = 'admin'
FROM auth.users AS u
WHERE p.id = u.id
  AND u.id = '<UUID_CONT>'::uuid
  AND u.email_confirmed_at IS NOT NULL
RETURNING p.id, p.role;
```

Verifică dacă rezultatul conține contul dorit cu rolul `admin`. Deconectează-te, autentifică-te din nou și deschide [panoul de administrare](http://localhost:3000/admin).

### 6. Verificarea unei închirieri

1. În [Locații](http://localhost:3000/admin/locatii), adaugă un punct de ridicare și bifează **Activă** și **Permisă pentru ridicare**. Fără o astfel de locație, clienții nu pot trimite cereri.
2. În [Drone](http://localhost:3000/admin/drone), adaugă o dronă activă, completează specificațiile și tariful orar, apoi salvează.
3. Autentifică-te cu un cont separat de client. În [catalog](http://localhost:3000/drone), alege drona, punctul de ridicare și un interval viitor. Verifică disponibilitatea și confirmă trimiterea cererii.
4. Din contul de administrator, deschide [Închirieri](http://localhost:3000/admin/inchirieri), confirmă cererea și completează inspecția. Înregistrează predarea în intervalul rezervat și returul la primirea dronei.

### Verificări și rulare în modul de producție

| Comandă | Rezultat |
| --- | --- |
| `npm run lint` | Verifică regulile ESLint |
| `npm run typecheck` | Verifică tipurile TypeScript |
| `npm run test` | Rulează testele de validare, de calcul și de integrare cu PostgreSQL în memorie |
| `npm run build` | Generează versiunea optimizată a aplicației |
| `npm run start` | Pornește versiunea generată prin comanda de build |
| `npx playwright install chromium` | Instalează browserul pentru testele automate |
| `npm run e2e` | Rulează scenariile Playwright după generarea versiunii de producție |

Oprește serverul de dezvoltare înainte de a porni versiunea de producție pe același port. Testele care creează înregistrări se execută doar într-un proiect de test separat. Detaliile pentru conturile de test și verificarea rezervărilor simultane se găsesc în [SETUP.md](SETUP.md).

## Structura aplicației

```text
Altitudine/
├── public/                    Resurse statice
├── src/
│   ├── app/                   Pagini, rute și machete Next.js
│   │   ├── page.tsx           Pagina principală
│   │   ├── drone/             Catalog și detalii despre drone
│   │   ├── autentificare/     Acces în cont
│   │   ├── inregistrare/      Crearea unui cont
│   │   ├── recuperare-parola/ Solicitarea linkului de recuperare
│   │   ├── parola-noua/       Stabilirea unei parole noi
│   │   ├── auth/callback/     Procesarea linkurilor de autentificare
│   │   ├── client/            Profil, rezervări și istoricul închirierilor
│   │   └── admin/             Flotă, locații, clienți, inspecții și statistici
│   ├── components/            Componente reutilizabile, formulare și grafice
│   ├── features/              Operații de administrare, autentificare și închiriere
│   ├── lib/                   Validări, calculul prețului și conexiunea Supabase
│   ├── types/                 Tipuri TypeScript pentru baza de date
│   └── proxy.ts               Reînnoirea sesiunii de autentificare
├── supabase/
│   ├── migrations/            Scripturi SQL în ordinea aplicării
│   └── catalog-demo/          Date și imagini demonstrative
├── tests/                     Teste unitare, de integrare și de interfață
├── .env.example               Model pentru configurarea locală
├── package.json               Dependențe și comenzi npm
└── package-lock.json          Versiunile exacte ale dependențelor
```

## Documentație suplimentară

- [Ghidul clientului și al administratorului](GHID.md)
- [Arhitectura sistemului și relațiile dintre tabele](ARCHITECTURE.md)
- [Configurarea detaliată a mediului](SETUP.md)
- [Raportul de testare](TEST_REPORT.md)
- [Raportul de implementare](IMPLEMENTATION_REPORT.md)
