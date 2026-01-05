
export interface Question {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  title: string;
  questions: Question[];
}

export type AppState = 'IDLE' | 'LISTING_LESSONS' | 'SELECTING_LESSON' | 'GENERATING' | 'QUIZ' | 'RESULT';

export interface UserAnswer {
  questionId: number;
  selectedIndex: number;
  isCorrect: boolean;
}
