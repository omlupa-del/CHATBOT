import React, { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

export function DemoRequestSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"individual" | "empresa" | "distribuidor">("individual");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (name.trim().length < 2) {
      setError("Por favor ingresa tu nombre completo.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), mode, notes: notes.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "No se pudo registrar la solicitud.");
        return;
      }
      setSuccessMsg(data.message || "Solicitud registrada correctamente.");
      setName("");
      setEmail("");
      setNotes("");
    } catch {
      setError("Ocurrió un problema de conexión. Intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contacto"
      className="border-t border-[#1E2E47] bg-[#08101E] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#38BDF8]">Sumate a la red que cuida vidas</p>
            <h2
              className="mt-2 font-display font-semibold tracking-tight text-white"
              style={{
                fontSize: "clamp(1.75rem, 2.8vw, 2.35rem)",
                lineHeight: 1.12,
                textWrap: "balance",
              }}
            >
              Protegé a los que más querés y sostené este sistema
            </h2>
            <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-[#94A3B8]">
              El auxilio urgente siempre es gratuito. Si querés sumar tu escudo personal —con ficha
              médica cifrada 24/7 y llavero físico QR de regalo— podés ingresar directo al sistema o
              escribirnos para familias, empresas y distribuidores.
            </p>
            <a
              href="https://proyectososvortexid.netlify.app"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#38BDF8]/60 bg-[#0891B2]/15 px-5 py-2.5 text-sm font-medium text-[#7DD3FC] transition-colors hover:bg-[#0891B2] hover:text-white"
            >
              Entrar al Sistema de Asistencia
            </a>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#1E2E47] bg-[#0B1424] p-6 sm:p-8 lg:col-span-7"
            noValidate
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="lead-name" className="block text-xs font-medium text-[#E2E8F0]">
                  Nombre completo
                </label>
                <input
                  id="lead-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. María González"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#243652] bg-[#060B14] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lead-email" className="block text-xs font-medium text-[#E2E8F0]">
                  Correo electrónico
                </label>
                <input
                  id="lead-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@ejemplo.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#243652] bg-[#060B14] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5">
              <span className="block text-xs font-medium text-[#E2E8F0]">Modalidad de interés</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#060B14] p-1">
                {(
                  [
                    { id: "individual", label: "Individual" },
                    { id: "empresa", label: "Empresa" },
                    { id: "distribuidor", label: "Distribuidor" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={`cursor-pointer rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      mode === opt.id
                        ? "bg-[#152238] text-white"
                        : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <label htmlFor="lead-notes" className="block text-xs font-medium text-[#E2E8F0]">
                Comentarios opcionales
              </label>
              <textarea
                id="lead-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Cuéntanos cuántas unidades necesitas o qué información te interesa..."
                className="mt-1.5 w-full rounded-lg border border-[#243652] bg-[#060B14] px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="mt-4 text-xs font-medium text-[#FDA4AF]">
                {error}
              </p>
            )}

            {successMsg && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-lg border border-[#06B6D4]/35 bg-[#083344]/50 px-3.5 py-2.5 text-xs font-medium text-[#A5F3FC]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0891B2] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Enviando solicitud...</span>
                </>
              ) : (
                <span>Solicitar información</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
