import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import testAttemptService from '../../../services/testAttemptService';
import type { UnfinishedPacket } from '../../../types/testAttempt';

const UnfinishedPackets = () => {
    const [packets, setPackets] = useState<UnfinishedPacket[]>([]);
    const [error, setError] = useState('');

    useEffect(() => {
        testAttemptService
            .getUnfinishedPackets()
            .then(setPackets)
            .catch(() => {
                setError('Error loading your unfinished packets. Try again later');
            });
    }, []);

    if (error) {
        return (
            <p className="mt-12 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {error}
            </p>
        );
    }

    if (packets.length === 0) {
        return null;
    }

    return (
        <div className="mt-12">
            <h2 className="mb-4 font-['Space_Grotesk'] text-2xl font-extrabold text-[#13385A]">
                Unfinished packets
            </h2>

            <div className="space-y-4">
                {packets.map((packet) => (
                    <article
                        key={packet.id}
                        className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(19,56,90,0.06)]"
                    >
                        <div className="min-w-60 flex-1 border-l-4 border-amber-400 px-4 py-1">
                            <h3 className="font-['Space_Grotesk'] text-xl font-extrabold text-[#13385A]">
                                {packet.testTitle}
                            </h3>
                            <p className="mt-1 text-sm font-semibold text-[#5A6B7B]">
                                Started {new Date(packet.startedAt).toLocaleDateString()}
                            </p>
                        </div>

                        <Link
                            to={`/practice-tests/${packet.testId}`}
                            className="ml-auto inline-flex items-center rounded-xl bg-[#13385A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0e2b45]"
                        >
                            Resume
                        </Link>
                    </article>
                ))}
            </div>
        </div>
    );
};

export default UnfinishedPackets;