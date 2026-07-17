// types.ts

export type InputMode = 'text' | 'file' | 'video';

export type Language = {
  value: string;
  label: string;
  code: string; // ISO 639-1 code for SpeechSynthesis
};

export interface GeneratedContentResult {
  detectedDomain: string;
  explanation: string;
  vocabulary: { term: string; definition: string }[];
  quiz: {
    question: string;
    options: string[];
    answer: string;
  }[];
}

export type TranslationResult = string;

export type Result = GeneratedContentResult | TranslationResult | null;

export type PlaybackState = 'playing' | 'paused' | 'idle';
