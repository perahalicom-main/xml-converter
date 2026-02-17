
import { ProcessedRow, ProcessingResult } from '../types';

/**
 * Sabit Ölçü Haritası
 * 1 -> 80, 2 -> 100, 3 -> 120, 4 -> 160, 5 -> 200
 */
const EN_MAP = [
  { suffix: 1, targetEn: "80" },
  { suffix: 2, targetEn: "100" },
  { suffix: 3, targetEn: "120" },
  { suffix: 4, targetEn: "160" },
  { suffix: 5, targetEn: "200" }
];

const getDirectChildText = (parent: Element, tagName: string): string => {
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (child.tagName.toLowerCase() === tagName.toLowerCase()) {
      return child.textContent?.trim() || "";
    }
  }
  return "";
};

const getDirectChildElement = (parent: Element, tagName: string): Element | null => {
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (child.tagName.toLowerCase() === tagName.toLowerCase()) {
      return child;
    }
  }
  return null;
};

export const processXmlUrl = async (url: string): Promise<ProcessingResult> => {
  try {
    const cleanUrl = url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
    const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(cleanUrl)}`;
    
    const response = await fetch(proxyUrl);
    if (!response.ok) throw new Error(`Sunucu yanıtı hatası: ${response.status}`);
    const xmlText = await response.text();
    return parseXmlString(xmlText);
  } catch (err: any) {
    throw new Error(err.message || "XML alınırken bir hata oluştu.");
  }
};

export const parseXmlString = (xmlText: string): ProcessingResult => {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, "text/xml");
  
  if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
    throw new Error("XML formatı geçersiz.");
  }

  const root = xmlDoc.documentElement;
  const allRows: ProcessedRow[] = [];
  let totalProcessed = 0;

  // Sadece kök dizindeki 'item'ları tara (Nested item koruması)
  const topLevelElements = root.tagName.toLowerCase() === 'item' ? [root] : Array.from(root.children);

  for (const element of topLevelElements) {
    const targetItems = element.tagName.toLowerCase() === 'item' ? [element] : 
                       Array.from(element.children).filter(c => c.tagName.toLowerCase() === 'item');

    for (const item of targetItems) {
      totalProcessed++;
      
      const baseSku = getDirectChildText(item, "defaultSku");
      if (!baseSku || baseSku.length < 2) continue;

      const creaStockNode = getDirectChildElement(item, "creaStock");
      
      // Bu ürünün mevcut 'en' değerlerini ve boylarını topla
      const currentEnGroups: Record<string, number> = {};
      
      if (creaStockNode) {
        const stocks = creaStockNode.getElementsByTagName("stock");
        for (let j = 0; j < stocks.length; j++) {
          const stock = stocks[j];
          let enValStr = getDirectChildText(stock, "en").replace(/[^0-9.]/g, '');
          let boyValStr = getDirectChildText(stock, "boy").replace(/[^0-9.]/g, '');

          const enNum = parseFloat(enValStr);
          const boyNum = parseFloat(boyValStr);

          if (!isNaN(enNum) && !isNaN(boyNum) && enNum > 0) {
            // Aynı en değeri varsa en yüksek boyu al
            if (currentEnGroups[enValStr] === undefined || boyNum > currentEnGroups[enValStr]) {
              currentEnGroups[enValStr] = boyNum;
            }
          }
        }
      }

      // ŞART: Her SKU için her zaman 5 varyant oluştur
      EN_MAP.forEach(mapping => {
        const maxBoy = currentEnGroups[mapping.targetEn];
        const quantity = maxBoy ? Math.round(maxBoy / 100) : 0; // Yoksa 0

        allRows.push({
          SKU: `${baseSku}-${mapping.suffix}`,
          QUANTITY: quantity
        });
      });
    }
  }

  return {
    rows: allRows,
    totalItemsProcessed: totalProcessed,
    errors: []
  };
};
