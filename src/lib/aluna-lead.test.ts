import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const LEAD = { name: "Ana Prueba", phone: "3001234567", email: "ana@example.com", interes: "vivir", attribution: {} };
const json = (status: number, data: unknown) => new Response(JSON.stringify(data), { status });

describe("registro del lead de ALUNA en el CRM", () => {
  const fetchMock = vi.fn();
  const sent = () =>
    fetchMock.mock.calls
      .filter(([u]) => String(u).includes("/cotizador/upsert-contact"))
      .map(([, init]) => JSON.parse(init.body));

  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GHL_SERVICE_API_KEY", "prueba");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    vi.stubEnv("META_CAPI_ACCESS_TOKEN", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("guarda a la primera cuando no hay conflicto", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { contact_id: "c1" }));
    const { upsertAlunaLead } = await import("./aluna-lead");
    expect(await upsertAlunaLead(LEAD)).toEqual({ contactId: "c1", correoEnOtroContacto: false });
    expect(sent()).toHaveLength(1);
  });

  it.each([
    ["responde con error", () => json(400, { error: "duplicated" })],
    ["responde sin contacto", () => json(200, { contact_id: null })],
  ])("si el CRM %s, reintenta solo con el celular", async (_, rechazo) => {
    fetchMock.mockResolvedValueOnce(rechazo()).mockResolvedValueOnce(json(200, { contact_id: "c2" }));
    const { upsertAlunaLead } = await import("./aluna-lead");
    expect(await upsertAlunaLead(LEAD)).toEqual({ contactId: "c2", correoEnOtroContacto: true });
    expect(sent().map((b) => b.email)).toEqual(["ana@example.com", null]);
  });

  it("lleva el lote, el formulario de origen y la campaña como etiquetas", async () => {
    const { buildLeadTags } = await import("./aluna-lead");
    const tags = buildLeadTags("vivir", { utm_campaign: "Enero 2027", utm_content: "V1" }, { lote: "14", origen: "popup" });
    expect(tags).toEqual(expect.arrayContaining(["lote-14", "origen-popup", "campana-enero-2027", "anuncio-v1"]));
  });

  it("no responde que quedó listo si nadie se enteró del lead", async () => {
    fetchMock.mockImplementation(async () => json(500, {}));
    const { POST } = await import("@/app/api/aluna/lead/route");
    const res = await POST(new Request("http://x/api/aluna/lead", { method: "POST", body: JSON.stringify(LEAD) }));
    expect(res.status).toBe(502);
  });
});
