
import React, { useState, useEffect } from 'react';
import { Quiz, UserAnswer } from '../types';

interface QuizPlayerProps {
  quiz: Quiz;
  onFinish: (answers: UserAnswer[]) => void;
}

const QuizPlayer: React.FC<QuizPlayerProps> = ({ quiz, onFinish }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const currentQuestion = quiz.questions[currentIndex];

  // Reset feedback when moving to next question
  useEffect(() => {
    setShowFeedback(false);
    setSelectedOption(null);
  }, [currentIndex]);

  const handleCheckAnswer = () => {
    if (selectedOption === null) return;
    setShowFeedback(true);
  };

  const handleNext = () => {
    if (selectedOption === null) return;

    const newAnswer: UserAnswer = {
      questionId: currentQuestion.id,
      selectedIndex: selectedOption,
      isCorrect: selectedOption === currentQuestion.correctIndex
    };

    const updatedAnswers = [...userAnswers, newAnswer];
    setUserAnswers(updatedAnswers);

    if (currentIndex < quiz.questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onFinish(updatedAnswers);
    }
  };

  const progress = ((currentIndex + 1) / quiz.questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-indigo-600 h-2 w-full">
        <div 
          className="bg-indigo-300 h-full transition-all duration-300" 
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <span className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">
            Câu hỏi {currentIndex + 1} / {quiz.questions.length}
          </span>
          <span className="text-sm text-slate-400 font-medium truncate max-w-[200px]">
            {quiz.title}
          </span>
        </div>

        <h2 className="text-xl font-bold text-slate-800 mb-8 leading-relaxed">
          {currentQuestion.question}
        </h2>

        <div className="space-y-3 mb-8">
          {currentQuestion.options.map((option, index) => {
            let containerClass = "border-slate-100 hover:border-indigo-200 hover:bg-slate-50";
            let circleClass = "bg-white text-slate-500 border-slate-200";

            if (selectedOption === index) {
              containerClass = "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100";
              circleClass = "bg-indigo-500 text-white border-indigo-500";
            }

            // Styles after checking answer
            if (showFeedback) {
              if (index === currentQuestion.correctIndex) {
                containerClass = "border-green-500 bg-green-50 ring-2 ring-green-100";
                circleClass = "bg-green-500 text-white border-green-500";
              } else if (selectedOption === index && index !== currentQuestion.correctIndex) {
                containerClass = "border-red-500 bg-red-50 ring-2 ring-red-100";
                circleClass = "bg-red-500 text-white border-red-500";
              } else {
                containerClass = "border-slate-100 opacity-50 grayscale-[0.5]";
              }
            }

            return (
              <button
                key={index}
                disabled={showFeedback}
                onClick={() => setSelectedOption(index)}
                className={`w-full p-4 text-left rounded-xl border-2 transition-all duration-200 flex items-center group ${containerClass}`}
              >
                <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center mr-4 text-sm font-bold border transition-colors ${circleClass}`}>
                  {showFeedback && index === currentQuestion.correctIndex ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : showFeedback && selectedOption === index && index !== currentQuestion.correctIndex ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    String.fromCharCode(65 + index)
                  )}
                </div>
                <span className={`text-lg leading-snug ${selectedOption === index ? 'font-semibold' : 'text-slate-700'}`}>
                  {option}
                </span>
              </button>
            );
          })}
        </div>

        {showFeedback && (
          <div className="mb-8 p-5 bg-indigo-50 rounded-2xl border border-indigo-100 animate-in slide-in-from-top-2 duration-300">
            <h4 className="flex items-center text-indigo-800 font-bold mb-2">
              <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Giải thích từ AI
            </h4>
            <p className="text-indigo-900 leading-relaxed text-sm md:text-base">
              {currentQuestion.explanation}
            </p>
          </div>
        )}

        <div className="flex gap-4">
          {!showFeedback ? (
            <button
              onClick={handleCheckAnswer}
              disabled={selectedOption === null}
              className={`w-full py-4 rounded-xl font-black text-white shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${
                selectedOption === null ? 'bg-slate-300 cursor-not-allowed shadow-none' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200'
              }`}
            >
              Kiểm tra đáp án
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="w-full py-4 rounded-xl font-black text-white bg-slate-800 hover:bg-slate-900 shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {currentIndex === quiz.questions.length - 1 ? 'Xem kết quả cuối cùng' : 'Tiếp tục câu tiếp theo'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizPlayer;
