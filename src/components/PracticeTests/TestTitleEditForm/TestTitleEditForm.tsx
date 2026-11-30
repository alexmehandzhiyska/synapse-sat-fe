import { useState } from 'react';
import { useForm } from 'react-hook-form';

import practiceTestService from '../../../services/practiceTestService';
import type { PracticeTest } from '../../../types/practiceTest';

type TestTitleEditFormProps = {
    testId: string;
    title: string;
    onSave: (test: PracticeTest) => void;
    onCancel: () => void;
}

type TestTitleFormData = {
    title: string;
}

const TestTitleEditForm = ({ testId, title, onSave, onCancel }: TestTitleEditFormProps) => {
    const [submitError, setSubmitError] = useState('');
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<TestTitleFormData>({ defaultValues: { title } });

    const handleFormSubmit = async (data: TestTitleFormData) => {
        setSubmitError('');

        try {
            const updated = await practiceTestService.update(testId, { title: data.title.trim() });
            onSave(updated);
        } catch (error) {
            setSubmitError(error instanceof Error ? error.message : 'Something went wrong.');
        }
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
            <label className="block">
                <span className="sr-only">Test title</span>
                <input
                    type="text"
                    autoFocus
                    className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-5 text-base font-semibold text-[#1b1b1f] outline-none transition focus:border-[#2f61c9] focus:ring-4 focus:ring-blue-100"
                    {...register('title', {
                        validate: (value) => value.trim() !== '' || 'Title is required',
                        maxLength: { value: 200, message: 'Title must be 200 characters or fewer' },
                    })}
                />
            </label>

            {errors.title && (
                <span className="mt-2 block text-xs font-bold text-red-500">{errors.title.message}</span>
            )}

            {submitError && (
                <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600">{submitError}</p>
            )}

            <div className="mt-3 flex gap-3">
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex h-11 items-center justify-center rounded-2xl bg-[#2f61c9] px-6 text-sm font-extrabold text-white transition-all duration-300 hover:bg-[#244fa8] disabled:cursor-not-allowed disabled:bg-[#8da8df]"
                >
                    {isSubmitting ? 'Saving...' : 'Save'}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="flex h-11 items-center justify-center rounded-2xl border border-gray-200 px-6 text-sm font-extrabold text-[#1b1b1f] transition hover:bg-gray-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
};

export default TestTitleEditForm;