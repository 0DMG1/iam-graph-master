import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["https://*.lightning.force.com/*"],
  all_frames: true
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "requestFlowData") {
    const pageTitle = document.querySelector(".builder-header-title")?.textContent 
                   || document.title.split("|")[0] || "Active Flow";

    // ESCÁNER DE VALORES: Buscamos IDs en todos los inputs y textos del panel derecho 
    const allInputs = Array.from(document.querySelectorAll('input, textarea, .slds-form-element__static, .input'));
    const panelContent = allInputs.map(i => (i as any).value || i.textContent || "").join(" ");
    
    // Verificamos si hay un ID de Salesforce (001, 003, 005, 00Q) en el panel 
    const hasHardcodedIdOnPage = /00[135Q][a-zA-Z0-9]{12,15}/.test(panelContent);

    const nodeLabels = Array.from(document.querySelectorAll(".text-element-label"));
    let elementTags = "";
    const seenLabels = new Set<string>();

    nodeLabels.forEach(el => {
      const fullText = el.textContent?.trim() || "";
      const lowerText = fullText.toLowerCase();

      if (!fullText || seenLabels.has(fullText) || 
          lowerText === "screen flow" || lowerText === "start" || lowerText === "end") return;
      
      seenLabels.add(fullText);

      // DETECCIÓN DE SELECCIÓN: Identificamos qué nodo tienes abierto [cite: 2026-02-14]
      const parentNode = el.closest('.is-selected, [aria-selected="true"], .node-container');
      const isSelected = !!parentNode;

      // Si el nodo está seleccionado y detectamos un ID en el panel, le pasamos la marca [cite: 2026-02-14]
      const auditAttr = (isSelected && hasHardcodedIdOnPage) ? ' hardcoded="true"' : '';

      let tag = "element";
      if (lowerText.includes("get") || lowerText.includes("obtener")) tag = "recordLookups";
      else if (lowerText.includes("loop") || lowerText.includes("bucle")) tag = "loops";
      else if (lowerText.includes("subflow")) tag = "subflows";
      else if (lowerText.includes("create") || lowerText.includes("crear")) tag = "recordCreate";
      else if (lowerText.includes("update") || lowerText.includes("actualizar")) tag = "recordUpdate";
      else if (lowerText.includes("action") || lowerText.includes("apex")) tag = "actionCalls";

      elementTags += `<${tag} label="${fullText}"${auditAttr}/>\n`;
    });

    const content = `<Flow>\n<label>${pageTitle.trim()}</label>\n${elementTags}</Flow>`;
    sendResponse({ type: "FLOW", name: pageTitle.trim(), content });
  }
  return true;
});