import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import practiceTestService from '../../services/practiceTestService';

const Home = () => {
    const navigate = useNavigate();
    const [isStartingDiagnostic, setIsStartingDiagnostic] = useState(false);
    const [diagnosticError, setDiagnosticError] = useState('');

    const handleTakeDiagnostic = async () => {
        if (!localStorage.getItem('accessToken')) {
            navigate('/login');
            return;
        }

        setDiagnosticError('');
        setIsStartingDiagnostic(true);

        try {
            const diagnosticTest = await practiceTestService.getDiagnostic();
            navigate(`/practice-tests/${diagnosticTest.id}`);
        } catch (error) {
            setDiagnosticError(error instanceof Error ? error.message : 'Could not start the diagnostic test.');
        } finally {
            setIsStartingDiagnostic(false);
        }
    };

    const steps = [
        {
            number: '1',
            title: 'Diagnose',
            description: 'A shorter adaptive baseline test shows your starting score and which skills to focus on.',
        },
        {
            number: '2',
            title: 'Recall',
            description: "Practice questions make you pull answers from memory, and the Kolb's notebook helps you reflect on mistakes.",
        },
        {
            number: '3',
            title: 'Space',
            description: "Words you save as flashcards come back for review right before you'd forget them.",
        },
        {
            number: '4',
            title: 'Calibrate',
            description: 'Full-length, timed practice tests under real test conditions.',
        },
    ];

    const features = [
        {
            value: '2',
            label: 'adaptive modules per section',
        },
        {
            value: '8',
            label: 'skill domains tracked',
        },
        {
            value: '1600',
            label: 'point scale, like test day',
        },
        {
            value: '1',
            label: 'study plan built for you',
        },
    ];

    return (
        <>
            <section className="flex flex-col min-h-[90vh] w-full max-w-5xl mx-auto px-6 py-16 justify-center items-center">
                <div className="flex justify-between items-center rounded-4xl w-auto mb-4 px-4 py-2 bg-blue-100">
                    <span className="w-1.25 h-1.25 mr-5 rounded-[50%] bg-blue-900"></span>
                    <p className="text-sm text-blue-900 sm:text-base">Learning skills, not test tricks</p>
                </div>
                <h1 className="text-4xl sm:text-5xl lg:text-7xl font-['Space_Grotesk'] font-extrabold text-[#13385A] text-center mb-4 sm:mb-8">Prep smarter for the digital SAT</h1>
                <p className="text-base sm:text-lg font-medium text-[#5A6B7B] text-center my-6 sm:my-8">Practice questions that mirror the real exam, adaptive full-length tests that simulate test day, and a study plan built from your results.</p>

                <div className="flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row">
                    <button
                        type="button"
                        onClick={handleTakeDiagnostic}
                        disabled={isStartingDiagnostic}
                        className="inline-flex h-12 w-full sm:w-auto items-center justify-center rounded-2xl bg-[#2f61c9] px-8 text-base font-extrabold text-white transition-all duration-300 hover:bg-[#244fa8] disabled:cursor-not-allowed disabled:bg-[#8da8df]"
                    >
                        {isStartingDiagnostic ? 'Starting...' : 'Take a diagnostic test'}
                    </button>
                    <a href="#how-it-works" className="btn btn-secondary w-full sm:w-auto">How it works</a>
                </div>

                {diagnosticError && (
                    <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                        {diagnosticError}
                    </p>
                )}
            </section>

            <section id="how-it-works" className="w-full px-6 py-16 sm:py-28">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-10 text-center sm:mb-16">
                        <p className="mb-6 text-sm font-extrabold uppercase tracking-[0.35em] text-[#2f61c9]">How it works</p>
                        <h2 className="font-['Space_Grotesk'] text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight text-[#1b1b1f]">Four steps, grounded in research.</h2>
                    </div>

                    <div className="grid gap-6 sm:gap-8 md:grid-cols-2 xl:grid-cols-4">
                        {steps.map((step) => (
                            <article key={step.number} className="rounded-3xl border border-gray-100 bg-white p-6 sm:p-8 md:min-h-72 shadow-[0_0_0_1px_rgba(17,24,39,0.02)]">
                                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-xl font-extrabold text-[#2f61c9]">
                                    {step.number}
                                </div>
                                <h3 className="mb-6 font-['Space_Grotesk'] text-xl font-extrabold text-[#1b1b1f]">{step.title}</h3>
                                <p className="text-md font-semibold leading-8 text-[#71717a]">{step.description}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section className="w-full bg-[#191a1e] px-6 py-16 sm:py-24 text-white">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-12 text-center sm:mb-20">
                        <p className="mb-6 text-sm font-extrabold uppercase tracking-[0.35em] text-[#91afe5]">Inside SynapseSAT</p>
                        <h2 className="font-['Space_Grotesk'] text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">Built around the real test.</h2>
                    </div>

                    <div className="grid gap-12 text-center sm:grid-cols-2 lg:grid-cols-4">
                        {features.map((feature) => (
                            <div key={feature.label}>
                                <p className="mb-5 font-['Space_Grotesk'] text-5xl sm:text-6xl font-extrabold leading-none lg:text-7xl">{feature.value}</p>
                                <p className="text-lg font-bold text-[#a3a3aa]">{feature.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="w-full px-6 py-16 sm:py-24 text-center">
                <div className="mx-auto max-w-4xl">
                    <h2 className="mb-6 sm:mb-8 font-['Space_Grotesk'] text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight text-[#1b1b1f]">See where you stand today.</h2>
                    <p className="mb-8 text-lg sm:text-xl font-semibold text-[#71717a]">Free diagnostic practice test.</p>
                    <button
                        type="button"
                        onClick={handleTakeDiagnostic}
                        disabled={isStartingDiagnostic}
                        className="inline-flex h-12 min-w-40 items-center justify-center rounded-2xl bg-[#2f61c9] px-8 text-base font-extrabold text-white transition-all duration-300 hover:bg-[#244fa8] disabled:cursor-not-allowed disabled:bg-[#8da8df]"
                    >
                        {isStartingDiagnostic ? 'Starting...' : (
                            <>
                                Take the diagnostic&nbsp;→
                            </>
                        )}
                    </button>

                    {diagnosticError && (
                        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                            {diagnosticError}
                        </p>
                    )}
                </div>
            </section>
        </>
    );
};

export default Home;