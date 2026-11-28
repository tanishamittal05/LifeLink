/**
 * LifeLink - AI Clinical Assistant Service
 * Connects frontend conversational triage to the Node.js API bridge -> FastAPI AI microservice.
 * Enforces strict safety guardrails:
 * 1. Non-diagnostic first-aid guidance only
 * 2. Zero medication prescription
 * 3. Instant red-flag escalation to Emergency SOS
 * 4. Transparent distinction between live AI service and fallback guidance
 */

import api from './api';

const DEFAULT_DISCLAIMER =
  'LifeLink AI provides first-aid guidance only and does NOT diagnose diseases or prescribe medication. In any acute condition, summon professional emergency medical services immediately.';

export const aiService = {
  /**
   * Triage symptoms via backend AI endpoint (Node.js -> FastAPI -> Node.js)
   * POST /api/v1/ai/triage
   */
  async triageSymptoms(symptoms, duration = null) {
    if (!symptoms || symptoms.trim().length === 0) {
      throw new Error('Symptoms text cannot be empty.');
    }

    const response = await api.post('/ai/triage', {
      symptoms: symptoms.trim(),
      duration: duration || undefined,
    });

    return response.data?.data;
  },

  /**
   * Bed demand forecast via ML microservice
   * GET /api/v1/ai/forecast/beds
   */
  async getBedForecast(hours = 24) {
    const response = await api.get('/ai/forecast/beds', {
      params: { hours },
    });
    return response.data?.data;
  },

  /**
   * Process user input in conversational triage
   */
  async sendMessage(userMessage, conversationHistory = []) {
    const trimmed = (userMessage || '').trim();
    if (!trimmed) {
      throw new Error('Cannot send an empty message.');
    }

    try {
      const triageResult = await this.triageSymptoms(trimmed);

      const isCritical = Boolean(triageResult.requires_immediate_sos);
      const categoryName = triageResult.category_name || 'Medical Emergency';
      const categoryId = triageResult.category_id || 'other';

      let replyText = triageResult.recommended_action;
      if (!replyText) {
        replyText = isCritical
          ? `CRITICAL RED-FLAG WARNING: The symptoms described indicate a potential ${categoryName}. Do not wait. Initiate immediate Emergency SOS or dial 112 / 102 now.`
          : `I have categorized your concern under general non-acute guidance. Please review the first-aid steps below. If symptoms intensify, start Emergency SOS immediately.`;
      }

      return {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text: replyText,
        urgency: isCritical ? 'CRITICAL' : 'STANDARD',
        redFlagDetected: isCritical,
        suggestedCategory: categoryName,
        categoryId: categoryId,
        safeGuidance: triageResult.first_aid_guidance || [
          "Keep the patient resting comfortably and avoid exertion.",
          "Verify airway, breathing, and responsiveness.",
          "If pain intensifies or dizziness occurs, initiate Emergency SOS immediately.",
        ],
        disclaimer: triageResult.disclaimer || DEFAULT_DISCLAIMER,
        triggerSosModal: isCritical,
        serviceSource: triageResult.service_source || 'FASTAPI_AI_SERVICE',
        isSynthetic: Boolean(triageResult.is_synthetic_ai_guidance),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    } catch (err) {
      console.warn('[aiService] Backend triage endpoint unavailable, engaging resilient client guardrail:', err.message);

      // Emergency client-side safety guardrail if backend is unreachable
      const lower = trimmed.toLowerCase();
      const isRedFlag =
        /chest\s*(pain|tightness|pressure)|heart\s*attack|stroke|face\s*droop|speech\s*slur|bleed|accident|breath|suffocat|chok/i.test(
          lower
        );

      return {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text: isRedFlag
          ? `⚠️ URGENT WARNING: Potential life-threatening emergency detected. The AI service is currently operating in offline mode. Please dial 112 / 102 or tap START SOS immediately.`
          : `The LifeLink AI assistant is currently running with offline safety protocols. In any emergency or doubt, summon emergency services immediately.`,
        urgency: isRedFlag ? 'CRITICAL' : 'STANDARD',
        redFlagDetected: isRedFlag,
        suggestedCategory: isRedFlag ? 'Acute Emergency' : 'General Guidance',
        categoryId: isRedFlag ? 'cardiac' : 'other',
        safeGuidance: [
          'Verify that the patient is conscious and breathing.',
          'Do not administer oral food or medication without emergency personnel.',
          'If symptoms worsen, dial 112 or launch Emergency SOS immediately.',
        ],
        disclaimer: DEFAULT_DISCLAIMER,
        triggerSosModal: isRedFlag,
        serviceSource: 'CLIENT_OFFLINE_GUARDRAIL',
        isSynthetic: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }
  },
};

export default aiService;
