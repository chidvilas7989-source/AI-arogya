import { GoogleGenerativeAI } from '@google/generative-ai';
import { Centre, StockItem, Recommendation, saveRecommendations } from './firestoreService';

const getGeminiApiKey = () => {
  return import.meta.env.VITE_GEMINI_API_KEY || '';
};

// Check if Gemini is configured
export const isGeminiConfigured = () => {
  return getGeminiApiKey().length > 0;
};

// Runs predictive forecasting using live Gemini or client-side statistical engine
export const generateRedistributionRecommendations = async (
  centres: Centre[],
  allStock: Record<string, StockItem[]>
): Promise<Recommendation[]> => {
  
  if (isGeminiConfigured()) {
    try {
      const genAI = new GoogleGenerativeAI(getGeminiApiKey());
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' }
      });

      // Prepare context prompt containing centers, stock levels and thresholds
      let promptPayload = `Context: You are the core resource optimization module of the AI Arogya framework.
Data Payload:
- Centres in District: ${JSON.stringify(centres.map(c => ({ id: c.id, name: c.name, type: c.type })))}
- Current Inventory Matrix per Centre:
`;

      Object.entries(allStock).forEach(([centreId, items]) => {
        const centreName = centres.find(c => c.id === centreId)?.name || centreId;
        promptPayload += `\n* Centre: ${centreName} (${centreId})\n`;
        items.forEach(item => {
          promptPayload += `  - ${item.name} (${item.id}): Qty: ${item.quantity}, Reorder Level: ${item.reorderLevel}, Unit: ${item.unit}\n`;
        });
      });

      promptPayload += `
Task:
Identify any health center hitting a stockout/critical inventory runout condition (where quantity < reorderLevel).
Generate an allocation recommendation to transfer stock from a nearby center that has surplus stock (quantity > reorderLevel).
Your response must conform strictly to JSON output matching the following schema:
{
  "recommendations": [
    {
      "fromCentreId": "string (source centre ID)",
      "toCentreId": "string (target centre ID)",
      "itemId": "string (item ID)",
      "suggestedQty": number (suggested transfer quantity),
      "rationale": "string (short explanation detailing days of buffer left at sender and critical depletion rate at receiver)"
    }
  ]
}
`;

      const result = await model.generateContent(promptPayload);
      const text = result.response.text();
      const parsed = JSON.parse(text);
      
      if (parsed && Array.isArray(parsed.recommendations)) {
        // Map generated objects to standard database structures
        const mapped: Omit<Recommendation, 'id'>[] = parsed.recommendations.map((rec: any) => {
          const fromCentre = centres.find(c => c.id === rec.fromCentreId);
          const toCentre = centres.find(c => c.id === rec.toCentreId);
          const item = allStock[rec.fromCentreId]?.find(i => i.id === rec.itemId);
          
          return {
            districtId: 'district-chittoor',
            itemId: rec.itemId,
            itemName: item?.name || rec.itemId,
            fromCentreId: rec.fromCentreId,
            fromCentreName: fromCentre?.name || rec.fromCentreId,
            toCentreId: rec.toCentreId,
            toCentreName: toCentre?.name || rec.toCentreId,
            suggestedQty: Number(rec.suggestedQty) || 100,
            rationale: rec.rationale || 'Suggested by AI optimization.',
            status: 'pending' as const
          };
        });

        if (mapped.length > 0) {
          await saveRecommendations(mapped);
        }
        
        // Return dummy IDs just for immediate display return
        return mapped.map((m, idx) => ({ id: `gemini-${Date.now()}-${idx}`, ...m }));
      }
    } catch (error) {
      console.error('Gemini API query failed, falling back to local forecasting engine.', error);
    }
  }

  // Local Statistical Engine (Rule-based rebalancing)
  console.log('AI Arogya: Executing client-side forecasting heuristics.');
  await new Promise(resolve => setTimeout(resolve, 800)); // Simulate networking lag

  const recommendations: Omit<Recommendation, 'id'>[] = [];

  // Get unique medicine item IDs from all stock
  const allItemNames = new Set<string>();
  Object.values(allStock).forEach(items => {
    items.forEach(i => allItemNames.add(i.name));
  });

  allItemNames.forEach(itemName => {
    // Find centers in deficit (quantity < reorderLevel) and surplus (quantity > reorderLevel)
    const deficits: { centre: Centre; item: StockItem }[] = [];
    const surpluses: { centre: Centre; item: StockItem; surplus: number }[] = [];

    centres.forEach(c => {
      const stock = allStock[c.id] || [];
      const item = stock.find(i => i.name === itemName);
      if (item) {
        if (item.quantity < item.reorderLevel) {
          deficits.push({ centre: c, item });
        } else {
          const surplusVal = item.quantity - item.reorderLevel;
          if (surplusVal > 0) {
            surpluses.push({ centre: c, item, surplus: surplusVal });
          }
        }
      }
    });

    // Match deficits with surpluses
    deficits.forEach(def => {
      if (surpluses.length > 0) {
        // Sort surpluses descending
        surpluses.sort((a, b) => b.surplus - a.surplus);
        const bestSource = surpluses[0];

        const deficitQty = def.item.reorderLevel - def.item.quantity;
        const targetTransfer = Math.min(Math.round(bestSource.surplus * 0.4), deficitQty + Math.round(def.item.reorderLevel * 0.5));
        
        if (targetTransfer > 0 && bestSource.surplus > targetTransfer) {
          bestSource.surplus -= targetTransfer;

          recommendations.push({
            districtId: def.centre.districtId,
            itemId: def.item.id,
            itemName: def.item.name,
            fromCentreId: bestSource.centre.id,
            fromCentreName: bestSource.centre.name,
            toCentreId: def.centre.id,
            toCentreName: def.centre.name,
            suggestedQty: targetTransfer,
            rationale: `Deficit at ${def.centre.name} (Current: ${def.item.quantity}, Reorder Level: ${def.item.reorderLevel}) is resolved by re-allocating surplus from ${bestSource.centre.name} (surplus: ${bestSource.item.quantity - bestSource.item.reorderLevel} units).`,
            status: 'pending'
          });
        }
      }
    });
  });

  if (recommendations.length > 0) {
    await saveRecommendations(recommendations);
  }

  return recommendations.map((m, idx) => ({ id: `local-${Date.now()}-${idx}`, ...m }));
};
