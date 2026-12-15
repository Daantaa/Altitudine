import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowDown,
  Clock3,
  ShieldCheck,
  MapPin,
  Drone,
  CalendarDays,
  Send,
  ClipboardCheck,
} from "lucide-react";
import { CTA } from "@/components/ui";
import { Results } from "@/features/catalog";
const steps = [
  [Drone, "Alege drona", "Compară autonomia, greutatea și tariful pe oră."],
  [
    CalendarDays,
    "Planifică zborul",
    "Alege locul de ridicare și verifică perioada dorită.",
  ],
  [
    Send,
    "Trimite cererea",
    "Verifică estimarea și urmărește confirmarea în cont.",
  ],
  [
    ClipboardCheck,
    "Ridică drona",
    "După confirmare, echipa verifică bateria, elicele și sistemul GPS înainte de predare.",
  ],
] as const;
const faq = [
  [
    "Cum se calculează costul?",
    "Tariful orar se aplică duratei exacte a intervalului rezervat. Totalul se rotunjește la două zecimale. Nu există o durată minimă facturată sau plăți online.",
  ],
  [
    "Cine poate solicita o dronă?",
    "Ai nevoie de un cont, de un număr de telefon din Republica Moldova și de vârsta de cel puțin 18 ani.",
  ],
  [
    "Pot anula o rezervare?",
    "Poți anula din cont o cerere în așteptare sau confirmată, înainte de ora de început. Completează motivul anulării.",
  ],
  [
    "Ce înseamnă un interval disponibil?",
    "Nu există o altă rezervare care să blocheze perioada. Predarea depinde și de returnarea dronei de către clientul anterior și de rezultatul inspecției.",
  ],
];
export default function Home() {
  return (
    <>
      <div className="wash">
        <section className="wrap hero split">
          <div>
            <p className="kicker">
              <span className="dot" /> Închirieri de drone · Moldova
            </p>
            <h1>
              Vezi lumea
              <br />
              de la <em>înălțime.</em>
            </h1>
            <p className="intro">
              Închiriază o dronă pentru proiectul tău. Alege modelul, locul și
              perioada, apoi urmărește cererea direct din cont.
            </p>
            <div className="row">
              <CTA href="/drone">
                Explorează dronele <ArrowRight size={18} />
              </CTA>
              <CTA outline href="/#pasi">
                Cum funcționează <ArrowDown size={16} />
              </CTA>
            </div>
          </div>
          <div className="scene">
            <Image
              src="/flight.jpg"
              alt="Dronă albă cu cameră în zbor"
              fill
              priority
              sizes="(max-width:800px) 100vw, 620px"
            />
            <span>Imagine ilustrativă</span>
          </div>
        </section>
      </div>
      <div className="wrap perks">
        {(
          [
            [Clock3, "Tarif pe oră", "Plătești pentru durata rezervată"],
            [MapPin, "Ridicare la locație", "Alegi un punct disponibil"],
            [
              ShieldCheck,
              "Inspecție înainte de zbor",
              "Verificări tehnice la predare",
            ],
          ] as const
        ).map(([Icon, title, sub]) => (
          <div key={title} className="row">
            <Icon />
            <div>
              <strong>{title}</strong>
              <small>{sub}</small>
            </div>
          </div>
        ))}
      </div>
      <section className="wrap blockSpace stack">
        <p className="kicker">Catalog</p>
        <div className="row between">
          <h2>Descoperă flota</h2>
          <Link href="/drone">Toate dronele →</Link>
        </div>
        <Results featured />
      </section>
      <div className="wash">
        <section id="pasi" className="wrap blockSpace stack">
          <p className="kicker">De la cerere la predare</p>
          <h2>Cum funcționează</h2>
          <div className="steps">
            {steps.map(([Icon, title, body], i) => (
              <article key={title} className="stack">
                <div className="row">
                  <Icon /> 0{i + 1}
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section className="wrap blockSpace split" id="despre">
        <div className="stack">
          <p className="kicker">Despre noi</p>
          <h2>O singură echipă, de la rezervare până la retur.</h2>
        </div>
        <p className="intro">
          La Altitudine gestionăm direct flota și punctele de ridicare din
          Republica Moldova. Vezi din start tariful, iar fiecare cerere are un
          istoric pe care îl poți consulta din cont.
        </p>
      </section>
      <section id="faq" className="wrap split blockSpace">
        <h2>Întrebări frecvente</h2>
        <div>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="wrap call row between">
        <h2>Pregătește următorul zbor.</h2>
        <CTA href="/drone">
          Rezervă o dronă <ArrowRight />
        </CTA>
      </section>
    </>
  );
}
