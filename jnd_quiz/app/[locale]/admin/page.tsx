'use client';

import { useState } from 'react';
import { supabase } from '@/app/lib/supabaseClient';
import { useParams } from 'next/navigation';

type Question = {
  question_text: string;
  correct_answer: string;
};

export default function AdminPage() {
  const params = useParams();
  const locale = params.locale as string;

  const [title, setTitle] = useState('');
  const [timer, setTimer] = useState<number>(45);
  const [questions, setQuestions] = useState<Question[]>([
    { question_text: '', correct_answer: '' }
  ]);
  const [loading, setLoading] = useState(false);

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      { question_text: '', correct_answer: '' }
    ]);
  };

  const updateQuestion = (
    index: number,
    field: keyof Question,
    value: string
  ) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return updated;
    });
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alert(locale === 'en'
        ? 'Please add a title'
        : 'Veuillez ajouter un titre');
      return;
    }

    const validQuestions = questions.filter(
      (q) =>
        q.question_text.trim() !== '' &&
        q.correct_answer.trim() !== ''
    );

    if (validQuestions.length === 0) {
      alert(locale === 'en'
        ? 'Please add at least one valid question'
        : 'Ajoutez au moins une question valide');
      return;
    }

    setLoading(true);

    try {
      // ✅ Insert quiz
      const { data: quizData, error: quizError } = await supabase
        .from('quizzes')
        .insert({
          title: title.trim(),
          duration_seconds: timer,
          language: locale
        })
        .select()
        .single();

      if (quizError) {
        alert(quizError.message);
        return;
      }

      if (!quizData) {
        alert('Quiz creation failed');
        return;
      }

      // ✅ Insert questions WITH required options field
      const { error: questionError } = await supabase
        .from('questions')
        .insert(
          validQuestions.map((q) => ({
            quiz_id: quizData.id,
            question_text: q.question_text.trim(),

            // 🔥 REQUIRED FIX (no more NULL error)
            options: [
              q.correct_answer.trim(),
              '',
              '',
              ''
            ],

            correct_answer: q.correct_answer.trim()
          }))
        );

      if (questionError) {
        alert(questionError.message);
        return;
      }

      alert(locale === 'en'
        ? 'Quiz created successfully!'
        : 'Quiz créé avec succès!');

      // Reset form
      setTitle('');
      setTimer(45);
      setQuestions([{ question_text: '', correct_answer: '' }]);

    } catch (error) {
      console.error(error);
      alert('Unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto bg-white min-h-screen text-black">
      <h1 className="text-3xl font-bold mb-6 border-b pb-2">
        {locale === 'en'
          ? 'Create New Quiz'
          : 'Créer un nouveau quiz'}
      </h1>

      <input
        type="text"
        placeholder={locale === 'en'
          ? 'Quiz Title'
          : 'Titre du quiz'}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full border p-2 mb-4 rounded"
      />

      <input
        type="number"
        min={5}
        value={timer}
        onChange={(e) => setTimer(Number(e.target.value))}
        className="w-full border p-2 mb-6 rounded"
      />

      <h2 className="text-xl font-semibold mb-4">
        {locale === 'en' ? 'Questions' : 'Questions'}
      </h2>

      {questions.map((q, index) => (
        <div key={index} className="mb-6 border p-4 rounded">
          <input
            type="text"
            placeholder={locale === 'en'
              ? 'Question text'
              : 'Texte de la question'}
            value={q.question_text}
            onChange={(e) =>
              updateQuestion(index, 'question_text', e.target.value)
            }
            className="w-full border p-2 mb-2 rounded"
          />

          <input
            type="text"
            placeholder={locale === 'en'
              ? 'Correct answer'
              : 'Bonne réponse'}
            value={q.correct_answer}
            onChange={(e) =>
              updateQuestion(index, 'correct_answer', e.target.value)
            }
            className="w-full border p-2 rounded"
          />
        </div>
      ))}

      <button
        onClick={addQuestion}
        type="button"
        className="bg-blue-500 text-white px-4 py-2 rounded mb-6"
      >
        {locale === 'en'
          ? 'Add Question'
          : 'Ajouter une question'}
      </button>

      <button
        onClick={handleSave}
        disabled={loading}
        className="bg-green-600 text-white px-6 py-3 rounded w-full"
      >
        {loading
          ? locale === 'en'
            ? 'Saving...'
            : 'Enregistrement...'
          : locale === 'en'
          ? 'Save Quiz'
          : 'Enregistrer le quiz'}
      </button>
    </div>
  );
}
