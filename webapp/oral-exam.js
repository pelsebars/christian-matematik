import { renderOralExamFifteen } from "./oral-exam-fifteen.js";
import { renderOralExamFourteen } from "./oral-exam-fourteen.js";
import { renderOralExamThirteen } from "./oral-exam-thirteen.js";
import { renderOralExamTwelve } from "./oral-exam-twelve.js";
import { renderOralExamEleven } from "./oral-exam-eleven.js";
import { renderOralExamTen } from "./oral-exam-ten.js";
import { renderOralExamNine } from "./oral-exam-nine.js";
import { renderOralExamEight } from "./oral-exam-eight.js";
import { renderOralExamSeven } from "./oral-exam-seven.js";
import { renderOralExamSix } from "./oral-exam-six.js";
import { renderOralExamFive } from "./oral-exam-five.js";
import { renderOralExamFour } from "./oral-exam-four.js";
import { renderOralExamThree } from "./oral-exam-three.js";
import { renderOralExamTwo } from "./oral-exam-two.js";
const frac = (a, b) => `<span class="oral-frac"><span>${a}</span><span>${b}</span></span>`;
const eq = s => `<div class="oral-equation">${s}</div>`;
const lim = '<span class="oral-limit">lim<small>h → 0</small></span>';
const quotient = frac('f(x₀ + h) − f(x₀)', 'h');
const step = (title, body) => `<div class="oral-step"><h3>${title}</h3>${body}</div>`;
const say = s => `<p class="oral-say"><strong>Sådan kan du sige det:</strong> “${s}”</p>`;
const question = (q, a) => `<details><summary>${q}</summary><p>${a}</p></details>`;
export function renderOralExam() {
 if (location.hash === "#oralExam/15") return renderOralExamFifteen();
 if (location.hash === "#oralExam/14") return renderOralExamFourteen();
 if (location.hash === "#oralExam/13") return renderOralExamThirteen();
 if (location.hash === "#oralExam/12") return renderOralExamTwelve();
 if (location.hash === "#oralExam/11") return renderOralExamEleven();
 if (location.hash === "#oralExam/10") return renderOralExamTen();
 if (location.hash === "#oralExam/9") return renderOralExamNine();
 if (location.hash === "#oralExam/8") return renderOralExamEight();
 if (location.hash === "#oralExam/7") return renderOralExamSeven();
 if (location.hash === "#oralExam/6") return renderOralExamSix();
 if (location.hash === "#oralExam/5") return renderOralExamFive();
 if (location.hash === "#oralExam/4") return renderOralExamFour();
 if (location.hash === "#oralExam/3") return renderOralExamThree();
 if (location.hash === "#oralExam/2") return renderOralExamTwo();
 document.querySelector('#oralExamView').innerHTML = `
 <header class="oral-header"><p class="oral-eyebrow">Mundtlig eksamen · Spørgsmål 1</p><h1>Differentialregning</h1><p class="oral-lead">Fra sekantens hældning til et bevis for produktreglen.</p><p>Fremlæggelse: ca. 10–15 minutter · Derefter samtale og spørgsmål</p></header>
 <section class="oral-card oral-source"><h2>Det præcise eksamensspørgsmål</h2><ol><li>Definér differentiabilitet og kontinuitet.</li><li>Bevis at en differentiabel funktion er kontinuert.</li><li>Udled formlen til differentiation af et produkt af to differentiable funktioner (produktreglen).</li></ol></section>
 <section class="oral-card oral-outline"><p class="oral-eyebrow">Dit talepapir</p><h2>Disposition til fremlæggelsen</h2><p>Brug stikordene til at tale frit. Resten af siden hjælper dig med at forstå og øve argumenterne.</p><ol><li><strong>Definitioner · 3–4 min.</strong> Differenskvotient → grænseværdi → differentialkvotient. Kontinuitet: grænseværdi = funktionsværdi. Vis sekant og tangent.</li><li><strong>Differentiabel ⇒ kontinuert · 2–3 min.</strong> Skriv ændringen som differenskvotient gange h. Tag grænseværdien. Vis hvorfor den omvendte påstand ikke gælder.</li><li><strong>Produktreglen · 5–7 min.</strong> Antag f og g differentiable. Skriv produktets differenskvotient. Læg til og træk fra. Opdel, tag grænseværdi og brug kontinuitet. Afslut med et eksempel.</li></ol><p>Tiderne er vejledende. Prioritér de begrundede beviser, og tilpas tempoet til samtalen.</p></section>
 <div class="oral-presentation"><p class="oral-eyebrow">Selve fremlæggelsen</p>
 <section class="oral-card"><h2>1. Definér differentiabilitet og kontinuitet</h2>
 ${say('Jeg vil først definere differentiabilitet og kontinuitet. Derefter beviser jeg sammenhængen mellem dem, og til sidst bruger jeg den i udledningen af produktreglen.')}
 <p>Vi ser på en reel funktion f, som er defineret i et åbent interval omkring x₀. Her kan vi nærme os x₀ fra begge sider.</p>
 <h3>Differentiabilitet: en bestemt, endelig hældning</h3><p>For h ≠ 0 er differenskvotienten hældningen på sekanten gennem punkterne (x₀, f(x₀)) og (x₀ + h, f(x₀ + h)):</p>${eq(quotient)}
 <p>Funktionen er <strong>differentiabel i x₀</strong>, hvis differenskvotienten har en endelig grænseværdi, når h går mod 0. Grænseværdien kaldes differentialkvotienten f′(x₀):</p>${eq(`f′(x₀) = ${lim} ${quotient}`)}
 <p>Det er tangentens hældning og funktionens øjeblikkelige ændringshastighed. Grænseværdien skal være den samme fra venstre og højre. Vi sætter aldrig h = 0 i brøken.</p>
 <figure><svg viewBox="0 0 620 300" role="img" aria-labelledby="oral-secant-title"><title id="oral-secant-title">En blå parabel med en violet sekant gennem P og Q og en grøn tangent i P. Den vandrette ændring er h.</title><path d="M45 255H590 M70 275V25" stroke="#536078" fill="none"/><text x="585" y="278">x</text><text x="48" y="28">y</text><path d="M100 247 Q310 247 520 37" stroke="#1f6feb" stroke-width="4" fill="none"/><path d="M100 269.7L540 125.1" stroke="#147d69" stroke-width="3"/><path d="M150 275.3L510 67.3" stroke="#7257d9" stroke-width="3"/><path d="M238 224.3V255 M448 102.8V255 M238 240H448" stroke="#536078" stroke-dasharray="5 5" fill="none"/><circle cx="238" cy="224.3" r="6" fill="#16223a"/><circle cx="448" cy="102.8" r="6" fill="#16223a"/><text x="214" y="212">P</text><text x="458" y="96">Q</text><text x="225" y="278">x₀</text><text x="421" y="278">x₀ + h</text><text x="337" y="233">h</text><text x="477" y="166" fill="#147d69">tangent</text><text x="365" y="49" fill="#7257d9">sekant</text></svg><figcaption>P bliver stående. Når Q nærmer sig P langs grafen, nærmer sekantens hældning sig tangentens hældning, hvis f er differentiabel. Figuren viser h &gt; 0; definitionen omfatter begge sider.</figcaption></figure>
 <h3>Kontinuitet: værdierne nærmer sig f(x₀)</h3><p>Funktionen er <strong>kontinuert i x₀</strong>, hvis:</p>${eq(`${lim} f(x₀ + h) = f(x₀)`)}<p>Altså: f(x₀) er defineret, grænseværdien findes, og de er ens. På et interval kræver kontinuitet dette i hvert punkt, med ensidige grænser ved eventuelle endepunkter.</p>${say('Kontinuitet handler om funktionsværdierne: Når x nærmer sig x₀, nærmer f(x) sig f(x₀). Differentiabilitet stiller også et krav til hældningen.')}
 </section>
 <section class="oral-card"><h2>2. Bevis: En differentiabel funktion er kontinuert</h2><p><strong>Antagelse:</strong> f er differentiabel i x₀. <strong>Vi vil vise:</strong> f(x₀ + h) → f(x₀), når h → 0.</p>
 ${step('Trin 1 · Omskriv ændringen', `<p>For h ≠ 0 kan vi gange og dividere med h:</p>${eq(`f(x₀ + h) − f(x₀) = ${quotient} · h`)}`)}
 ${step('Trin 2 · Brug differentiabiliteten', `<p>Differenskvotienten går mod det endelige tal f′(x₀), og h går mod 0. Regnereglen for grænseværdien af et produkt giver:</p>${eq(`${lim} [f(x₀ + h) − f(x₀)] = f′(x₀) · 0 = 0`)}`)}
 ${step('Trin 3 · Konkludér kontinuitet', `${eq(`${lim} f(x₀ + h) = f(x₀)`)}<p>Dette er netop definitionen på kontinuitet i x₀. Derfor er enhver differentiabel funktion kontinuert dér, hvor den er differentiabel.</p>`)}
 ${say('Bevisets idé er at skrive ændringen i funktionsværdien som hældning gange tilvækst. Hældningen nærmer sig et endeligt tal, mens tilvæksten går mod nul. Derfor går ændringen mod nul.')}
 <aside class="oral-note"><h3>Den omvendte påstand gælder ikke</h3><p>f(x) = |x| er kontinuert i 0, da |h| → 0. Men differenskvotienten |h|/h er −1 for h &lt; 0 og +1 for h &gt; 0. Der er ingen fælles grænseværdi, så f er ikke differentiabel i 0.</p><svg viewBox="0 0 460 190" role="img" aria-labelledby="oral-corner-title"><title id="oral-corner-title">Grafen for absolutværdien har et knæk i nul, med hældning minus en fra venstre og plus en fra højre.</title><path d="M40 155H420 M230 175V20" stroke="#536078"/><path d="M100 25L230 155L360 25" fill="none" stroke="#1f6feb" stroke-width="4"/><text x="90" y="115">hældning −1</text><text x="290" y="115">hældning +1</text><text x="218" y="180">0</text><text x="410" y="176">x</text></svg></aside></section>
 <section class="oral-card"><h2>3. Udled produktreglen</h2><p>Lad f og g være differentiable i x₀, og sæt p(x) = f(x)g(x). Vi skal vise, at p er differentiabel, og finde p′(x₀).</p>
 <figure><svg viewBox="0 0 580 250" role="img" aria-labelledby="oral-area-title"><title id="oral-area-title">Et produkt som areal. Et rektangel med sider f og g udvides med delta f og delta g. De ekstra arealer er g gange delta f, f gange delta g og delta f gange delta g.</title><rect x="70" y="45" width="300" height="125" fill="#e9f2ff" stroke="#1f6feb"/><rect x="370" y="45" width="110" height="125" fill="#e6f6f1" stroke="#147d69"/><rect x="70" y="170" width="300" height="48" fill="#f0ecff" stroke="#7257d9"/><rect x="370" y="170" width="110" height="48" fill="#fff0e4" stroke="#b85d16"/><text x="190" y="110">f · g</text><text x="390" y="110">g · Δf</text><text x="190" y="200">f · Δg</text><text x="382" y="200">Δf · Δg</text><text x="210" y="32">f</text><text x="409" y="32">Δf</text><text x="40" y="111">g</text><text x="30" y="201">Δg</text></svg><figcaption>Intuition: Begge faktorer ændrer sig. Her betyder f og g værdierne i x₀, mens Δf og Δg er ændringerne. Tegningen viser positive længder og tilvækster; beviset nedenfor gælder også andre fortegn.</figcaption></figure>
 ${step('Trin 1 · Start med produktets differenskvotient', `${eq(frac('p(x₀ + h) − p(x₀)', 'h') + ' = ' + frac('f(x₀ + h)g(x₀ + h) − f(x₀)g(x₀)', 'h'))}<p>Vi bruger h ≠ 0. Vi kan ikke endnu skrive p′(x₀), for vi skal først vise, at grænseværdien findes.</p>`)}
 ${step('Trin 2 · Læg det samme til, som du trækker fra', `<p>Indsæt −f(x₀)g(x₀ + h) + f(x₀)g(x₀ + h) i tælleren. Det er nul, så udtrykkets værdi er uændret. Tælleren bliver:</p>${eq('f(x₀ + h)g(x₀ + h) − f(x₀)g(x₀ + h)<br>+ f(x₀)g(x₀ + h) − f(x₀)g(x₀)')}<p>Tag g(x₀ + h) uden for parentes i de første to led og f(x₀) i de sidste to:</p>${eq('[f(x₀ + h) − f(x₀)]g(x₀ + h)<br>+ f(x₀)[g(x₀ + h) − g(x₀)]')}`)}
 ${step('Trin 3 · Del med h', `${eq(`${quotient} · g(x₀ + h)<br>+ f(x₀) · ${frac('g(x₀ + h) − g(x₀)', 'h')}`)}<p>Nu kan vi genkende differenskvotienterne for f og g.</p>`)}
 ${step('Trin 4 · Tag grænseværdien', `<ul><li>Den første differenskvotient går mod f′(x₀), fordi f er differentiabel.</li><li>g(x₀ + h) går mod g(x₀), fordi g er kontinuert. Det følger af differentiabiliteten og beviset i del 2.</li><li>f(x₀) er konstant i forhold til h.</li><li>Den anden differenskvotient går mod g′(x₀), fordi g er differentiabel.</li></ul><p>Grænseværdireglerne for sum og produkt giver en endelig grænseværdi. Derfor er p differentiabel, og:</p>${eq('p′(x₀) = f′(x₀)g(x₀) + f(x₀)g′(x₀)')}<p>Da x₀ er et vilkårligt punkt, hvor begge funktioner er differentiable, skriver vi produktreglen:</p><div class="oral-result">${eq('(f · g)′(x) = f′(x)g(x) + f(x)g′(x)')}</div>`)}
 ${say('Jeg har opdelt produktets ændring i to bidrag. Ved at lægge et passende led til og trække det fra får jeg de to kendte differenskvotienter frem. Her bruger jeg også, at g er kontinuert, fordi g er differentiabel.')}
 <h3>Et kort eksempel og en kontrol</h3><p>Vælg f(x) = x² og g(x) = x³. Produktreglen giver:</p>${eq('(x² · x³)′ = 2x · x³ + x² · 3x² = 5x⁴')}<p>Kontrol: x² · x³ = x⁵, som også har den afledte 5x⁴. Eksemplet illustrerer reglen; det erstatter ikke beviset.</p>
 <h3>Afrunding</h3>${say('Jeg har defineret differentiabilitet og kontinuitet og bevist, at differentiabilitet medfører kontinuitet. Den sammenhæng brugte jeg til at udlede produktreglen: Man differentierer én faktor ad gangen og lægger de to bidrag sammen.')}
 </section></div>
 <section class="oral-practice oral-card"><p class="oral-eyebrow">Efter fremlæggelsen · Træning til samtalen</p><h2>Mundtlige øvelser</h2><p>Her slutter selve fremlæggelsen. Prøv at besvare spørgsmålene højt, før du åbner svarforslagene. Det er træningsspørgsmål, ikke det ukendte eksamensbilag.</p>
 ${question('1. Hvorfor må du ikke sætte h = 0 i differenskvotienten?', 'Så dividerer vi med nul. En grænseværdi beskriver, hvad udtrykket nærmer sig for h forskellig fra nul. Udtrykket behøver ikke være defineret i selve grænsepunktet.')}
 ${question('2. Kan en funktion være kontinuert uden at være differentiabel?', 'Ja. f(x) = |x| er kontinuert i 0, men differenskvotienten er −1 fra venstre og +1 fra højre. Vis knækket på grafen, og begrund det med de to ensidige grænseværdier.')}
 ${question('3. Hvor bruger du kontinuitet i udledningen af produktreglen?', 'Når g(x₀ + h) erstattes af grænseværdien g(x₀). Vi ved, at g er differentiabel, og del 2 viser derfor, at g er kontinuert.')}
 ${question('4. Hvorfor er (f · g)′ ikke bare f′ · g′?', 'Begge faktorers ændringer bidrager. Tag f(x) = g(x) = x: Produktet x² har den afledte 2x, mens f′g′ = 1. Produktreglen giver korrekt 1·x + x·1 = 2x.')}
 ${question('5. Hvad sker der, hvis g er konstant?', 'Hvis g(x) = c, er g′(x) = 0. Produktreglen giver (c·f)′ = f′·c + f·0 = c·f′.')}
 ${question('6. Kan et produkt være differentiabelt, selv om faktorerne ikke er det?', 'Ja. Vælg f(x) = g(x) = |x|. Ingen af dem er differentiable i 0, men produktet er x² og er differentiabelt i 0. Antagelserne i produktreglen er tilstrækkelige; eksemplet viser, at de ikke er nødvendige for, at produktet er differentiabelt.')}
 ${question('7. Du får en ukendt graf. Hvad vil du undersøge?', 'Se efter huller, spring og knæk. Ved et foreslået punkt undersøger du først, om funktionsværdien stemmer med grænseværdien. Dernæst undersøger du, om differenskvotienten har samme endelige grænseværdi fra begge sider. En skitse giver intuition; et egentligt bevis kræver oplysninger om funktionen.')}
 <p class="oral-note"><strong>Øv uden at læse op:</strong> Gennemfør fremlæggelsen med dispositionen som støtte. Tegn figurerne selv, og forklar især, hvorfor hvert trin i de to beviser er gyldigt.</p></section>`;
}

window.addEventListener("mathviewchange", event => {
 if (event.detail.view === "oralExam") renderOralExam();
});
