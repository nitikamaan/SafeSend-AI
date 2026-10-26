/**
 * Unified Analysis Service facade.
 * Reads user demo mode preference and dispatches calls to either apiAnalysisService or mockAnalysisService.
 */

import { apiAnalysisService } from './apiAnalysisService';
import { mockAnalysisService } from './mockAnalysisService';
import { extractEntitiesAndSignals } from './entityExtractor';

export function isDemoMode() {
  const stored = localStorage.getItem('safesend_demo_mode');
  if (stored !== null) {
    return stored === 'true';
  }
  return import.meta.env.VITE_DEMO_MODE === 'true';
}

export function setDemoMode(value) {
  localStorage.setItem('safesend_demo_mode', value ? 'true' : 'false');
}

export const analysisService = {
  get activeService() {
    return isDemoMode() ? mockAnalysisService : apiAnalysisService;
  },

  async getHealth() {
    return this.activeService.getHealth();
  },

  async getStatus() {
    return this.activeService.getStatus();
  },

  async analyzeMessage(params) {
    const rawResult = await this.activeService.analyzeMessage(params);

    // If backend returned empty entities / signals, enrich with client-side detection heuristics
    // for actionable user recommendations without violating backend test invariants
    if ((!rawResult.entities || rawResult.entities.length === 0) &&
        (!rawResult.signals || rawResult.signals.length === 0)) {
      const enrichment = extractEntitiesAndSignals(rawResult.message);
      return {
        ...rawResult,
        enrichedEntities: enrichment.entities,
        enrichedSignals: enrichment.signals,
        suggestedAlternative: rawResult.safer_alternative || enrichment.saferAlternative,
        suggestedReasoning: rawResult.safer_alternative_reasoning || enrichment.saferAlternativeReasoning,
      };
    }

    return {
      ...rawResult,
      enrichedEntities: rawResult.entities || [],
      enrichedSignals: rawResult.signals || [],
      suggestedAlternative: rawResult.safer_alternative,
      suggestedReasoning: rawResult.safer_alternative_reasoning,
    };
  },

  async getHistory(limit) {
    return this.activeService.getHistory(limit);
  },

  async getAnalysisById(id) {
    const item = await this.activeService.getAnalysisById(id);
    if ((!item.entities || item.entities.length === 0) && (!item.signals || item.signals.length === 0)) {
      const enrichment = extractEntitiesAndSignals(item.message);
      return {
        ...item,
        enrichedEntities: enrichment.entities,
        enrichedSignals: enrichment.signals,
        suggestedAlternative: item.safer_alternative || enrichment.saferAlternative,
        suggestedReasoning: item.safer_alternative_reasoning || enrichment.saferAlternativeReasoning,
      };
    }
    return {
      ...item,
      enrichedEntities: item.entities || [],
      enrichedSignals: item.signals || [],
      suggestedAlternative: item.safer_alternative,
      suggestedReasoning: item.safer_alternative_reasoning,
    };
  },

  async getStats() {
    return this.activeService.getStats();
  },

  async ping() {
    return this.activeService.ping();
  }
};
