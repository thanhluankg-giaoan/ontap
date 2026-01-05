
import React, { useState, useEffect } from 'react';
import { listLessonsFromPDF, generateQuizFromLesson } from './services/geminiService';
import { AppState, Quiz, UserAnswer } from './types';
import QuizPlayer from './components/QuizPlayer';
import ResultView from './components/ResultView';

// Mở rộng interface Window để TypeScript nhận diện aistudio helpers
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    // FIX: Match platform's optionality to avoid "identical modifiers" error
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>('IDLE');
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [numQuestions, setNumQuestions] = useState(10);
  const [file, setFile] = useState<File | null>(null);
  const [lessons, setLessons] = useState<string[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<string>("");
  const [hasKey, setHasKey] = useState<boolean>(false);

  // Kiểm tra trạng thái API Key khi khởi tạo
  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const isSelected = await window.aistudio.hasSelectedApiKey();
        setHasKey(isSelected);
      }
    };
    checkKey();
  }, []);

  const handleManageKey = async () => {
    if (window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
        // Cần giả định thành công ngay sau khi mở dialog để tránh race condition
        setHasKey(true);
        setError(null);
      } catch (err) {
        console.error("Lỗi khi mở trình chọn Key:", err);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
      setLessons([]);
      setSelectedLesson("");
    }
  };

  const ensureApiKey = async (): Promise<boolean> => {
    if (window.aistudio) {
      const isSelected = await window.aistudio.hasSelectedApiKey();
      if (!isSelected) {
        await window.aistudio.openSelectKey();
        // Theo quy định, giả định thành công và tiếp tục ngay lập tức
        setHasKey(true);
        return true;
      }
      return true;
    }
    return true;
  };

  const handleScanLessons = async () => {
    if (!file) return;
    
    const keyReady = await ensureApiKey();
    if (!keyReady) return;

    setState('LISTING_LESSONS');
    setError(null);
    try {
      const foundLessons = await listLessonsFromPDF(file);
      if (foundLessons.length === 0) {
        throw new Error("Không tìm thấy danh sách bài học cụ thể. Hãy thử file PDF khác rõ nét hơn.");
      }
      setLessons(foundLessons);
      setState('SELECTING_LESSON');
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found") || err.message?.includes("API key not found")) {
        setError("Dự án (Project) hoặc API Key không hợp lệ. Vui lòng nhấn 'Đổi API Key' và chọn một Dự án Google Cloud đã kích hoạt thanh toán.");
        setHasKey(false);
      } else {
        setError(err.message || "Lỗi kết nối với AI. Vui lòng kiểm tra lại file và API Key.");
      }
      setState('IDLE');
    }
  };

  const handleStartQuiz = async () => {
    if (!file || !selectedLesson) return;
    
    const keyReady = await ensureApiKey();
    if (!keyReady) return;

    setState('GENERATING');
    setError(null);

    try {
      const generatedQuiz = await generateQuizFromLesson(file, selectedLesson, numQuestions);
      setQuiz(generatedQuiz);
      setState('QUIZ');
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        setError("Không thể truy cập Dự án. Vui lòng thiết lập lại API Key từ một Dự án hợp lệ.");
        setHasKey(false);
      } else {
        setError(err.message || "Đã có lỗi xảy ra khi tạo đề thi. Hãy thử lại sau ít giây.");
      }
      setState('SELECTING_LESSON');
    }
  };

  const finishQuiz = (answers: UserAnswer[]) => {
    setUserAnswers(answers);
    setState('RESULT');
  };

  const resetApp = () => {
    setState('IDLE');
    setQuiz(null);
    setFile(null);
    setLessons([]);
    setSelectedLesson("");
    setUserAnswers([]);
    setError(null);
  };

  return (
    <div className="min-h-screen pb-12 bg-sky-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-sky-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={resetApp}>
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200 transform transition-transform hover:scale-105">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-sky-600">
              TRẮC NGHIỆM AI
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={handleManageKey}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all transform active:scale-95 ${
                hasKey 
                ? 'bg-sky-100 text-sky-700 hover:bg-sky-200 border border-sky-200' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md animate-pulse'
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              {hasKey ? 'Đổi Dự án & Key' : 'Cấu hình API Key'}
            </button>
            <div className="hidden lg:flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest border-l border-slate-200 pl-4">
              <span className={`w-2 h-2 rounded-full ${hasKey ? 'bg-green-500' : 'bg-slate-300'}`}></span>
              {hasKey ? 'Connected' : 'No Project'}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 pt-12">
        {state === 'IDLE' && (
          <div className="max-w-xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-black text-slate-900 leading-tight">Hệ thống lại kiến thức bài học</h2>
              <p className="text-slate-500 text-lg leading-relaxed">AI sẽ đọc SGK, liệt kê bài học và tạo câu hỏi trắc nghiệm kiểm tra kiến thức cho bạn.</p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-xl border border-sky-100 space-y-8">
              {!hasKey && (
                <div className="p-5 bg-amber-50 border border-amber-100 rounded-2xl flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-amber-800 font-bold">
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Lưu ý về Dự án (Project)
                  </div>
                  <p className="text-amber-700 text-sm leading-relaxed">
                    Bạn cần chọn một <strong>API Key từ Dự án Google Cloud (GCP)</strong> đã kích hoạt thanh toán để sử dụng model Pro. 
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline font-bold ml-1 hover:text-amber-900 transition-colors">Xem hướng dẫn tại đây</a>.
                  </p>
                  <button onClick={handleManageKey} className="text-amber-900 font-bold text-sm bg-white border border-amber-200 py-2 rounded-lg hover:bg-amber-100 transition-colors shadow-sm">
                    Cấu hình ngay
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wider text-center">Bước 1: Tải tài liệu SGK (PDF)</label>
                <div className={`relative group border-2 border-dashed rounded-2xl p-10 transition-all ${file ? 'border-indigo-500 bg-indigo-50 shadow-inner' : 'border-sky-200 hover:border-indigo-400 bg-sky-50'}`}>
                  <input 
                    type="file" 
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  <div className="text-center">
                    {file ? (
                      <div className="space-y-3">
                        <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg transform transition-transform group-hover:scale-110">
                          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <p className="text-indigo-900 font-bold text-lg truncate max-w-[250px] mx-auto">{file.name}</p>
                        <p className="text-indigo-600 text-sm font-medium">Sẵn sàng phân tích bài học</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm group-hover:scale-110 transition-transform">
                          <svg className="w-8 h-8 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                        </div>
                        <p className="text-slate-600 font-bold">Thả file PDF vào đây hoặc nhấn để chọn</p>
                        <p className="text-slate-400 text-sm">Chấp nhận sách giáo khoa, tài liệu bài giảng...</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-1">
                  <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-red-700 text-sm font-medium leading-relaxed">{error}</p>
                </div>
              )}

              <button
                disabled={!file}
                onClick={handleScanLessons}
                className={`w-full py-5 rounded-2xl font-black text-xl text-white shadow-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] ${
                  file ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-slate-300 cursor-not-allowed shadow-none'
                }`}
              >
                Tiếp tục: Tìm bài học
              </button>
            </div>
          </div>
        )}

        {state === 'SELECTING_LESSON' && (
          <div className="max-w-2xl mx-auto space-y-8 animate-in slide-in-from-right-8 duration-500">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-black text-slate-900">Chọn nội dung muốn ôn tập</h2>
              <p className="text-slate-500">Tìm thấy {lessons.length} bài học/chương trong tài liệu.</p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-xl border border-sky-100 space-y-8">
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wider">Danh sách bài học</label>
                <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {lessons.map((lesson, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedLesson(lesson)}
                      className={`p-5 text-left rounded-2xl border-2 transition-all group relative overflow-hidden ${
                        selectedLesson === lesson 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold shadow-md' 
                        : 'border-slate-100 hover:border-sky-300 text-slate-600 hover:bg-sky-50'
                      }`}
                    >
                      <div className="flex justify-between items-center relative z-10">
                        <span className="flex-1 pr-4">{lesson}</span>
                        {selectedLesson === lesson && (
                          <svg className="w-5 h-5 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">Độ dài đề thi</label>
                  <span className="text-indigo-600 font-black text-xl">{numQuestions} câu hỏi</span>
                </div>
                <input 
                  type="range" 
                  min="5" 
                  max="20" 
                  step="5"
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(parseInt(e.target.value))}
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setState('IDLE')}
                  className="flex-1 py-4 rounded-2xl font-bold text-slate-500 border-2 border-slate-100 hover:bg-slate-50 transition-all active:scale-95"
                >
                  Quay lại
                </button>
                <button
                  disabled={!selectedLesson}
                  onClick={handleStartQuiz}
                  className={`flex-[2] py-4 rounded-2xl font-black text-white shadow-lg transition-all transform hover:scale-[1.02] active:scale-95 ${
                    selectedLesson ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-slate-300 cursor-not-allowed'
                  }`}
                >
                  Bắt đầu tạo câu hỏi
                </button>
              </div>
            </div>
          </div>
        )}

        {(state === 'LISTING_LESSONS' || state === 'GENERATING') && (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-8 animate-in zoom-in duration-500">
            <div className="relative">
              <div className="w-24 h-24 border-8 border-sky-100 border-t-indigo-600 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-8 h-8 text-indigo-600 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-slate-800">
                {state === 'LISTING_LESSONS' ? 'Đang đọc mục lục sách...' : 'Đang biên soạn câu hỏi từ nội dung bài...'}
              </h2>
              <p className="text-slate-500 max-w-xs mx-auto">Gemini AI đang phân tích dữ liệu chuyên sâu để tạo ra các câu hỏi chính xác nhất.</p>
            </div>
          </div>
        )}

        {state === 'QUIZ' && quiz && (
          <QuizPlayer quiz={quiz} onFinish={finishQuiz} />
        )}

        {state === 'RESULT' && quiz && (
          <div className="animate-in fade-in duration-700">
            <ResultView quiz={quiz} userAnswers={userAnswers} onRestart={resetApp} />
          </div>
        )}
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
          border: 2px solid #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}} />
    </div>
  );
};

export default App;
