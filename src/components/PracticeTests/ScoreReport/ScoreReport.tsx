import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import testAttemptService from '../../../services/testAttemptService';
import type { QuestionResult, ScoreDistribution, ScoreReport as ScoreReportData } from '../../../types/score';
import DomainAccuracyChart from './DomainAccuracyChart/DomainAccuracyChart';
import PercentileChart from './PercentileChart/PercentileChart';
import QuestionDetailsTable from './QuestionDetailsTable/QuestionDetailsTable';
import QuestionReviewModal from './QuestionReviewModal/QuestionReviewModal';
import SectionBreakdown from './SectionBreakdown/SectionBreakdown';
import { SECTION_LABELS } from '../../../constants/labels';

const ScoreReport = () => {
    const { attemptId } = useParams<{ attemptId: string }>();

    const [report, setReport] = useState<ScoreReportData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedQuestion, setSelectedQuestion] = useState<QuestionResult | null>(null);
    const [distribution, setDistribution] = useState<ScoreDistribution | null>(null);

    // Load test score
    useEffect(() => {
        if (!attemptId) {
            return;
        }

        testAttemptService
            .getScore(attemptId)
            .then((fetchedReport) => {
                setReport(fetchedReport);
            })
            .catch(() => {
                setError('Error loading your score report. Try again later.');
            })
            .finally(() => {
                setIsLoading(false);
            });
    }, [attemptId]);

    // Load percentile/score distribution
    useEffect(() => {
        // Skipped for custom packets, since they're personal to the individual students
        if (!attemptId || !report || report.isCustom) {
            return;
        }

        testAttemptService
            .getScoreDistribution(attemptId)
            .then(setDistribution)
            .catch(() => {
                // Leave distribution as null - the chart just won't render.
            });
    }, [attemptId, report]);

    if (isLoading) {
        return (
            <section className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-6">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#2f61c9]" />
            </section>
        );
    }

    if (error || !report) {
        return (
            <section className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-6">
                <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-800">
                    <h2 className="mb-2 font-['Space_Grotesk'] text-xl font-extrabold">
                        We couldn't load your score
                    </h2>
                    <p className="mb-6 font-semibold">{error || 'Please try again later.'}</p>
                    <Link
                        to="/practice-tests"
                        className="inline-flex rounded-xl bg-[#13385A] px-5 py-2.5 font-bold text-white"
                    >
                        Back to practice tests
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <section className="flex min-h-screen items-center bg-[#f4f7fb] px-6 py-10 sm:px-10">
            <div className="mx-auto max-w-4xl space-y-6">
                {report.isDiagnostic && (
                    <div className="text-center">
                        <div className="mb-4 inline-flex items-center rounded-full bg-blue-100 px-4 py-2">
                            <span className="mr-3 h-1.5 w-1.5 rounded-full bg-blue-900" />
                            <span className="text-sm font-bold text-blue-900">Baseline set</span>
                        </div>
                        <h1 className="mb-3 font-['Space_Grotesk'] text-4xl font-extrabold leading-tight text-[#13385A] sm:text-5xl">
                            Now you know where to start.
                        </h1>
                        <p className="mx-auto mt-8 max-w-xl text-base font-medium text-[#5A6B7B]">
                            Every prep plan starts with a number like this one.
                        </p>
                        <p className="mx-auto mt-2 mb-8 max-w-xl text-base font-medium text-[#5A6B7B]">
                            Let's turn it into a study routine.
                        </p>

                        
                    </div>
                )}

                <div className="rounded-2xl my-16 border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-center sm:text-left">
                            <p className="text-xs font-bold uppercase tracking-wide text-[#5A6B7B]">
                                {report.isDiagnostic ? 'Your estimated score' : 'Your total score'}
                            </p>
                            {report.isCustom ? (
                                <p className="mt-1 font-['Space_Grotesk'] text-5xl font-extrabold leading-none text-[#13385A]">
                                    {report.totalRaw}
                                    <span className="ml-2 text-xl font-bold text-[#5A6B7B]">
                                        / {report.sections.reduce((sum, section) => sum + section.total, 0)} correct
                                    </span>
                                </p>
                            ) : (
                                <>
                                    <p className={`mt-1 font-['Space_Grotesk'] font-extrabold leading-none text-[#13385A] ${report.isDiagnostic ? 'text-4xl' : 'text-5xl'}`}>
                                        {report.totalScaled}
                                        <span className="ml-2 text-xl font-bold text-[#5A6B7B]">
                                            / {report.isCheckIn ? 800 : 1600}
                                        </span>
                                    </p>
                                    <p className="mt-2 text-sm font-semibold text-[#5A6B7B]">
                                        {report.totalRaw} questions correct
                                    </p>
                                </>
                            )}
                        </div>

                        {!report.isCustom && (
                            <div className="grid grid-cols-2 gap-3">
                                {report.sections.map((section) => (
                                    <div
                                        key={section.name}
                                        className="flex flex-col justify-between rounded-xl bg-[#f4f7fb] px-5 py-3 text-center"
                                    >
                                        <p className="text-xs font-bold uppercase tracking-wide text-[#5A6B7B]">
                                            {SECTION_LABELS[section.name]}
                                        </p>
                                        <p className="mt-1 font-['Space_Grotesk'] text-2xl font-extrabold text-[#2f61c9]">
                                            {section.scaled}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className={`grid items-start gap-6 ${report.isCustom ? '' : 'lg:grid-cols-2'}`}>
                    {distribution && !report.isCustom && (
                        <PercentileChart distribution={distribution} />
                    )}
                    <DomainAccuracyChart sections={report.sections} />
                </div>

                {!report.isDiagnostic && (
                    <>
                        {report.sections.map((section) => (
                            <SectionBreakdown key={section.name} section={section} onSelectQuestion={setSelectedQuestion} />
                        ))}

                        <div className="rounded-2xl border border-slate-200 bg-white/60 p-5 sm:p-6">
                            <h3 className="font-['Space_Grotesk'] text-lg font-extrabold text-[#13385A]">
                                Question breakdown
                            </h3>
                            <QuestionDetailsTable sections={report.sections} onSelectQuestion={setSelectedQuestion} />
                        </div>
                    </>
                )}

                {report.isDiagnostic ? (
                    <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row sm:justify-center">
                        <Link
                            to="/study-plan-setup"
                            className="inline-flex rounded-xl bg-[#2f61c9] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#244fa8]"
                        >
                            Begin your prep plan&nbsp;→
                        </Link>
                    </div>
                ) : (
                    <div className="text-center">
                        <Link
                            to="/practice-tests"
                            className="inline-flex rounded-xl bg-[#13385A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0e2b45]"
                        >
                            Back to practice tests
                        </Link>
                    </div>
                )}
            </div>

            {selectedQuestion && (
                <QuestionReviewModal
                    question={selectedQuestion}
                    onClose={() => setSelectedQuestion(null)}
                />
            )}
        </section>
    );
};

export default ScoreReport;