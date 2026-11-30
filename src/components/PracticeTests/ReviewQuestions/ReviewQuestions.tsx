import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPen, faTrash } from '@fortawesome/free-solid-svg-icons';

import practiceTestService from '../../../services/practiceTestService';
import type { FullPracticeTest, PracticeTest, Question } from '../../../types/practiceTest';
import ConfirmModal from '../../common/ConfirmModal/ConfirmModal';
import { MODULE_VARIANT_LABELS, SECTION_LABELS } from '../../../constants/labels';

import QuestionCard from './QuestionCard/QuestionCard';
import TestTitleEditForm from '../TestTitleEditForm/TestTitleEditForm';

const replaceQuestionInTest = (test: FullPracticeTest, updatedQuestion: Question): FullPracticeTest => ({
    ...test,
    sections: test.sections.map((section) => ({
        ...section,
        modules: section.modules.map((module) => ({
            ...module,
            questions: module.questions.map((question) =>
                question.id === updatedQuestion.id ? updatedQuestion : question,
            ),
        })),
    })),
});

// Move the questions after the deleted one up a position
const removeQuestionFromTest = (test: FullPracticeTest, questionId: string): FullPracticeTest => ({
    ...test,
    sections: test.sections.map((section) => ({
        ...section,
        modules: section.modules.map((module) => {
            const deleted = module.questions.find((question) => question.id === questionId);

            if (!deleted) {
                return module;
            }

            return {
                ...module,
                questions: module.questions
                    .filter((question) => question.id !== questionId)
                    .map((question) =>
                        question.position > deleted.position ? { ...question, position: question.position - 1 } : question,
                    ),
            };
        })
    }))
});

const ReviewQuestions = () => {
    const { testId } = useParams<{ testId: string }>();
    const navigate = useNavigate();
    const [test, setTest] = useState<FullPracticeTest | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [isEditingTitle, setIsEditingTitle] = useState(false);

    useEffect(() => {
        if (!testId) {
            return;
        }

        practiceTestService
            .getOne(testId)
            .then(setTest)
            .catch(() => {
                setError('Error loading the practice test. Try again later');
            })
            .finally(() => {
                setIsLoading(false);
            });
    }, [testId]);

    const handleQuestionUpdated = (updatedQuestion: Question) => {
        setTest((prev) => (prev ? replaceQuestionInTest(prev, updatedQuestion) : prev));
    };

    const handleQuestionDeleted = (questionId: string) => {
        setTest((prev) => (prev ? removeQuestionFromTest(prev, questionId) : prev));
    };

    const handleTitleUpdated = (updatedTest: PracticeTest) => {
        setTest((prev) => (prev ? { ...prev, title: updatedTest.title } : prev));
        setIsEditingTitle(false);
    };

    const handleDeleteTest = async () => {
        if (!test) {
            return;
        }

        setIsDeleteConfirmOpen(false);
        setError('');
        setIsDeleting(true);

        try {
            await practiceTestService.remove(test.id);
            navigate('/practice-tests');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong.');
            setIsDeleting(false);
        }
    };

    return (
        <>
            <section className="min-h-[calc(100vh-73px)] bg-[#f4f7fb] px-6 py-12 sm:px-10 lg:px-16">
                <div className="mx-auto max-w-4xl">
                    <div className="mb-9">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-6">
                            <h1 className="font-['Space_Grotesk'] text-4xl font-extrabold leading-tight text-[#13385A] sm:text-5xl">
                                Review questions
                            </h1>

                            {test && (
                                <div className="flex flex-none items-center gap-3">
                                    <Link
                                        to={`/practice-tests/${test.id}/questions/add`}
                                        className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2f61c9] px-5 text-sm font-extrabold text-white transition-all duration-300 hover:bg-[#244fa8]"
                                    >
                                        Add question
                                    </Link>

                                    <button
                                        type="button"
                                        onClick={() => setIsDeleteConfirmOpen(true)}
                                        disabled={isDeleting}
                                        aria-label="Delete test"
                                        title="Delete test"
                                        className="flex h-11 w-11 flex-none items-center justify-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <FontAwesomeIcon icon={faTrash} className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {test && isEditingTitle && (
                            <TestTitleEditForm
                                testId={test.id}
                                title={test.title}
                                onSave={handleTitleUpdated}
                                onCancel={() => setIsEditingTitle(false)}
                            />
                        )}

                        {test && !isEditingTitle && (
                            <div className="flex items-center gap-3">
                                <p className="text-lg font-semibold leading-8 text-[#5A6B7B]">
                                    {test.title}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setIsEditingTitle(true)}
                                    aria-label="Edit test title"
                                    title="Edit test title"
                                    className="flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-gray-200 text-[#5A6B7B] transition hover:border-blue-200 hover:text-[#2f61c9]"
                                >
                                    <FontAwesomeIcon icon={faPen} className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        )}
                    </div>

                    {!isLoading && error && test && (
                        <p className="mb-6 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                            {error}
                        </p>
                    )}

                    {isLoading && (
                        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
                    )}

                    {!isLoading && error && !test && (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-red-800">
                            <h2 className="mb-2 font-['Space_Grotesk'] text-xl font-extrabold">
                                We couldn't load the test
                            </h2>
                            <p className="font-semibold">{error}</p>
                        </div>
                    )}

                    {!isLoading && test && (
                        <div className="space-y-10">
                            {test.sections.map((section) => (
                                <div key={section.id}>
                                    <h2 className="mb-4 font-['Space_Grotesk'] text-2xl font-extrabold text-[#13385A]">
                                        {SECTION_LABELS[section.name]}
                                    </h2>

                                    {section.modules.map((module) => (
                                        <div key={module.id} className="mb-8">
                                            <h3 className="mb-3 text-sm font-extrabold uppercase tracking-[0.18em] text-[#2f61c9]">
                                                Module {module.position}
                                                {module.variant && ` (${MODULE_VARIANT_LABELS[module.variant]})`}
                                            </h3>

                                            {module.questions.length === 0 && (
                                                <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm font-semibold text-[#5A6B7B]">
                                                    No questions added yet.
                                                </p>
                                            )}

                                            <div className="space-y-4">
                                                {module.questions.map((question) => (
                                                    <QuestionCard
                                                        key={question.id}
                                                        question={question}
                                                        sectionName={section.name}
                                                        onUpdated={handleQuestionUpdated}
                                                        onDeleted={handleQuestionDeleted}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {isDeleteConfirmOpen && test && (
                <ConfirmModal
                    title="Delete practice test?"
                    message={`Delete "${test.title}"? This also removes all of its questions and any student results for it.`}
                    cancelLabel="Cancel"
                    confirmLabel="Delete"
                    confirmVariant="danger"
                    onCancel={() => setIsDeleteConfirmOpen(false)}
                    onConfirm={handleDeleteTest}
                />
            )}
        </>
    );
};

export default ReviewQuestions;