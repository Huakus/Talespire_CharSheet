import type { CampaignLoreReader } from "../application/ports/campaign-lore-reader";
import { answerFromCampaign, MAX_CAMPAIGN_TURNS, type CampaignTurn } from "./chatgpt-campaign";

export function mountCampaignQuestion(
  section: HTMLElement, transport: (turn: CampaignTurn, signal: AbortSignal) => Promise<unknown>,
  setOtherActionsBusy: (busy: boolean) => void,
) {
  const panel = document.createElement("div");
  panel.className = "chatgpt-campaign";
  panel.hidden = true;
  panel.innerHTML = '<form autocomplete="off"><label>Preguntale a la crónica<textarea rows="2" maxlength="600" required></textarea></label><p>Se envían a ChatGPT la pregunta, el índice de esta campaña y los pasajes que haga falta consultar. No se modifican datos de la campaña.</p><button type="submit" disabled>Preguntar a ChatGPT</button> <button type="button" data-cancel hidden>Cancelar</button></form><p data-campaign-status role="status"></p><output hidden></output><div data-campaign-sources></div>';
  section.append(panel);
  const form = panel.querySelector("form")!;
  const input = panel.querySelector("textarea")!;
  const ask = panel.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const cancel = panel.querySelector<HTMLButtonElement>("[data-cancel]")!;
  const notice = panel.querySelector<HTMLElement>("[data-campaign-status]")!;
  const answer = panel.querySelector("output")!;
  const citations = panel.querySelector<HTMLElement>("[data-campaign-sources]")!;
  let reader: CampaignLoreReader | null = null;
  let active: AbortController | undefined;
  let connected = false, supported = false, ready = false, blocked = false;
  function update() {
    panel.hidden = !reader || !connected;
    ask.disabled = !reader || !ready || !supported || blocked || !!active;
    cancel.hidden = !active;
    input.disabled = !!active;
  }
  function reset() {
    active?.abort(); active = undefined;
    setOtherActionsBusy(false);
    notice.textContent = answer.textContent = "";
    answer.hidden = true;
    citations.replaceChildren();
    update();
  }
  cancel.addEventListener("click", () => { reset(); notice.textContent = "Consulta cancelada."; });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!reader || ask.disabled || !input.value.trim()) return;
    reset();
    const ctrl = new AbortController();
    active = ctrl; setOtherActionsBusy(true); update();
    notice.textContent = "Cargando el índice de la campaña…";
    try {
      const response = await answerFromCampaign(reader, input.value, turn => transport(turn, ctrl.signal), {
        signal: ctrl.signal, onRound: round => { notice.textContent = "Consultando la crónica · vuelta " + round + " de " + MAX_CAMPAIGN_TURNS; },
      });
      if (active !== ctrl) return;
      notice.textContent = "Consulta terminada · " + response.rounds + (response.rounds === 1 ? " vuelta" : " vueltas");
      answer.textContent = response.text;
      answer.hidden = false;
      for (const source of response.sources) {
        const detail = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = source.chapterNumber === null ? source.title : "Capítulo " + source.chapterNumber + " · " + source.title;
        const text = document.createElement("blockquote");
        text.textContent = source.text;
        detail.append(summary, text); citations.append(detail);
      }
    } catch (error) {
      if (active === ctrl) notice.textContent = error instanceof Error ? error.message : "No se pudo completar la consulta.";
    } finally {
      if (active === ctrl) { active = undefined; setOtherActionsBusy(false); update(); }
    }
  });
  return {
    element: panel,
    setBlocked(value:boolean) {blocked=value; update();},
    setReader(next: CampaignLoreReader | null) { if (reader !== next) { reader = next; reset(); } },
    setConnection(state: { connected: boolean; ready: boolean; supported: boolean }) {
      ({ connected, ready, supported } = state);
      if (!connected) reset();
      else if (!supported) notice.textContent = "Reiniciá el auxiliar con la versión nueva para consultar la crónica.";
      else if (!active && notice.textContent?.startsWith("Reiniciá el auxiliar")) notice.textContent = "";
      update();
    },
  };
}
