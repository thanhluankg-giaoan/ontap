
import React from 'react';
import { Quiz, UserAnswer } from '../types';

interface ResultViewProps {
  quiz: Quiz;
  userAnswers: UserAnswer[];
  onRestart: () => void;
}

const ResultView: React.FC<ResultViewProps> = ({ quiz, userAnswers, onRestart }) => {
  const correctCount = userAnswers.filter(a => a.isCorrect).length;
  const score = Math.round((correctCount / quiz.questions.length) * 10);
  
  const getFeedbackMessage = (s: number) => {
    if (s >= 9) return "Xuất sắc! Bạn đã nắm vững nội dung này.";
    if (s >= 7) return "Rất tốt! Bạn hiểu bài khá kỹ.";
    if (s >= 5) return "Tạm ổn, bạn cần ôn tập thêm một chút.";
    return "Hãy đọc kỹ lại tài liệu và thử lại nhé.";
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="bg-white p-10 rounded-3xl shadow-xl text-center border border-slate-100">
        <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 ${score >= 5 ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
          <span className="text-4xl font-black">{score}</span>
        </div>
        <h2 className="text-3xl font-extrabold text-slate-800 mb-2">Kết quả bài làm</h2>
        <p className="text-slate-500 text-lg mb-6">Bạn đã đúng {correctCount}/{quiz.questions.length} câu hỏi.</p>
        <p className="text-indigo-600 font-medium text-xl mb-8 italic">"{getFeedbackMessage(score)}"</p>
        
        <button
          onClick={onRestart}
          className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all hover:shadow-indigo-200 hover:shadow-2xl"
        >
          Làm bài mới
        </button>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold text-slate-800 px-2">Chi tiết đáp án</h3>
        {quiz.questions.map((q, idx) => {
          const answer = userAnswers.find(a => a.questionId === q.id);
          const isCorrect = answer?.isCorrect;

          return (
            <div key={q.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-start gap-4 mb-4">
                <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {idx + 1}
                </span>
                <h4 className="font-bold text-slate-800 pt-1 leading-relaxed">{q.question}</h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ml-12">
                {q.options.map((opt, oIdx) => {
                  let badgeClass = "border-slate-100 text-slate-500 bg-slate-50";
                  if (oIdx === q.correctIndex) badgeClass = "border-green-500 text-green-700 bg-green-50 font-semibold";
                  if (oIdx === answer?.selectedIndex && !isCorrect) badgeClass = "border-red-500 text-red-700 bg-red-50 font-semibold";

                  return (
                    <div key={oIdx} className={`p-3 rounded-lg border-2 text-sm ${badgeClass}`}>
                      <span className="mr-2 opacity-50">{String.fromCharCode(65 + oIdx)}.</span>
                      {opt}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 ml-12 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                <p className="text-sm text-indigo-900 leading-relaxed">
                  <strong className="text-indigo-700 block mb-1">💡 Giải thích:</strong>
                  {q.explanation}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ResultView;
