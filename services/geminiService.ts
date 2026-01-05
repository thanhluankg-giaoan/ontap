
import { GoogleGenAI, Type } from "@google/genai";
import { Quiz } from "../types";

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Phân tích PDF để liệt kê danh sách các bài học/chương
 */
export const listLessonsFromPDF = async (file: File): Promise<string[]> => {
  // Quan trọng: Luôn khởi tạo instance mới để lấy API_KEY mới nhất
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await fileToBase64(file);

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Data,
          },
        },
        {
          text: "Đọc tài liệu PDF này và liệt kê tên tất cả các bài học hoặc các chương chính (heading bài học) có trong mục lục hoặc nội dung. Trả về một mảng JSON các tên bài học ngắn gọn, súc tích.",
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          lessons: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["lessons"]
      }
    }
  });

  try {
    const text = response.text;
    if (!text) return [];
    const data = JSON.parse(text);
    return data.lessons || [];
  } catch (e) {
    console.error("Lỗi parse bài học:", e);
    return [];
  }
};

/**
 * Tạo quiz dựa trên bài học cụ thể được chọn
 */
export const generateQuizFromLesson = async (file: File, lessonTitle: string, count: number): Promise<Quiz> => {
  // Quan trọng: Luôn khởi tạo instance mới để lấy API_KEY mới nhất
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await fileToBase64(file);

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Data,
          },
        },
        {
          text: `Dựa trên nội dung tài liệu PDF, hãy tập trung vào bài học có tên: "${lessonTitle}". 
          Hãy tạo ra ${count} câu hỏi trắc nghiệm (mỗi câu 4 phương án) bám sát kiến thức bài này. 
          Trả về kết quả dưới dạng JSON có cấu trúc Quiz. 
          Lưu ý: "correctIndex" là số từ 0 đến 3 đại diện cho vị trí đáp án đúng trong mảng options. 
          Phần "explanation" giải thích rõ tại sao đáp án đó đúng dựa theo SGK.`,
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  minItems: 4,
                  maxItems: 4
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING }
              },
              required: ["id", "question", "options", "correctIndex", "explanation"]
            }
          }
        },
        required: ["title", "questions"]
      }
    }
  });

  const jsonStr = response.text;
  if (!jsonStr) throw new Error("Không thể nhận được phản hồi từ AI.");
  
  try {
    return JSON.parse(jsonStr) as Quiz;
  } catch (e) {
    console.error("Lỗi parse đề thi:", e);
    throw new Error("Dữ liệu đề thi không đúng định dạng. Vui lòng thử lại.");
  }
};
