"use client";

import { useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";

// Test D1 (17/12/2026) : un modèle gratuit contre une adresse e-mail.
// Mesure : événements Umami d1-offre-vue, d1-clic, d1-inscription, d1-telechargement, d1-erreur.

export const MODELE_URL = "/modeles/feuille-heures-centiemes.xlsx";

type Umami = { track: (event: string, data?: Record<string, string>) => void };

export function track(event: string, page: string) {
  const umami = (window as unknown as { umami?: Umami }).umami;
  umami?.track(event, { page });
}

export default function OffreModele({ page }: { page: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const boxRef = useRef<HTMLElement | null>(null);
  const clicked = useRef(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          track("d1-offre-vue", page);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [page]);

  const onFocus = () => {
    if (clicked.current) return;
    clicked.current = true;
    track("d1-clic", page);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!consent || status === "sending") return;
    setStatus("sending");
    try {
      await emailjs.send(
        process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || "",
        process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || "",
        {
          name: "Inscription modèle feuille d'heures (D1)",
          email,
          message: `Inscription au modèle de feuille d'heures en centièmes depuis ${page}. Accord donné pour recevoir les mises à jour et nouveautés.`,
        },
        { publicKey: process.env.NEXT_PUBLIC_EMAILJS_USER_ID || "" },
      );
      setStatus("done");
      track("d1-inscription", page);
    } catch {
      setStatus("error");
      track("d1-erreur", page);
    }
  };

  return (
    <section
      ref={boxRef}
      aria-labelledby="offre-modele-titre"
      className="my-10 rounded-lg border border-blue-200 bg-blue-50 p-6"
    >
      <h2 id="offre-modele-titre" className="mb-2 text-xl font-bold text-blue-900 md:text-2xl">
        Modèle gratuit : feuille d&apos;heures mensuelle en centièmes
      </h2>
      <p className="mb-4 text-blue-900">
        Un fichier Excel et LibreOffice prêt à remplir : vous saisissez vos heures en hh:mm, les
        durées et le total du mois se calculent en heures et en centièmes, pauses et travail de
        nuit compris. Avec une table de conversion des minutes en centièmes.
      </p>

      {status === "done" ? (
        <p className="rounded bg-white p-4" role="status">
          Merci, c&apos;est noté.{" "}
          <a
            href={MODELE_URL}
            download
            onClick={() => track("d1-telechargement", page)}
            className="font-semibold text-blue-700 underline hover:text-blue-900"
          >
            Télécharger le modèle (.xlsx)
          </a>
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="offre-modele-email" className="sr-only">
              Votre adresse e-mail
            </label>
            <input
              id="offre-modele-email"
              type="email"
              required
              autoComplete="email"
              placeholder="votre@email.fr"
              value={email}
              onFocus={onFocus}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full flex-1 rounded border border-gray-300 bg-white p-2"
            />
            <button
              type="submit"
              disabled={!consent || status === "sending"}
              className="rounded bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "sending" ? "Envoi…" : "Recevoir le modèle"}
            </button>
          </div>
          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={consent}
              onFocus={onFocus}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1"
            />
            <span>
              J&apos;accepte que Calcul Heures Pro utilise mon adresse pour m&apos;envoyer les mises
              à jour du modèle et ses nouveaux outils (un message par mois au plus).
            </span>
          </label>
          {status === "error" && (
            <p className="text-sm text-red-700" role="alert">
              L&apos;envoi n&apos;a pas fonctionné. Réessayez dans un instant.
            </p>
          )}
          <p className="text-xs text-gray-600">
            Votre adresse n&apos;est ni vendue ni partagée. Désinscription ou suppression à tout
            moment par simple demande via la page{" "}
            <a href="/contact" className="underline">
              contact
            </a>
            .
          </p>
        </form>
      )}
    </section>
  );
}
