import { CheckboxField, ChoiceGroup, FormDialog, fieldClass, fieldLabelClass, textareaClass } from '@/components/ui';
import { useCompanyClock } from '@/config/useCompanyClock';
import { ApiError, firstFieldError } from '@/lib/api-client';
import type { InterviewDraft, InterviewPayload, InterviewResultPayload, InterviewType } from '@/pages/interviews/types';
import { RECOMMENDATIONS, validateInterviewForm, validateInterviewResult } from '@/pages/interviews/validation';
import { listInterviewers } from '@/pages/settings/interviewers/api';
import type { Interviewer } from '@/pages/settings/interviewers/types';
import { Link } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';

const TYPES: [InterviewType, string][] = [
    ['online', 'Video call'],
    ['offline', 'In person'],
    ['phone', 'Phone'],
];
function errorText(err: unknown, fallback: string) {
    return err instanceof ApiError ? firstFieldError(err.errors) || err.message : fallback;
}

export function InterviewFormDialog({
    mode,
    candidate,
    initial,
    onSubmit,
    onClose,
}: {
    mode: 'schedule' | 'reschedule';
    candidate: string;
    initial?: InterviewDraft;
    onSubmit: (payload: InterviewPayload) => Promise<unknown>;
    onClose: () => void;
}) {
    const { timezone } = useCompanyClock();
    const [type, setType] = useState<string>(initial?.type || 'online');
    const [scheduledAt, setScheduledAt] = useState(() => initial?.scheduled_at?.replace(' ', 'T').slice(0, 16) ?? '');
    const [meetingLink, setMeetingLink] = useState(initial?.meeting_link ?? '');
    const [location, setLocation] = useState(initial?.location ?? '');
    const [notes, setNotes] = useState(initial?.notes ?? '');
    const [interviewerIds, setInterviewerIds] = useState<number[]>(initial?.interviewer_ids ?? []);
    const [people, setPeople] = useState<Interviewer[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        listInterviewers()
            .then(setPeople)
            .catch(() => setPeople([]));
    }, []);

    async function submit(event: FormEvent) {
        event.preventDefault();
        const problem = validateInterviewForm({ type, scheduledAt, meetingLink, location, interviewerIds });
        setError(problem);
        if (problem) return;

        setSaving(true);
        try {
            await onSubmit({
                type: type as InterviewType,
                scheduled_at: `${scheduledAt.slice(0, 16).replace('T', ' ')}:00`,
                meeting_link: type === 'online' ? meetingLink.trim() : null,
                location: type === 'offline' ? location.trim() : null,
                notes: notes.trim() || null,
                interviewer_ids: interviewerIds,
            });
        } catch (err) {
            setError(errorText(err, 'Could not save the interview.'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <FormDialog
            title={`${mode === 'schedule' ? 'Schedule' : 'Reschedule'} interview`}
            description={
                mode === 'schedule'
                    ? `${candidate} gets an invitation email and moves to the interview stage.`
                    : `${candidate} gets an email with the new details.`
            }
            busy={saving}
            error={error}
            submitLabel={mode === 'schedule' ? 'Schedule' : 'Save changes'}
            onSubmit={submit}
            onClose={onClose}
        >
            <ChoiceGroup legend="Type" name="interview-type" options={TYPES} value={type} onChange={setType} className="grid-cols-3" />
            <div>
                <label htmlFor="interview-when" className={fieldLabelClass}>
                    Date and time ({timezone})
                </label>
                <input
                    id="interview-when"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className={fieldClass}
                />
            </div>
            {type === 'online' && (
                <div>
                    <label htmlFor="interview-link" className={fieldLabelClass}>
                        Meeting link
                    </label>
                    <input
                        id="interview-link"
                        type="url"
                        value={meetingLink}
                        onChange={(e) => setMeetingLink(e.target.value)}
                        placeholder="https://meet.google.com/…"
                        className={fieldClass}
                    />
                </div>
            )}
            {type === 'offline' && (
                <div>
                    <label htmlFor="interview-location" className={fieldLabelClass}>
                        Location
                    </label>
                    <input
                        id="interview-location"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Office address"
                        className={fieldClass}
                    />
                </div>
            )}
            <fieldset className="m-0 border-0 p-0">
                <legend className={fieldLabelClass}>Interviewers</legend>
                <div className="border-hj-border-strong max-h-48 overflow-y-auto border px-3 py-1">
                    {people === null ? (
                        <p className="text-hj-muted m-0 py-2 text-[14px]">Loading interviewers…</p>
                    ) : people.length ? (
                        people.map((person) => (
                            <CheckboxField
                                key={person.id}
                                label={person.name}
                                hint={person.designation || person.email}
                                checked={interviewerIds.includes(person.id)}
                                onChange={(on) => setInterviewerIds((ids) => (on ? [...ids, person.id] : ids.filter((id) => id !== person.id)))}
                            />
                        ))
                    ) : (
                        <p className="text-hj-muted m-0 py-2 text-[14px]">
                            No interviewers yet.{' '}
                            <Link href={route('settings.interviewers')} className="text-hj-text underline">
                                Add them in settings
                            </Link>
                        </p>
                    )}
                </div>
                <p className="text-hj-muted m-0 mt-1.5 text-[13px]">
                    Each interviewer gets an email with the time, link, your notes and a calendar invite.
                </p>
            </fieldset>
            <div>
                <label htmlFor="interview-notes" className={fieldLabelClass}>
                    Notes (optional)
                </label>
                <textarea
                    id="interview-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Technical round, bring a portfolio"
                    className={textareaClass}
                />
            </div>
        </FormDialog>
    );
}

export function InterviewResultDialog({
    candidate,
    when,
    onSubmit,
    onClose,
}: {
    candidate: string;
    when: string;
    onSubmit: (payload: InterviewResultPayload) => Promise<unknown>;
    onClose: () => void;
}) {
    const [rating, setRating] = useState('');
    const [recommendation, setRecommendation] = useState('');
    const [feedback, setFeedback] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        const problem = validateInterviewResult(rating);
        setError(problem);
        if (problem) return;

        setSaving(true);
        try {
            await onSubmit({ rating: Number(rating), recommendation: recommendation || null, feedback: feedback.trim() || null });
        } catch (err) {
            setError(errorText(err, 'Could not save the feedback.'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <FormDialog
            title={`Feedback for ${candidate}`}
            description={`${when}. Saving marks the interview as completed.`}
            busy={saving}
            error={error}
            submitLabel="Save feedback"
            onSubmit={submit}
            onClose={onClose}
        >
            <ChoiceGroup
                legend="Rating · 1 poor, 5 excellent"
                name="interview-rating"
                options={['1', '2', '3', '4', '5'].map((n) => [n, n])}
                value={rating}
                onChange={(value) => {
                    setRating(value);
                    setError(null);
                }}
                className="grid-cols-5"
            />
            <ChoiceGroup
                legend="Recommendation (optional)"
                name="interview-recommendation"
                options={RECOMMENDATIONS.map((label) => [label, label])}
                value={recommendation}
                onChange={setRecommendation}
                className="grid-cols-2 sm:grid-cols-4"
            />
            <div>
                <label htmlFor="interview-feedback" className={fieldLabelClass}>
                    Feedback (optional)
                </label>
                <textarea
                    id="interview-feedback"
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Strengths, concerns, next steps"
                    className={textareaClass}
                />
            </div>
        </FormDialog>
    );
}
