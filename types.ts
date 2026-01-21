
export interface Phrase {
  id: number;
  english: string;
  reduced: string;
  egyptian: string;
}

export interface PhraseCardProps {
  phrase: Phrase;
  index: number;
  isMarked?: boolean;
  onSetMarker?: (id: number) => void;
  onSpeak?: () => void;
  isSpeaking?: boolean;
  theme?: 'light' | 'dark';
}

export interface DialogueTurn {
  speaker: 'A' | 'B';
  phrase: Phrase;
}

export interface Dialogue {
  id: number;
  title: string;
  titleArabic: string;
  turns: DialogueTurn[];
}

export interface QuizQuestion {
  id: number;
  phrase: Phrase;
  options: string[];
  correctIndex: number;
  userAnswer?: number;
}
