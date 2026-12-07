import { describe, it, expect } from 'vitest';
import { newApplication, applicationSchema, transition, mergeApplications } from '../src/lib/model';
import { addDays, daysUntil, weekStart } from '../src/lib/dates';
import { priority, deadlines } from '../src/lib/priority';
import { analytics } from '../src/lib/analytics';
import { filterApplications, defaultFilters } from '../src/lib/filter';
import { load, save, toJSON, fromJSON } from '../src/lib/storage';
const today = '2026-12-06';
const app = () => ({ ...newApplication(today), company: 'Example', title: 'Engineer' });
describe('calendar dates and priority', () => {
  it('handles leap years, year boundaries and daylight saving as calendar days', () => {
    expect(daysUntil('2026-03-09', '2026-03-07')).toBe(2);
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(weekStart(today)).toBe('2026-11-30');
  });
  it.each([
    [-1, 60],
    [0, 50],
    [1, 40],
    [2, 40],
    [3, 25],
    [7, 25],
    [8, 10],
    [14, 10],
    [15, 0],
  ])('scores deadline offset %i', (offset, points) => {
    expect(
      priority({ ...app(), interest: 'Low', deadline: addDays(today, offset) }, today).score,
    ).toBe(points);
  });
  it('combines stage and interest, handles missing and closed deadlines', () => {
    const a = { ...app(), interest: 'High' as const, status: 'Final Interview' as const };
    expect(priority(a, today).score).toBe(40);
    expect(priority(a, today).days).toBeNull();
    expect(priority({ ...a, status: 'Rejected', deadline: today }, today).score).toBe(0);
    expect(deadlines([{ ...a, status: 'Withdrawn', deadline: today }], today)).toHaveLength(0);
  });
});
describe('history and analytics', () => {
  it('records actual transitions, preserves history on repeat, allows reopening', () => {
    const a = transition(app(), 'Applied');
    expect(a.history.map((e) => e.status)).toEqual(['Saved', 'Applied']);
    expect(transition(a, 'Applied')).toBe(a);
    expect(transition(transition(a, 'Rejected'), 'Applied').history).toHaveLength(4);
  });
  it('retains interview and offer evidence after withdrawal', () => {
    const a = transition(
      transition(transition(transition(app(), 'Applied'), 'Technical Interview'), 'Offer'),
      'Withdrawn',
    );
    const result = analytics([a, transition(app(), 'Applied'), app()], today);
    expect(result.submitted).toBe(2);
    expect(result.responseRate).toBe(50);
    expect(result.interviewRate).toBe(50);
    expect(result.offerRate).toBe(50);
    expect(result.offers).toBe(0);
    expect(result.conversions[0].converted).toBe(0);
  });
  it('does not invent skipped stages and requires ordered history for conversions', () => {
    const a = transition(transition(app(), 'Technical Interview'), 'Recruiter Screen');
    const result = analytics([a], today);
    expect(result.conversions[0].denominator).toBe(0);
    expect(result.conversions[1].converted).toBe(0);
  });
  it('handles empty datasets', () => {
    const result = analytics([], today);
    expect([result.total, result.responseRate, result.interviewRate, result.offerRate]).toEqual([
      0, 0, 0, 0,
    ]);
    expect(result.weekly).toEqual([]);
  });
});
describe('validation, filtering and storage', () => {
  it.each(['2026-02-30', '2026-13-01', 'bad', '1800-01-01'])('rejects invalid date %s', (date) =>
    expect(applicationSchema.safeParse({ ...app(), applicationDate: date }).success).toBe(false),
  );
  it('rejects unsafe URLs, empty names, and inconsistent history', () => {
    expect(applicationSchema.safeParse({ ...app(), url: 'javascript:alert(1)' }).success).toBe(
      false,
    );
    expect(applicationSchema.safeParse({ ...app(), company: ' ' }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...app(), status: 'Offer' }).success).toBe(false);
  });
  it('filters case-insensitively and sorts missing deadlines last', () => {
    const a = app();
    const b = { ...app(), company: 'Another', deadline: today, nextAction: 'Apply' };
    expect(filterApplications([a, b], { ...defaultFilters, search: ' EXAMPLE ' }, today)).toEqual([
      a,
    ]);
    expect(filterApplications([a, b], { ...defaultFilters, sort: 'deadline' }, today)).toEqual([
      b,
      a,
    ]);
    expect(filterApplications([a], { ...defaultFilters, category: 'AI/ML' }, today)).toEqual([]);
  });
  it('skips duplicate IDs or company, title and location combinations', () => {
    const a = app();
    expect(mergeApplications([a], [{ ...app(), company: ' example ' }, a]).skipped).toBe(2);
  });
  it('round-trips JSON and protects corrupt stored data', () => {
    const a = app();
    expect(fromJSON(toJSON([a]))).toEqual([a]);
    expect(load({ getItem: () => '{broken' }).error).toContain('not been overwritten');
    expect(() => fromJSON('{"version":2,"applications":[]}')).toThrow();
  });
  it('reports storage failures instead of silently losing edits', () => {
    expect(() =>
      save(
        {
          setItem: () => {
            throw new Error('quota');
          },
        },
        [app()],
      ),
    ).toThrow('No changes were applied');
  });
});

describe('additional boundary cases', () => {
  it('uses every filter together and sorts dates without mutating input', () => {
    const a = {
      ...app(),
      company: 'Old',
      applicationDate: '2026-10-01',
      category: 'AI/ML' as const,
      interest: 'High' as const,
    };
    const b = {
      ...app(),
      company: 'New',
      applicationDate: today,
      category: 'AI/ML' as const,
      interest: 'High' as const,
    };
    const input = [a, b];
    expect(
      filterApplications(
        input,
        { search: 'Engineer', category: 'AI/ML', status: 'Saved', interest: 'High', sort: 'date' },
        today,
      ),
    ).toEqual([b, a]);
    expect(input).toEqual([a, b]);
    expect(filterApplications(input, { ...defaultFilters, interest: 'Low' }, today)).toEqual([]);
  });
  it('requires a next action for a deadline and unique preparation IDs', () => {
    const a = app();
    expect(applicationSchema.safeParse({ ...a, deadline: today }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...a, prep: [a.prep[0], a.prep[0]] }).success).toBe(false);
  });
  it('rejects nonchronological history', () => {
    expect(
      applicationSchema.safeParse({
        ...app(),
        status: 'Applied',
        history: [
          { status: 'Saved', at: '2026-12-06T12:00:00Z' },
          { status: 'Applied', at: '2026-12-05T12:00:00Z' },
        ],
      }).success,
    ).toBe(false);
  });
  it('counts only current eligible next actions in the upcoming and overdue windows', () => {
    const base = { ...app(), nextAction: 'Take assessment' };
    const records = [-1, 0, 7, 8].map((offset) => ({
      ...transition(base, 'Online Assessment'),
      deadline: addDays(today, offset),
    }));
    records.push({ ...transition(base, 'Rejected'), deadline: addDays(today, -1) });
    const result = analytics(records, today);
    expect(result.assessments).toBe(2);
    expect(result.overdue).toBe(1);
  });
  it('keeps offers in the action queue and sorts score ties by date', () => {
    const a = {
      ...app(),
      interest: 'Low' as const,
      status: 'Offer' as const,
      deadline: addDays(today, 1),
      nextAction: 'Respond',
    };
    const b = { ...a, company: 'Another', deadline: addDays(today, 2) };
    expect(deadlines([b, a], today)).toEqual([a, b]);
  });
});
