import type { Metadata } from "next";
import Link from "next/link";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_LOGIN } from "@/lib/demo-account";

// „O tomto demu“: co appka umí, co je opravdu funkční a co jen simulované, a jak demo předvést.
// Veřejná stránka (proxy.ts), odkaz je na přihlašovací stránce, v hlavičce i v patičce. Stejný text je v README (sekce Demo).

export const metadata: Metadata = { title: "O tomto demu – Obrazy na půl roku" };

const WORKS = [
  "Přihlášení, registrace pozvaných a demo účty pro každou roli.",
  "Nabídka obrazu s 1–5 fotkami (fotky se opravdu nahrávají a ukládají), úprava, skrytí.",
  "Katalog s filtry město, styl, rozměry a hodnota; půjčené obrazy mají štítek „Právě půjčeno“.",
  "Žádost o zápůjčku na 1, 3 nebo 6 měsíců, volitelně s nabídkou vlastního obrazu na výměnu; vlastník ji přijme nebo odmítne.",
  "Po přijetí obě strany vidí kontakty (e-mail a telefon), dřív ne.",
  "Zápůjčka ve stavech domluveno → předáno → vráceno, u výměny se posouvají oba obrazy; po vrácení se obraz vrátí do katalogu.",
  "Štítek „Blíží se konec“ v přehledu zápůjček, hodnocení palcem a komentářem, počet úspěšných zápůjček na profilu.",
  "Administrace provozovatele (přehled všeho, jen čtení) a tlačítko „Zpětná vazba“ na každé stránce.",
];

const SIMULATED = [
  "Všechna data jsou vymyšlená: lidé, obrazy, telefony i e-maily. Fotky jsou vygenerované obrázky.",
  "Sousedé Jan Vymyšlený a Eva Ukázková jsou fiktivní, za ně se přihlásit nejde. Jejich žádosti jsou připravené předem.",
  "Nikomu se nic neposílá: žádné e-maily ani upozornění, novou žádost uvidíte jen po přihlášení.",
  "Platby, kauce, pojištění, doprava a chat záměrně nejsou. Předání a vrácení se v appce jen označí tlačítkem, skutečně probíhá mimo appku.",
  "Konec zápůjčky je jen štítek, appka nic nevymáhá ani nepřipomíná.",
  "Demo účty jsou sdílené: co v nich změníte, uvidí i další, kdo demo zkouší. Výchozí stav vrátí „Přegenerovat demo data“.",
];

export default async function AboutDemoPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const { demo } = await searchParams;
  const user = await currentUser();
  const [vlastnik, zajemce, provozovatel] = DEMO_ACCOUNTS;
  return (
    <article className="max-w-3xl space-y-4">
      <h1 className="h1 mb-2">O tomto demu</h1>
      <p className="text-lg text-stone-600">
        Obrazy na půl roku je půjčovna obrazů mezi sousedy. Kdo má doma obraz, nabídne ho, půjčí si jiný a za pár měsíců
        obrazy zase vymění. Appka řeší nabídku, žádost a domluvu; předání, kauci a pojištění si lidé domlouvají sami.
      </p>

      <h2 className="h2">Role</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <b>Vlastník</b> nabízí své obrazy a přijímá nebo odmítá žádosti (demo účet <code>{vlastnik.login}</code>).
        </li>
        <li>
          <b>Zájemce</b> hledá v katalogu a posílá žádosti, případně nabídne vlastní obraz na výměnu (demo účet{" "}
          <code>{zajemce.login}</code>). Ve skutečnosti je každý uživatel vlastníkem i zájemcem zároveň.
        </li>
        <li>
          <b>Provozovatel</b> má navíc administraci s přehledem celé platformy (demo účet <code>{provozovatel.login}</code>).
        </li>
      </ul>
      <p className="muted">
        Heslo všech demo účtů je <b>{DEMO_PASSWORD_LOGIN}</b>, na{" "}
        <Link href="/auth/sign-in" className="link">
          přihlašovací stránce
        </Link>{" "}
        stačí kliknout na „Vyzkoušet jako …“.
      </p>

      <h2 className="h2">Co je plně funkční</h2>
      <ul className="list-disc space-y-1 pl-5">
        {WORKS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 className="h2">Co je simulované nebo chybí</h2>
      <ul className="list-disc space-y-1 pl-5">
        {SIMULATED.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 className="h2">Ukázka za pět minut</h2>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Přihlaste se jako <b>{zajemce.label}</b>. V katalogu vyfiltrujte třeba město Brno, otevřete obraz a pošlete žádost
          na 3 měsíce.
        </li>
        <li>
          Odhlaste se a přihlaste jako <b>{vlastnik.label}</b>. V „Zápůjčky“ čekají dvě žádosti: od Zbyňka na „Ranní
          jezero“ a od Jana na „Tečky a kruhy“ s nabídkou výměny. Přijměte jednu z nich; na stránce zápůjčky jsou teď vidět
          kontakty obou stran.
        </li>
        <li>
          Na zápůjčce klikněte „Obraz je předaný“ a pak „Obraz je vrácený“. Obraz je zpátky v katalogu a můžete dát
          hodnocení palcem a komentářem; v profilu přibude úspěšná zápůjčka.
        </li>
        <li>
          Přihlaste se jako <b>{provozovatel.label}</b> a v „Administrace“ ukažte přehled uživatelů, obrazů, žádostí a
          zápůjček.
        </li>
        <li>Po ukázce vraťte demo do výchozího stavu tlačítkem „Přegenerovat demo data“ (níže nebo v administraci).</li>
      </ol>

      <h2 className="h2" id="pregenerovat">Přegenerovat demo data</h2>
      {user ? (
        <RegenerateDemoButton from="/o-demu" status={demo} />
      ) : (
        <p className="muted">
          Tlačítko se ukáže po{" "}
          <Link href="/auth/sign-in" className="link">
            přihlášení
          </Link>{" "}
          (stačí kterýkoli demo účet).
        </p>
      )}
    </article>
  );
}
