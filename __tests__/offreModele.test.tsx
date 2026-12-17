import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const send = vi.fn();
vi.mock("@emailjs/browser", () => ({ default: { send: (...a: unknown[]) => send(...a) } }));

import OffreModele, { MODELE_URL } from "@/components/ui/offreModele";

const trackSpy = vi.fn();

beforeEach(() => {
  send.mockReset();
  trackSpy.mockReset();
  (window as unknown as { umami: unknown }).umami = { track: trackSpy };
});

function remplir() {
  const input = screen.getByLabelText("Votre adresse e-mail");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "test@example.com" } });
}

describe("OffreModele (D1)", () => {
  it("refuse l'envoi sans accord", () => {
    render(<OffreModele page="/p" />);
    remplir();
    expect(screen.getByRole("button", { name: "Recevoir le modèle" })).toBeDisabled();
    expect(send).not.toHaveBeenCalled();
  });

  it("compte le premier clic une seule fois", () => {
    render(<OffreModele page="/p" />);
    remplir();
    fireEvent.focus(screen.getByRole("checkbox"));
    expect(trackSpy.mock.calls.filter((c) => c[0] === "d1-clic")).toHaveLength(1);
  });

  it("envoie l'adresse, compte l'inscription puis le téléchargement", async () => {
    send.mockResolvedValue({ status: 200 });
    render(<OffreModele page="/p" />);
    remplir();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Recevoir le modèle" }));

    const lien = await screen.findByRole("link", { name: /Télécharger le modèle/ });
    expect(send.mock.calls[0][2]).toMatchObject({ email: "test@example.com" });
    expect(trackSpy).toHaveBeenCalledWith("d1-inscription", { page: "/p" });
    expect(lien).toHaveAttribute("href", MODELE_URL);

    fireEvent.click(lien);
    expect(trackSpy).toHaveBeenCalledWith("d1-telechargement", { page: "/p" });
  });

  it("affiche une erreur sans donner le lien si l'envoi échoue", async () => {
    send.mockRejectedValue(new Error("x"));
    render(<OffreModele page="/p" />);
    remplir();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Recevoir le modèle" }));

    await screen.findByRole("alert");
    expect(screen.queryByRole("link", { name: /Télécharger/ })).toBeNull();
    await waitFor(() => expect(trackSpy).toHaveBeenCalledWith("d1-erreur", { page: "/p" }));
  });
});
