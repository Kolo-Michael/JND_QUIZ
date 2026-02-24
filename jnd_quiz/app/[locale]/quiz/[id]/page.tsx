'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/app/lib/supabaseClient';
import { useParams, useRouter } from 'next/navigation';

type Question = {
  id: number;
  question_text: string;
  options: string[];
  correct_answer: string;
};

export default function QuizPage() {
  const params = useParams();
  const router = useRouter();

  const locale = params.locale as string;
  const quizId = Number(params.id);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Fetch quiz and questions
  useEffect(() => {
  const fetchQuiz = async () => {
    try {
      console.log("Fetching quiz ID:", quizId);

      const { data: quiz, error: quizError } = await supabase
        .from('quizzes')
        .select('*')
        .eq('id', quizId)
        .single();

    if (quizError) {
  console.error("Quiz fetch error message:", quizError.message);
  console.error("Quiz fetch error code:", quizError.code);
  console.error("Full error:", JSON.stringify(quizError, null, 2));
  setLoading(false);
  return;
}


      if (!quiz) {
        console.error("Quiz not found");
        setLoading(false);
        return;
      }

      setTimeLeft(quiz.duration_seconds);

      const { data: questionsData, error: questionsError } =
        await supabase
          .from('questions')
          .select('*')
          .eq('quiz_id', quizId);

      if (questionsError) {
        console.error("Questions fetch error:", questionsError);
        setLoading(false);
        return;
      }

      setQuestions(questionsData || []);
      setLoading(false);

    } catch (err) {
      console.error("Unexpected error:", err);
      setLoading(false);
    }
  };

  fetchQuiz();
}, [quizId]);


  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleSelect = (questionId: number, option: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: option
    }));
  };

  const handleSubmit = () => {
    let score = 0;

    questions.forEach((q) => {
      if (answers[q.id] === q.correct_answer) {
        score++;
      }
    });

    alert(
      locale === 'en'
        ? `You scored ${score}/${questions.length}`
        : `Vous avez obtenu ${score}/${questions.length}`
    );

    router.push(`/${locale}`);
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto bg-white min-h-screen text-black">
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">
          {locale === 'en' ? 'Quiz' : 'Quiz'}
        </h1>
        <div className="text-red-600 font-bold">
          ⏳ {timeLeft}s
        </div>
      </div>

      {questions.map((q, index) => (
        <div key={q.id} className="mb-6 border p-4 rounded">
          <p className="font-semibold mb-3">
            {index + 1}. {q.question_text}
          </p>

          {q.options.map((option, i) => (
            <button
              key={i}
              onClick={() => handleSelect(q.id, option)}
              className={`block w-full text-left border p-2 mb-2 rounded ${
                answers[q.id] === option
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      ))}

      <button
        onClick={handleSubmit}
        className="bg-green-600 text-white px-6 py-3 rounded w-full"
      >
        {locale === 'en' ? 'Submit Quiz' : 'Soumettre'}
      </button>
    </div>
  );
}
