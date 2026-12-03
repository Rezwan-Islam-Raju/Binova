import { isEmptyRichText } from '@/lib/rich-text';
import type { DraftQuestion, JobFormErrors, JobFormValues } from './types';

export const needsOptions = (type: string) => type === 'single_choice' || type === 'multiple_choice';

export const parseOptions = (text: string) =>
    text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

export function validateQuestion(draft: DraftQuestion): string | undefined {
    if (!draft.question.trim()) return 'Write the question.';
    if (draft.question.trim().length > 1000) return 'Keep the question under 1000 characters.';
    if (needsOptions(draft.type) && parseOptions(draft.optionsText).length < 2) return 'Add at least 2 options, one per line.';
    return undefined;
}

export function validateJob(values: JobFormValues, questions: DraftQuestion[], isNew: boolean, today: string): JobFormErrors {
    const min = values.salary_min === '' ? null : Number(values.salary_min);
    const max = values.salary_max === '' ? null : Number(values.salary_max);
    const years = values.years_of_experience === '' ? null : Number(values.years_of_experience);
    const vacancy = values.vacancy === '' ? null : Number(values.vacancy);

    const errors: JobFormErrors = {
        title: !values.title.trim() ? 'Enter a job title.' : values.title.trim().length > 255 ? 'Keep the title under 255 characters.' : undefined,
        description: isEmptyRichText(values.description) ? 'Write a job description.' : undefined,
        years_of_experience:
            years !== null && (!Number.isInteger(years) || years < 0 || years > 100) ? 'Enter whole years between 0 and 100.' : undefined,
        salary_min: min !== null && min < 0 ? 'Salary can’t be negative.' : undefined,
        salary_max:
            max !== null && max < 0
                ? 'Salary can’t be negative.'
                : min !== null && max !== null && max < min
                  ? 'Maximum salary must be at least the minimum.'
                  : undefined,
        vacancy: vacancy !== null && (!Number.isInteger(vacancy) || vacancy < 1) ? 'Enter at least 1 vacancy.' : undefined,
        deadline: isNew && values.deadline && values.deadline < today ? 'The deadline can’t be in the past.' : undefined,
    };

    for (const draft of questions) {
        if (draft.question.trim()) errors[`question-${draft.key}`] = validateQuestion(draft);
    }

    return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}
